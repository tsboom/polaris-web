<template>
	<div class="flex flex-col">
	<!-- With a large cover, everything scrolls together. Otherwise, only the songs do. -->
	<div ref="page" class="grow min-h-0 flex flex-col xl:overflow-y-auto xl:-mx-4 xl:px-4 xl:-mt-3 xl:pt-3" data-pw="album-page">
		<PageHeader :title="header" back-to="/albums" :actions="pageActions">
			<template #jumbo v-if="!error && isTinyScreen">
				<div class="lg:mb-4 flex gap-4 items-start shrink-0">
					<div class="flex flex-col basis-[105px] aspect-square shrink-0">
						<Draggable :make-payload="makeAlbumPayload" class="cursor-grab">
							<AlbumArt :url="smallArtworkURL" />
							<template #drag-preview>
								<AlbumDragPreview v-if="details" :album="details" />
							</template>
						</Draggable>
					</div>
					<div class="grow self-stretch flex flex-col gap-2 pb-3 border-b border-ls-200 dark:border-ds-700">
						<div>
							<span v-text="`${albumKey.name}`" class="text-md font-bold text-ls-700 dark:text-ds-300" />
							<span v-if="details?.year" v-text="` (${details.year})`"
								class="text-xs italic text-ls-400 dark:text-ds-500" />
						</div>
						<div class="text-xs uppercase font-medium text-ls-500 dark:text-ds-400">
							<span v-text="`By `" />
							<span v-for="(artist, index) of artists" class="inline-flex">
								<span v-text="artist" :class="isFakeArtist(artist) ? '' :
									'cursor-pointer underline text-accent-600 dark:text-accent-700'" @click="onArtistClicked(artist)" />
								<span v-if="index == artists.length - 2">&nbsp;&&nbsp;</span>
								<span v-else-if="index < artists.length - 1">,&nbsp;</span>
							</span>
							<span v-if="labels" v-text="` · ${labels}`" title="Label" data-pw="album-label" />
						</div>
						<div class="max-h-6 overflow-hidden flex flex-wrap gap-2">
							<Badge v-for="genre of genres" :label="genre" :auto-color="true"
								@click="onGenreClicked(genre)" />
						</div>
					</div>
				</div>
			</template>
			<template #before-actions>
				<Select v-if="album" v-model="fileType" :options="fileTypeOptions" class="relative z-20 w-28 shrink-0"
					data-pw="file-type" title="File type" aria-label="File type" />
			</template>
		</PageHeader>

		<div v-if="!error" class="grow min-h-0 xl:min-h-fit xl:shrink-0 flex flex-col gap-4 lg:gap-8 xl:gap-0">

			<div class="basis-10 shrink-0 flex gap-8 items-center mb-8 hidden xl:inline-flex">
				<div class="shrink-[1] text-xs xl:text-sm uppercase font-medium text-ls-500 dark:text-ds-400">
					<span v-text="`By `" />
					<span v-for="(artist, index) of artists">
						<span v-text="artist" :class="isFakeArtist(artist) ? '' :
							'cursor-pointer underline text-accent-600 dark:text-accent-700'" @click="onArtistClicked(artist)" />
						<span v-if="index == artists.length - 2">&nbsp;&&nbsp;</span>
						<span v-else-if="index < artists.length - 1">,&nbsp;</span>
					</span>
					<span v-if="labels" v-text="` · ${labels}`" title="Label" data-pw="album-label" />
				</div>
				<div class="shrink-[2] basis-80 grow max-h-6 overflow-hidden flex flex-wrap justify-end gap-2">
					<Badge v-for="genre of genres" :label="genre" :auto-color="true" @click="onGenreClicked(genre)" />
				</div>
			</div>

			<div class="min-h-0 flex items-start gap-8">
				<div class="basis-2/5 shrink-0 hidden xl:block pb-4" data-pw="album-cover">
					<Draggable :make-payload="makeAlbumPayload" class="cursor-grab">
						<AlbumArt :url="artworkURL" :preview="smallArtworkURL" rounding="rounded-lg"
							class="shadow-lg shadow-ls-100 dark:shadow-ds-900" />
						<template #drag-preview>
							<AlbumDragPreview v-if="details" :album="details" />
						</template>
					</Draggable>
					<div class="mt-3 px-4 italic text-ls-500 dark:text-ds-400 text-xs text-center">
						<span v-text="albumKey.name" /><span v-if="details?.year" v-text="` (${details.year})`" />
					</div>
				</div>
				<div v-if="album" class="grow min-w-0 min-h-0 self-stretch flex flex-col">
				<div v-if="visibleSongs.length > 1" class="shrink-0 mb-2 flex items-center gap-4 text-xs font-semibold whitespace-nowrap
					text-ls-500 dark:text-ds-400" data-pw="album-sort">
					<SortButton v-model="sort" sort-key="track" label="#" class="w-6 justify-end" aria-label="Track number" title="Sort by track number" />
					<SortButton v-model="sort" sort-key="title" label="Title" />
					<SortButton v-model="sort" sort-key="artist" label="Artist" />
				</div>
				<div ref="list" class="grow -mx-4 px-4 pt-1 pb-4 overflow-y-auto xl:overflow-visible flex flex-col gap-8"
					tabindex="0" role="listbox" aria-label="Songs" aria-multiselectable="true"
					:aria-activedescendant="focusedIndex >= 0 ? `${listId}-${focusedIndex}` : undefined" @keydown="onKeyDown">
					<div v-for="[discNumber, songs] of discs" class="flex flex-col">
						<SectionTitle v-if="discs?.size && discNumber" icon="numbers" :label="`Disc ${discNumber}`" />
						<Draggable :make-payload="() => new DndPayloadSongs(selection)" v-for="(song, index) of songs"
							@draggable-start="onDragStart($event, song)" :allow-pointer-events-inside="true">
							<AlbumSong ref="albumSongs" v-for="_i of [0]" :song="song" :album-artists="artists" role="option"
								:id="`${listId}-${visibleSongs.findIndex(s => s.path == song.path)}`" :aria-selected="selectedKeys.has(song.path)"
								:selected="selectedKeys.has(song.path)" :focused="focusedKey == song.path"
								:is-last="index == songs.length - 1"
								@click="onSongClicked($event, song)"
								@dblclick="!isTouch && playSong(song)"
								@menu="(e: MouseEvent) => onSongRightClicked(e, song)"
								@contextmenu="(e: MouseEvent) => onSongRightClicked(e, song)" />
							<template #drag-preview="{ payload }">
								<div class="flex items-center gap-2">
									<Icon name="music_note" />
									<span v-text="payload.getDescription()" />
								</div>
							</template>
						</Draggable>
					</div>
				</div>
				</div>
				<div v-else class="grow flex mt-24 short:mt-4 items-start justify-center">
					<Spinner />
				</div>
			</div>
			<ContextMenu ref="contextMenu" :items="contextMenuItems" />
		</div>

		<Error v-else>
			Something went wrong while listing songs.
		</Error>
	</div>
	</div>
