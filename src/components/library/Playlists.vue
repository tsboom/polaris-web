<template>
	<div class="flex flex-col">
		<PageHeader title="Playlists" :actions="pageActions" />
		<div v-if="allPlaylists.length" class="grow min-h-0 flex flex-col">
			<FilterBar class="mb-4 lg:mb-8" v-model:text="filter" v-model:filters="tagFilters" />
			<LetterIndex :names="names" :scroll-to-row="scrollToPlaylist">
			<div ref="viewport" class="-mx-4 px-4 overflow-auto whitespace-nowrap">
				<div v-if="sorted.length" class="grid gap-x-2.5 divide-y divide-ls-200 dark:divide-ds-700"
					:class="{ 'min-w-[36rem]': playlists.canShare && !isPhone }" :style="{ gridTemplateColumns }">
					<div class="pb-2 grid grid-cols-subgrid col-span-full items-center text-xs font-semibold text-ls-500 dark:text-ds-400">
						<div />
						<div v-for="column of columns" :key="column.key" :class="column.class">
							<SortButton v-model="sort" :sort-key="column.key" :label="column.label"
								:align-right="column.alignRight" />
						</div>
						<div v-if="showGenres" class="text-right">Genres</div>
					</div>
					<div v-for="playlist in sorted" :key="JSON.stringify([playlist.owner, playlist.name])"
						data-pw="saved-playlist"
						class="grid grid-cols-subgrid col-span-full items-center py-4 text-xs text-ls-500 dark:text-ds-500">
						<div class="flex gap-2">
							<Button class="w-11 shrink-0" icon="play_arrow" severity="secondary" title="Play" aria-label="Play" @click="play(playlist)" />
							<EditPlaylistButton v-if="!getOtherOwner(playlist)" :name="playlist.name" icon-only class="w-11 shrink-0" />
						</div>
						<div v-for="column of columns" :key="column.key" :class="column.class">
							<template v-if="column.key == 'name'">
								<span v-link @click="router.push(makePlaylistURL(playlist.name, getOtherOwner(playlist)))"
									v-text="playlist.name" :title="playlist.name" class="cursor-pointer
									font-semibold text-sm
									text-ls-700 dark:text-ds-300
									hover:text-accent-600 hover:underline" />
								<div v-if="isPhone && playlists.canShare" class="mt-1">
									{{ `${getOwnerName(playlist)} · ${playlist.num_songs} ${pluralize('song', playlist.num_songs ?? 0)} · ` }}
									<VisibilityIcon :is-public="!!playlist.is_public" class="!text-base" />
								</div>
								<div v-if="playlist.description" v-text="playlist.description" :title="playlist.description"
									class="mt-1 line-clamp-3" data-pw="playlist-description" />
							</template>
							<VisibilityIcon v-else-if="column.key == 'visibility'" :is-public="!!playlist.is_public"
								class="!text-xl" />
							<span v-else-if="column.key == 'songs'" v-text="playlist.num_songs" />
							<span v-else-if="column.key == 'duration'" v-text="formatLongDuration(playlist.duration)" />
							<span v-else-if="column.key == 'owner'" v-text="getOwnerName(playlist)" :title="getOwnerName(playlist)" />
							<span v-else-if="column.key == 'created'"
								v-text="playlist.created_at ? formatRecentDate(playlist.created_at, now) : 'Unknown'"
								:title="playlist.created_at ? formatDate(playlist.created_at) : undefined" />
						</div>
						<div v-if="showGenres"
							class="flex flex-wrap justify-end gap-2">
							<Badge v-for="genre of getMainGenres(playlist)" :label="genre" auto-color
								@click="onGenreClicked(genre)" />
						</div>
					</div>
				</div>
				<div v-else class="grow flex mt-40 short:mt-4 justify-center text-center">
					<BlankStateFiller icon="filter_alt_off">
						No playlists match this filter.
					</BlankStateFiller>
				</div>
			</div>
			</LetterIndex>
		</div>

		<div v-else-if="isLoading" class="grow flex mt-24 short:mt-4 items-start justify-center">
			<Spinner />
		</div>

		<Error v-else-if="error">
			Something went wrong while listing playlists.
		</Error>

		<div v-else-if="!allPlaylists.length" class="grow flex mt-40 short:mt-4 justify-center text-center">
			<BlankStateFiller icon="music_off">
				No playlists have been saved.
			</BlankStateFiller>
		</div>
	</div>
</template>

