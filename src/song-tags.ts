import { computed, MaybeRefOrGetter, toValue, watch } from "vue";

import { readSongTags, SongTags } from "@/file-metadata";
import { createFileQueue } from "@/file-queue";
import { getServerTags } from "@/server-tags";

// Ignore songs which are only scrolled past
const DELAY = 200;

const tags = createFileQueue<SongTags>("tags", readSongTags, { comment: "" }, async path => {
	const known = await getServerTags(path);
	return known && { comment: known.comment || "", bpm: known.bpm };
});

// Empty until the file has been read
export function getSongTags(path: string): SongTags {
	return tags.values.get(path) || { comment: "" };
}

export function useSongTagRequests(paths: MaybeRefOrGetter<string[]>, delay = DELAY) {
	watch(() => toValue(paths), (newPaths, _, onCleanup) => {
		let cancels: (() => void)[] = [];
		const timeout = setTimeout(() => cancels = newPaths.filter(p => p).map(p => tags.request(p, p)), delay);
		onCleanup(() => {
			clearTimeout(timeout);
			cancels.forEach(cancel => cancel());
		});
	}, { immediate: true });
}

export function useSongTags(path: MaybeRefOrGetter<string>, delay = DELAY) {
	const value = computed(() => toValue(path));
	const paths = computed(() => [value.value]);
	useSongTagRequests(paths, delay);
	return computed(() => getSongTags(value.value));
}