</template>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
import { computed, Ref, ref, useTemplateRef, watch, useId } from "vue";
import { useAsyncState, useMediaQuery } from "@vueuse/core";
import { useRouter } from "vue-router";

import { AlbumKey, Song } from "@/api/dto";
import { getAlbum, makeThumbnailURL } from "@/api/endpoints";
import AlbumArt from '@/components/AlbumArt.vue';
import Badge from '@/components/basic/Badge.vue';
import ContextMenu, { ContextMenuItem } from '@/components/basic/ContextMenu.vue';
import Draggable from '@/components/basic/Draggable.vue';
import Error from '@/components/basic/Error.vue';
import PageHeader from '@/components/basic/PageHeader.vue';
import SectionTitle from '@/components/basic/SectionTitle.vue';
import Select, { SelectOption } from '@/components/basic/Select.vue';
import SortButton from '@/components/basic/SortButton.vue';
import Spinner from '@/components/basic/Spinner.vue';
import AlbumDragPreview from '@/components/library/AlbumDragPreview.vue';
import AlbumSong from '@/components/library/AlbumSong.vue';
import { DndPayloadAlbum, DndPayloadAlbumKey, DndPayloadSongs } from "@/dnd";
import { filterByFileType, getPreferredTypes, isHomeAddress, listFileTypes } from "@/file-types";
import { formatArtists, formatTitle, isFakeArtist } from "@/format";
import { saveScrollState, useHistory } from "@/history";
import { getKnownAlbum } from "@/known-albums";
import { getLabels, useLabelRequests } from "@/labels";
import { useTouch } from "@/layout";
import { makeArtistURL, makeGenreURL, makeSongURL } from "@/router";
import { compareValues, SortState } from "@/sort";
import { usePlaybackStore } from "@/stores/playback";
import { useSongsStore } from "@/stores/songs";
import useMultiselect from "@/multiselect";