<script setup lang="ts">
import { vLink } from "@/link";
import { computed, onMounted, ref, useTemplateRef, watch } from "vue";
import { useElementSize, useMediaQuery, useTimestamp } from "@vueuse/core";
import { useRouter } from "vue-router";

import { PlaylistHeader } from "@/api/dto";
import { exportPlaylists as doExportPlaylists, getPlaylist } from "@/api/endpoints";
import Badge from "@/components/basic/Badge.vue";
import BlankStateFiller from "@/components/basic/BlankStateFiller.vue";
import Button from "@/components/basic/Button.vue";
import Error from "@/components/basic/Error.vue";
import FilterBar from "@/components/basic/FilterBar.vue";
import LetterIndex from "@/components/basic/LetterIndex.vue";
import SortButton from "@/components/basic/SortButton.vue";
import Spinner from "@/components/basic/Spinner.vue";
import PageHeader from "@/components/basic/PageHeader.vue";
import EditPlaylistButton from "@/components/library/EditPlaylistButton.vue";
import VisibilityIcon from "@/components/library/VisibilityIcon.vue";
import { hasGenres, isInYears, makeTagFilters, parseYears, saveTagFilters } from "@/filters";
import { formatDate, formatLongDuration, formatRecentDate, pluralize } from "@/format";
import { saveScrollState, useHistory } from "@/history";
import notify from "@/notify";
import { makeGenreURL, makePlaylistURL } from "@/router";
import { compareValues, SortState, SortValue } from "@/sort";
import { usePlaybackStore } from "@/stores/playback";
import { makePlaybackName, usePlaylistsStore } from "@/stores/playlists";
import { useSongsStore } from "@/stores/songs";
import { useUserStore } from "@/stores/user";

const router = useRouter();
const playback = usePlaybackStore();
const playlists = usePlaylistsStore();
const user = useUserStore();

const isLoading = ref(false);
const error = ref(false);

onMounted(async () => {
	try {
		isLoading.value = true;
		await playlists.fetchList();
	} catch (e) {
		error.value = true;
	}
	isLoading.value = false;
});

const viewport = useTemplateRef("viewport");

const pageActions = computed(() => [
	{ label: "Import", icon: "download", action: importPlaylists },
	{ label: "Export", icon: "upload", action: exportPlaylists, disabled: !playlists.listing.length },
]);

const isPhone = useMediaQuery("(width < 40rem)");

const now = useTimestamp({ interval: 60 * 1000 });

const filter = ref("");
const tagFilters = ref(makeTagFilters());
const genres = computed(() => tagFilters.value.genres);
const years = computed(() => parseYears(tagFilters.value));

// Lists of playlists don't mention their songs, so look those up when filtering by year
const songs = useSongsStore();
const songPaths = ref(new Map<string, string[]>());
const getKey = (playlist: PlaylistHeader) => JSON.stringify([playlist.owner, playlist.name]);

function isFromYears(playlist: PlaylistHeader) {
	return !years.value || !!songPaths.value.get(getKey(playlist))?.some(path => {
		const song = songs.cache.get(path);
		return !!song && isInYears(years.value, song.year);
	});
}

type SortKey = "name" | "songs" | "duration" | "owner" | "created" | "visibility";

const wrapClass = "whitespace-normal [overflow-wrap:anywhere]";

// Columns are sized based on what they contain
const columns = computed(() => {
	const columns: { key: SortKey, label: string, width: string, class?: string, alignRight?: boolean, needsSharing?: boolean }[] = [
		{ key: "name", label: "Name", width: "minmax(8rem, auto)", class: wrapClass },
		{ key: "visibility", label: "Visibility", width: "max-content", needsSharing: true },
		{ key: "songs", label: "Songs", width: "max-content", class: "text-right", alignRight: true, needsSharing: true },
		{ key: "duration", label: "Length", width: "max-content", class: "text-right", alignRight: true },
		{ key: "owner", label: "Creator", width: "minmax(5rem, auto)", class: wrapClass, needsSharing: true },
		{ key: "created", label: "Created", width: "max-content", needsSharing: true },
	];
	// Older servers don't provide the rest
	return columns.filter(c => isPhone.value ? c.key == "name" || c.key == "duration" : playlists.canShare || !c.needsSharing);
});

const { width } = useElementSize(viewport);
const showGenres = computed(() => width.value >= 960);

const gridTemplateColumns = computed(() => [
	"max-content",
	...columns.value.map(c => c.width),
	...(showGenres.value ? ["minmax(10rem, auto)"] : []),
].join(" "));

