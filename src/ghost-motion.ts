import { computed, MaybeRefOrGetter, onScopeDispose, ref, toValue } from "vue";
import { useDocumentVisibility, watchImmediate } from "@vueuse/core";

import { GhostEyes } from "@/ascii-art";
import { useSongTags } from "@/song-tags";
import { usePlaybackStore } from "@/stores/playback";
import { usePreferencesStore } from "@/stores/preferences";

// Songs up to this tempo, and those without one, all have the same relaxed movements
const RELAXED_BPM = 107;
const FASTEST_BPM = 180;
// From here on the ghost squeezes its eyes shut
const EXCITED_BPM = 130;

/** How the ghost moves to a song: it floats up and down once every four beats, in eight steps */
export function getGhostTempo(bpm?: number) {
	const tempo = Math.min(Math.max(bpm || 0, RELAXED_BPM), FASTEST_BPM);
	const excitement = (tempo - RELAXED_BPM) / (FASTEST_BPM - RELAXED_BPM);
	return {
		step: Math.round(30000 / tempo),
		// In em
		lift: 0.4 + 0.5 * excitement,
		isExcited: tempo >= EXCITED_BPM,
	};
}

/**
 * Dances to the current song while `moving`. Otherwise blinks now and then, and bounces a tiny bit once in a while.
 */
export function useGhostMotion(moving: MaybeRefOrGetter<boolean>, idle: MaybeRefOrGetter<boolean>) {
	const playback = usePlaybackStore();
	const preferences = usePreferencesStore();
	const visibility = useDocumentVisibility();

	const canMove = computed(() => preferences.canAnimate && visibility.value == "visible");
	const isDancing = computed(() => toValue(moving) && canMove.value);
	const isIdle = computed(() => !toValue(moving) && toValue(idle) && canMove.value);

	const tags = useSongTags(() => toValue(moving) && playback.currentTrack?.path || "");
	const tempo = computed(() => getGhostTempo(tags.value.bpm));

	const frame = ref(0);
	const isBlinking = ref(false);
	const idleLift = ref(0);

	const lift = computed(() => {
		const wave = Math.sin(frame.value * Math.PI / 4);
		// Only gets higher, as there is no more room below
		return isDancing.value ? -(wave > 0 ? tempo.value.lift : 0.4) * wave : -idleLift.value;
	});
	const eyes = computed<GhostEyes>(() => {
		if (!isDancing.value) {
			return isBlinking.value ? "closed" : "open";
		}
		if (tempo.value.isExcited) {
			return "squeezed";
		}
		return frame.value % 16 == 13 ? "closed" : "open";
	});

	const timeouts = new Set<ReturnType<typeof setTimeout>>();
	function after(delay: number, action: () => void) {
		const timeout = setTimeout(() => {
			timeouts.delete(timeout);
			action();
		}, delay);
		timeouts.add(timeout);
	}
	function stop() {
		timeouts.forEach(clearTimeout);
		timeouts.clear();
		isBlinking.value = false;
		idleLift.value = 0;
	}

	function dance() {
		after(tempo.value.step, () => {
			frame.value++;
			dance();
		});
	}
	function blink() {
		after(2000 + 3000 * Math.random(), () => {
			isBlinking.value = true;
			after(180, () => {
				isBlinking.value = false;
				blink();
			});
		});
	}
	function bounce() {
		after(8000 + 8000 * Math.random(), () => {
			[0.12, 0.2, 0.12, 0].forEach((height, i) => after(140 * i, () => idleLift.value = height));
			bounce();
		});
	}

	watchImmediate([isDancing, isIdle], () => {
		stop();
		if (isDancing.value) {
			dance();
		} else if (isIdle.value) {
			blink();
			bounce();
		}
	});
	onScopeDispose(stop);

	return { frame, lift, eyes };
}