const playback = usePlaybackStore();
const songs = useSongsStore();
const router = useRouter();

const props = defineProps<{ albumKey: AlbumKey }>();

const list = useTemplateRef("list");
const page = useTemplateRef("page");
const albumSongs = useTemplateRef("albumSongs");
const contextMenu = useTemplateRef("contextMenu");

const isTouch = useTouch();
const isTinyScreen = useMediaQuery("(width < 80rem)");
const viewport = computed(() => isTinyScreen.value ? list.value : page.value);

const { state: album, error, execute: fetchAlbum } = useAsyncState(
	(key: AlbumKey) => getAlbum(key),
	undefined,
	{ immediate: false, resetOnExecute: true }
);

const header = computed((): string => {
	return props.albumKey.name || "Unknown Album";
});

const pageActions = [
	{ label: "Queue All", icon: "playlist_add", action: queue, testID: "queue-all" },
];

const contextMenuItems = computed(() => {
	const items: ContextMenuItem[] = [
		{ label: "Play", shortcut: "Enter", action: () => { queueSelection(true) } },
		{ label: "Queue", shortcut: "Shift+Enter", action: () => { queueSelection(false) } },
	];

	if (selection.value.length == 1) {
		const songURL = makeSongURL(selection.value[0].path);
		items.push({ label: "File Properties", action: () => { router.push(songURL); } });
	}

	return items;
});

function makeAlbumPayload() {
	return album.value ? new DndPayloadAlbum({ ...album.value, songs: visibleSongs.value })
		: new DndPayloadAlbumKey(props.albumKey.name, props.albumKey.artists);
}

// Usually already known from the list this album was opened from
const details = computed(() => album.value || getKnownAlbum(props.albumKey));

// The link to this page may only have the artists of a song on a compilation
const artists = computed(() => details.value?.main_artists || props.albumKey.artists);

const smallArtworkURL = computed(() => details.value?.artwork ? makeThumbnailURL(details.value.artwork, "small") : undefined);
const artworkURL = computed(() => details.value?.artwork ? makeThumbnailURL(details.value.artwork, "large") : undefined);

const ALL_FILE_TYPES = "all";
const preferredTypes = computed(() => getPreferredTypes(isTouch.value, isHomeAddress(location.hostname)));
const chosenFileType: Ref<string | null> = ref(null);

const fileTypeOptions = computed((): SelectOption<string>[] => {
	const types = listFileTypes(album.value?.songs || [], preferredTypes.value);
	const options = types.map(t => ({ label: t, value: t, key: t }));
	return [...options, { label: "All files", value: ALL_FILE_TYPES, key: ALL_FILE_TYPES }];
});

const fileType = computed({
	get: () => fileTypeOptions.value.find(o => o.value == chosenFileType.value) || fileTypeOptions.value[0],
	set: (option: SelectOption<string>) => { chosenFileType.value = option.value; },
});

type SortKey = "track" | "title" | "artist";
const defaultSort: SortState<SortKey> = { key: "track", descending: false };
const sort = ref(defaultSort);

const visibleSongs = computed(() => {
	const songs = album.value ? filterSongs(album.value.songs) : [];
	const { key, descending } = sort.value;
	if (key == "track") {
		// Already in this order
		return descending ? [...songs].reverse() : songs;
	}
	const getValue = (song: Song) => key == "title" ? formatTitle(song)
		: formatArtists(song.artists?.length ? song.artists : song.album_artists || []);
	return [...songs].sort((a, b) => compareValues(getValue(a), getValue(b), descending));
});

function filterSongs(songs: Song[]) {
	const type = chosenFileType.value || listFileTypes(songs, preferredTypes.value)[0];
	return type == ALL_FILE_TYPES ? songs : filterByFileType(songs, type, preferredTypes.value);
}

