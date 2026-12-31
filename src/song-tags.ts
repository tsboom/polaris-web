import { computed, MaybeRefOrGetter, toValue, watch } from "vue";

import { readSongTags, SongTags } from "@/file-metadata";
import { createFileQueue } from "@/file-queue";
import { getServerTags } from "@/server-tags";
import { getDetectedBPM } from "@/song-tempo";

// Ignore songs which are only scrolled past
const DELAY = 200;

const tags = createFileQueue<SongTags>("tags", readSongTags, { comment: "" }, async path => {
	const known = await getServerTags(path);
	return known && { comment: known.comment || "", bpm: known.bpm };
});

// Empty until the file has been read
export function getSongTags(path: string): SongTags & { isBPMDetected?: boolean } {
	const known = tags.values.get(path) || { comment: "" };
	const detected = known.bpm ? undefined : getDetectedBPM(path);
	return detected ? { ...known, bpm: detected, isBPMDetected: true } : known;
}

export function isMissingBPM(path: string): boolean {
	return tags.values.has(path) && !getSongTags(path).bpm;
}

// Detected tempos are less certain than those in the tags of a song
export function formatBPM({ bpm, isBPMDetected }: ReturnType<typeof getSongTags>): string {
	return bpm ? `${isBPMDetected ? "~" : ""}${bpm}` : "";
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
