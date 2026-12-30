import { computed, MaybeRefOrGetter, toValue, watch } from "vue";

import { readSongTags, SongTags } from "@/file-metadata";
import { createFileQueue } from "@/file-queue";

// Ignore songs which are only scrolled past
const DELAY = 200;

const tags = createFileQueue<SongTags>("tags", readSongTags, { comment: "" });

// Empty until the file has been read
export function getSongTags(path: string): SongTags {
	return tags.values.get(path) || { comment: "" };
}

export function useSongTagRequests(paths: MaybeRefOrGetter<string[]>) {
	watch(() => toValue(paths), (newPaths, _, onCleanup) => {
		let cancels: (() => void)[] = [];
		const timeout = setTimeout(() => cancels = newPaths.filter(p => p).map(p => tags.request(p, p)), DELAY);
		onCleanup(() => {
			clearTimeout(timeout);
			cancels.forEach(cancel => cancel());
		});
	}, { immediate: true });
}

export function useSongTags(path: MaybeRefOrGetter<string>) {
	const value = computed(() => toValue(path));
	const paths = computed(() => [value.value]);
	useSongTagRequests(paths);
	return computed(() => getSongTags(value.value));
}
