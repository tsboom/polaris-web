import { onScopeDispose, ref, Ref, watch } from "vue";
import { useIntervalFn } from "@vueuse/core";

import { getSecondsAhead, isAudioStarved, updateAudioTraffic } from "@/audio-traffic";

// Seconds to download before a song starts, and after it ran out of data. One longer wait is less
// disturbing than sound that keeps stopping.
const START_CUSHION = 2;
const REFILL_CUSHION = 5;
// Browsers decide for themselves how much they download ahead, so never insist for longer than this
const MAX_WAIT = 30 * 1000;
const MAX_WAIT_WITHOUT_PROGRESS = 4 * 1000;

// Holds a song back until enough of it has been downloaded. The speed is set to 0 instead of pausing:
// phones may not let a page resume a paused song while the screen is off.
export function useSmoothPlayback(audio: Readonly<Ref<HTMLAudioElement | null>>) {
	const isHolding = ref(false);
	// From 0 to 1
	const holdProgress = ref(0);
	let cushion = START_CUSHION;
	let holdStart = 0;
	let lastProgress = 0;
	let lastSecondsAhead = 0;

	function hold(seconds: number) {
		if (!audio.value || isHolding.value) {
			return;
		}
		cushion = seconds;
		holdStart = lastProgress = Date.now();
		lastSecondsAhead = 0;
		holdProgress.value = 0;
		isHolding.value = true;
		audio.value.playbackRate = 0;
		update();
	}

	function release() {
		isHolding.value = false;
		if (audio.value) {
			audio.value.playbackRate = 1;
		}
	}

	function update() {
		const element = audio.value;
		if (!element || !element.currentSrc || element.error) {
			isAudioStarved.value = false;
			if (isHolding.value) {
				release();
			}
			return;
		}

		const ahead = getSecondsAhead(element);
		const isComplete = element.duration > 0 && element.currentTime + ahead >= element.duration - 0.5;
		if (element.paused) {
			isAudioStarved.value = false;
		} else {
			updateAudioTraffic(ahead, isComplete);
		}

		if (!isHolding.value) {
			return;
		}
		const now = Date.now();
		if (ahead > lastSecondsAhead) {
			lastSecondsAhead = ahead;
			lastProgress = now;
		}
		holdProgress.value = Math.min(1, ahead / cushion);
		const isStuck = element.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA
			&& (now - lastProgress > MAX_WAIT_WITHOUT_PROGRESS || now - holdStart > MAX_WAIT);
		if (isComplete || ahead >= cushion || isStuck) {
			release();
		}
	}

	// The browser's own events also arrive while the page is in the background, where timers are slow
	watch(audio, (element, _, onCleanup) => {
		const events = ["progress", "canplay", "canplaythrough", "timeupdate", "pause", "emptied", "seeked"];
		events.forEach(e => element?.addEventListener(e, update));
		onCleanup(() => events.forEach(e => element?.removeEventListener(e, update)));
	}, { immediate: true });
	useIntervalFn(update, 250);

	onScopeDispose(() => isAudioStarved.value = false);

	return {
		isHolding,
		holdProgress,
		holdForStart: () => hold(START_CUSHION),
		// Also starts over when the song was already loading at another position
		holdForSeek: () => {
			isHolding.value = false;
			hold(START_CUSHION);
		},
		holdForRefill: () => hold(REFILL_CUSHION),
		release,
	};
}
