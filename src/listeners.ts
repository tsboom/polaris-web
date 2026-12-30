import { onScopeDispose, ref, shallowRef, watch } from "vue";
import { useIntervalFn } from "@vueuse/core";

import { Listener } from "@/api/dto";
import { reportListening } from "@/api/endpoints";
import { isPlaying } from "@/player-controls";
import { usePlaybackStore } from "@/stores/playback";
import { useSongsStore } from "@/stores/songs";
import { useUserStore } from "@/stores/user";

// The server forgets about a page after 90 seconds without news
const INTERVAL = 20 * 1000;
// Skipping through songs or a short wait for data isn't worth reporting
const DELAY = 1000;

// Tells several devices or tabs of the same person apart
const clientId = Math.random().toString(36).slice(2);

// Everyone who has the page open, with one entry for each song they are playing
export const listeners = shallowRef<Listener[]>([]);

// Tells the server what is playing here, and finds out about everyone else at the same time
export function useListeningReports() {
	const playback = usePlaybackStore();
	const songs = useSongsStore();
	const user = useUserStore();

	const isSupported = ref(true);
	let lastReport = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function report() {
		clearTimeout(timer);
		if (!user.isLoggedIn || !isSupported.value) {
			listeners.value = [];
			return;
		}
		lastReport = Date.now();
		try {
			const song = isPlaying.value ? playback.currentTrack?.path : undefined;
			const newListeners = await reportListening(clientId, song);
			songs.request(newListeners.flatMap(l => l.song || []));
			listeners.value = newListeners;
		} catch (e) {
			listeners.value = [];
			// Older servers don't have this
			if (e instanceof Response && (e.status == 404 || e.status == 405)) {
				isSupported.value = false;
			}
		}
	}

	watch([isPlaying, () => playback.currentTrack?.path], () => {
		clearTimeout(timer);
		timer = setTimeout(report, DELAY);
	});
	// Timers are slow while the page is in the background, but music keeps this going
	watch(() => playback.elapsedSeconds, () => {
		if (Date.now() - lastReport > INTERVAL) {
			report();
		}
	});
	useIntervalFn(report, INTERVAL, { immediateCallback: true });

	onScopeDispose(() => {
		clearTimeout(timer);
		listeners.value = [];
	});
}
