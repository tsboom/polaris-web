import { computed, MaybeRefOrGetter, toValue, watch } from "vue";

import { readFileComment } from "@/file-metadata";
import { createFileQueue } from "@/file-queue";

// Ignore songs which are only scrolled past
const DELAY = 200;

const comments = createFileQueue("comment", readFileComment);

// Empty until the file has been read, or if it has no comment
export function useSongComment(path: MaybeRefOrGetter<string>) {
	watch(() => toValue(path), (newPath, _, onCleanup) => {
		if (!newPath) {
			return;
		}
		let cancel = () => { };
		const timeout = setTimeout(() => cancel = comments.request(newPath, newPath), DELAY);
		onCleanup(() => {
			clearTimeout(timeout);
			cancel();
		});
	}, { immediate: true });

	return computed(() => comments.values.get(toValue(path)) || "");
}
