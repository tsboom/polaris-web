import { MaybeRefOrGetter, toValue, watch } from "vue";

import { Song } from "@/api/dto";
import { readFileLabel } from "@/file-metadata";
import { createFileQueue } from "@/file-queue";
import { getFileExtension } from "@/format";
import { getServerTags } from "@/server-tags";

// Ignore songs which are only scrolled past
const DELAY = 200;

// In these formats, record labels are usually in the `ORGANIZATION` tag. Polaris reads the `PUBLISHER` tag instead.
const UNRELIABLE_FORMATS = new Set(["flac", "ogg", "opus"]);

const albumLabels = createFileQueue("record label", readFileLabel, "", async path => {
	const known = await getServerTags(path);
	return known && (known.label || "");
});

// Songs from an album share the same label, so only one of its files has to be read
function getAlbumKey(song: Song) {
	const artists = song.album_artists?.length ? song.album_artists : song.artists;
	return song.album ? JSON.stringify([song.album, artists]) : song.path;
}

function isInFile(song: Song) {
	return !song.labels?.length || UNRELIABLE_FORMATS.has(getFileExtension(song.path).toLowerCase());
}

// Up to date once labels have been requested
export function getLabel(song: Song): string {
	return (isInFile(song) && albumLabels.values.get(getAlbumKey(song))) || song.labels?.join(", ") || "";
}

export function getLabels(songs: Song[]): string {
	return [...new Set(songs.map(getLabel).filter(l => l))].join(", ");
}

export function useLabelRequests(songs: MaybeRefOrGetter<Song[]>, delay = DELAY) {
	watch(() => toValue(songs), (newSongs, _, onCleanup) => {
		let cancels: (() => void)[] = [];
		const timeout = setTimeout(() => {
			const albums = new Map(newSongs.filter(isInFile).map(s => [getAlbumKey(s), s.path]));
			cancels = [...albums].map(([key, path]) => albumLabels.request(key, path));
		}, delay);
		onCleanup(() => {
			clearTimeout(timeout);
			cancels.forEach(cancel => cancel());
		});
	}, { immediate: true });
}
