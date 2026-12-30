import { onScopeDispose, watch } from "vue";

import { isAudioStarved } from "@/audio-traffic";

// Enough for most lossless songs, with less for phones as they have less memory
const MAX_SIZE = 200 * 1000 * 1000;
const MAX_SIZE_PHONE = 80 * 1000 * 1000;
// Songs are downloaded in pieces, to leave the network to the current song in between
const PIECE_SIZE = 512 * 1000;

const isPhone = () => window.matchMedia("(pointer: coarse)").matches;

function whenAudioIsFine(signal: AbortSignal): Promise<void> {
	return new Promise((resolve, reject) => {
		const stop = watch(isAudioStarved, isStarved => {
			if (!isStarved) {
				queueMicrotask(() => stop());
				resolve();
			}
		}, { immediate: true });
		signal.addEventListener("abort", () => { stop(); reject(signal.reason); }, { once: true });
	});
}

// Downloads one song ahead of time, so that it can start without waiting for the network
export function useSongPreloader() {
	let upcoming: { url: string, abort: AbortController, blobURL?: string } | undefined;
	let playing: string | undefined;

	function cancel() {
		upcoming?.abort.abort();
		if (upcoming?.blobURL) {
			URL.revokeObjectURL(upcoming.blobURL);
		}
		upcoming = undefined;
	}

	async function preload(url: string) {
		if (upcoming?.url == url) {
			return;
		}
		cancel();
		const entry: typeof upcoming = { url, abort: new AbortController() };
		upcoming = entry;
		try {
			const { signal } = entry.abort;
			const pieces: Blob[] = [];
			let type = "";
			let size = Infinity;
			for (let start = 0; start < size; start += PIECE_SIZE) {
				await whenAudioIsFine(signal);
				const response = await fetch(url, { signal, headers: { "Range": `bytes=${start}-${start + PIECE_SIZE - 1}` } });
				size = Number(response.headers.get("Content-Range")?.split("/")[1]);
				if (response.status != 206 || !size || size > (isPhone() ? MAX_SIZE_PHONE : MAX_SIZE)) {
					entry.abort.abort();
					return;
				}
				type = response.headers.get("Content-Type") || "";
				pieces.push(await response.blob());
			}
			const blob = new Blob(pieces, { type });
			if (upcoming == entry && blob.size == size) {
				entry.blobURL = URL.createObjectURL(blob);
			}
		} catch (e) {
			// The song will be downloaded normally when it is its turn
		}
	}

	// Returns where to play a song from: memory if it is already there, or its normal address
	function take(url: string): string {
		if (playing) {
			URL.revokeObjectURL(playing);
			playing = undefined;
		}
		if (upcoming?.url == url && upcoming.blobURL) {
			playing = upcoming.blobURL;
			upcoming = undefined;
			return playing;
		}
		cancel();
		return url;
	}

	onScopeDispose(() => {
		cancel();
		if (playing) {
			URL.revokeObjectURL(playing);
		}
	});

	return { cancel, preload, take };
}
