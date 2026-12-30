import { shallowReactive, watch } from "vue";

import { isAudioStarved } from "@/audio-traffic";

const MAX_CONCURRENT = 4;
// Reading files slows down the current song when it is barely keeping up, so do much less of it then
const STARVED_INTERVAL = 5000;

// Reads information the Polaris API doesn't expose from the files themselves, a few at a time
export function createFileQueue<T>(description: string, read: (path: string) => Promise<T>, fallback: T) {
	const values = shallowReactive(new Map<string, T>());
	const inProgress = new Set<string>();
	const wanted = new Map<string, { path: string, numRequests: number }>();

	let lastStart = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	watch(isAudioStarved, isStarved => isStarved || readNext(), { flush: "sync" });

	function readNext() {
		clearTimeout(timer);
		for (const [key, { path }] of wanted) {
			if (inProgress.size >= MAX_CONCURRENT) {
				return;
			}
			if (values.has(key) || inProgress.has(key)) {
				continue;
			}
			if (isAudioStarved.value) {
				const delay = lastStart + STARVED_INTERVAL - Date.now();
				if (inProgress.size || delay > 0) {
					timer = setTimeout(readNext, Math.max(delay, 500));
					return;
				}
			}
			lastStart = Date.now();
			inProgress.add(key);
			read(path)
				.catch(e => {
					console.log(`Could not read ${description} from '${path}'`, e);
					return fallback;
				})
				.then(value => {
					values.set(key, value);
					inProgress.delete(key);
					wanted.delete(key);
					readNext();
				});
		}
	}

	// Returns a function which cancels the request, unless it has already started or something else needs it
	function request(key: string, path: string): () => void {
		if (values.has(key)) {
			return () => { };
		}
		const entry = wanted.get(key) || { path, numRequests: 0 };
		entry.numRequests += 1;
		wanted.set(key, entry);
		readNext();
		return () => {
			entry.numRequests -= 1;
			if (!entry.numRequests && wanted.get(key) == entry && !inProgress.has(key)) {
				wanted.delete(key);
			}
		};
	}

	return { values, request };
}