const allPlaylists = computed(() => [...playlists.listing, ...playlists.sharedByOthers]);

watch([() => !!years.value, allPlaylists], ([isNeeded, playlists]) => {
	for (const playlist of isNeeded ? playlists : []) {
		const key = getKey(playlist);
		if (!songPaths.value.has(key)) {
			songPaths.value.set(key, []);
			getPlaylist(playlist.name, getOtherOwner(playlist))
				.then(p => songPaths.value.set(key, p.songs.paths))
				.catch(() => songPaths.value.delete(key));
		}
	}
}, { immediate: true });

const sort = ref<SortState<SortKey>>({ key: "name", descending: false });
const sorted = computed(() => {
	const query = filter.value.toLowerCase();
	const { key, descending } = sort.value;
	return allPlaylists.value
		.filter(p => p.name.toLowerCase().includes(query) || getOwnerName(p).toLowerCase().includes(query))
		.filter(p => hasGenres(genres.value, Object.keys(p.num_songs_by_genre)) && isFromYears(p))
		.sort((a, b) =>
			compareValues(getSortValue(a, key), getSortValue(b, key), descending)
			|| compareValues(a.name, b.name)
			|| compareValues(a.owner, b.owner)
		);
});

const names = computed(() => sort.value.key == "name" && !sort.value.descending ? sorted.value.map(p => p.name) : []);

function scrollToPlaylist(index: number) {
	const playlist = viewport.value?.querySelectorAll("[data-pw=saved-playlist]")[index];
	if (viewport.value && playlist) {
		viewport.value.scrollTop += playlist.getBoundingClientRect().top - viewport.value.getBoundingClientRect().top;
	}
}

function getSortValue(playlist: PlaylistHeader, key: SortKey): SortValue {
	switch (key) {
		case "name": return playlist.name;
		case "songs": return playlist.num_songs;
		case "duration": return playlist.duration;
		case "owner": return getOwnerName(playlist);
		case "created": return playlist.created_at;
		case "visibility": return playlist.is_public ? "Public" : "Private";
	}
}

function getOwnerName(playlist: PlaylistHeader) {
	return playlist.owner_display_name || playlist.owner || "";
}

// Undefined for playlists from the current user
function getOtherOwner(playlist: PlaylistHeader) {
	return playlist.owner == user.name ? undefined : playlist.owner;
}

function getMainGenres(playlist: PlaylistHeader) {
	let genres = Object.entries(playlist.num_songs_by_genre).map(([genre, count]) => ({ genre, count }));
	genres.sort((a, b) => {
		if (a.count != b.count) {
			return a.count - b.count
		} else {
			return a.genre < b.genre ? 1 : -1;
		}
	}).reverse();
	let displayGenres = genres.slice(0, 5).map(({ genre }) => genre);
	return displayGenres;
}

async function play(playlist: PlaylistHeader) {
	const songs = (await getPlaylist(playlist.name, getOtherOwner(playlist))).songs.paths;
	playback.clear();
	playback.stop();
	playback.queueTracks(songs);
	playback.setName(makePlaybackName(playlist.name, getOtherOwner(playlist) && getOwnerName(playlist)));
}

function onGenreClicked(name: string) {
	router.push(makeGenreURL(name));
}

function exportPlaylists() {
	doExportPlaylists().then(({ filename, payload }) => {
		const link = document.createElement("a");
		const url = window.URL.createObjectURL(payload);
		link.href = url;
		link.download = filename;
		link.click();
		URL.revokeObjectURL(url);
	});
}

function importPlaylists() {
	const input = document.createElement("input");
	input.type = "file";
	input.accept = ".m3u,.m3u8,.zip";
	input.multiple = true;
	input.onchange = async e => {
		const files = [];
		const numFiles = input.files?.length || 0;
		for (let i = 0; i < numFiles; i++) {
			const file = input.files?.item(i);
			if (!file) {
				continue;
			}
			const data = new Blob([await file.bytes()]);
			files.push({
				filename: file.name,
				content: data,
			});
		}
		try {
			await playlists.importPlaylists(files);
		} catch (e: any) {
			if (e instanceof Response) {
				const text = await e.text();
				const throttle = false;
				notify("Playlist Import Error", null, text, throttle);
			}
		}
	}
	input.click();
}

useHistory("playlists", [filter, sort, saveScrollState(viewport), saveTagFilters(tagFilters)]);
</script>