const discs = computed(() => {
	if (!album.value) {
		return undefined;
	}
	if (sort.value.key != "track") {
		return new Map([[undefined, visibleSongs.value]]);
	}
	let discs = new Map<number | undefined, Song[]>();
	for (const song of visibleSongs.value) {
		let disc = discs.get(song.disc_number);
		if (!disc) {
			disc = [];
			discs.set(song.disc_number, disc);
		}
		disc.push(song);
	}
	return discs;
});

useLabelRequests(() => album.value?.songs || [], 0);
const labels = computed(() => getLabels(album.value?.songs || []));

const genres = computed(() => {
	if (!album.value) {
		return undefined;
	}
	let counts = new Map<string, number>();
	for (const song of album.value.songs) {
		for (const genre of song.genres || []) {
			counts.set(genre, 1 + (counts.get(genre) || 0));
		}
	}
	let names = [...counts.keys()];
	names.sort((a, b) => (counts.get(b) || 0) - (counts.get(a) || 0));
	return names;
});

const { clickItem, selection, selectItem, selectedKeys, focusedKey, multiselect, pivotKey } = useMultiselect(
	() => {
		return visibleSongs.value.map(s => ({ key: s.path, ...s }));
	},
	{ onMove: snapScrolling }
);

// Screen readers read the row with this position
const listId = useId();
const focusedIndex = computed(() => visibleSongs.value.findIndex(s => s.path == focusedKey.value));

if (!useHistory("album", [album, selectedKeys, focusedKey, pivotKey, saveScrollState(viewport), chosenFileType, sort])) {
	fetchAlbum(0, props.albumKey);
} else {
	songs.ingest(album.value?.songs ?? []);
}

watch(() => props.albumKey, () => {
	chosenFileType.value = null;
	sort.value = defaultSort;
	fetchAlbum(0, props.albumKey);
});

async function queue() {
	const songs = await listSongs();
	playback.queueTracks(songs);
}

async function listSongs() {
	if (album.value) {
		return visibleSongs.value.map(s => s.path);
	}
	return getAlbum(props.albumKey).then(a => filterSongs(a.songs).map(s => s.path));
}

function onArtistClicked(name: string) {
	if (!isFakeArtist(name)) {
		router.push(makeArtistURL(name));
	}
}

function onGenreClicked(name: string) {
	router.push(makeGenreURL(name));
}

function onSongClicked(event: MouseEvent, song: Song) {
	clickItem(event, { key: song.path, ...song });
	if (isTouch.value) {
		playSong(song);
	}
}

function playSong(song: Song) {
	playback.playAlone(song.path);
}

function onSongRightClicked(event: MouseEvent, song: Song) {
	if (!selectedKeys.value.has(song.path)) {
		selectItem({ key: song.path, ...song });
	}
	contextMenu.value?.show(event);
}

function onDragStart(event: DragEvent, song: Song) {
	if (!selectedKeys.value.has(song.path)) {
		selectItem({ key: song.path, ...song });
	}
}

function onKeyDown(event: KeyboardEvent) {
	multiselect.onKeyDown(event);
	if (event.code == "Enter") {
		queueSelection(!event.shiftKey);
	}
}

async function queueSelection(replace: boolean) {
	const tracks = selection.value.map(s => s.path);
	if (!tracks.length) {
		return;
	}

	if (replace) {
		playback.playSelection(tracks);
	} else {
		playback.queueTracks(tracks);
	}
}

function snapScrolling() {
	const songElement = albumSongs.value?.find(s => s?.song.path == focusedKey.value)?.$el as HTMLElement | undefined;
	if (!viewport.value || !songElement) {
		return;
	}

	const viewportRect = viewport.value.getBoundingClientRect();
	const songRect = songElement.getBoundingClientRect();
	const padding = 4 * songRect.height;

	let delta = 0;
	if (songRect.top < viewportRect.top + padding) {
		delta = songRect.top - viewportRect.top - padding;
	} else if (songRect.bottom > viewportRect.bottom - padding) {
		delta = songRect.bottom - viewportRect.bottom + padding;
	}

	viewport.value.scrollBy({ top: delta, behavior: "instant" });
}

</script>
