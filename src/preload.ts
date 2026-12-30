import { onScopeDispose } from "vue";

// Lossless songs are often larger than this, which is too much to keep in a phone's memory
const MAX_SIZE = 40 * 1000 * 1000;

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
			const response = await fetch(url, { signal: entry.abort.signal });
			const size = Number(response.headers.get("Content-Length"));
			if (!response.ok || !size || size > MAX_SIZE) {
				entry.abort.abort();
				return;
			}
			const blob = await response.blob();
			if (upcoming == entry) {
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
