<template>
	<div class="flex flex-col">
		<PageHeader title="Profile" wrap>
			<template #post-title>
				<Button v-if="isMobile" label="Sign Out" icon="logout" severity="tertiary" size="sm" class="shrink-0"
					data-pw="logout" @click="user.logout" />
			</template>
		</PageHeader>

		<div ref="viewport" class="grow min-h-0 overflow-y-auto -mx-4 px-4 pb-4" data-pw="profile">
			<p class="mb-6 flex items-center gap-2 text-sm text-ls-500 dark:text-ds-400">
				<Icon name="lock" class="!text-base !leading-none" />
				Signed in as {{ user.name }}. Only you can see this page.
			</p>

			<div class="flex gap-8" :class="isWide ? 'items-start' : 'flex-col'">

				<section class="min-w-0" :class="isWide ? 'order-2 basis-0 grow-[2]' : ''" aria-label="Your playlists" data-pw="profile-playlists">
					<h3 :class="headingClass">Your playlists</h3>
					<p v-if="playlistsError" :class="mutedClass">Your playlists could not be loaded.</p>
					<p v-else-if="arePlaylistsLoaded && !playlists.length" :class="mutedClass">You haven't made any playlists yet.</p>
					<ul v-else class="divide-y divide-ls-200 dark:divide-ds-700">
						<li v-for="playlist of visiblePlaylists" :key="playlist.name" class="py-2" data-pw="profile-playlist">
							<RouterLink :to="makePlaylistURL(playlist.name)" :class="linkClass" v-text="playlist.name" />
							<div :class="mutedClass">
								<template v-if="playlist.num_songs != undefined">{{ playlist.num_songs }} {{ pluralize("song", playlist.num_songs) }} · </template>
								<span v-if="playlist.created_at" :title="formatDate(playlist.created_at)">made {{ formatRecentDate(playlist.created_at, now) }}</span>
								<span v-else>date unknown</span>
							</div>
						</li>
					</ul>
					<Button v-if="visiblePlaylists.length < playlists.length" :label="`Show all ${playlists.length}`" severity="secondary"
						class="mt-3" data-pw="all-playlists" @click="showAllPlaylists = true" />
				</section>

				<section class="min-w-0" :class="isWide ? 'order-1 basis-0 grow-[3]' : ''" aria-label="Recent activity" data-pw="activity">
					<h3 :class="headingClass">Recent activity</h3>
					<Error v-if="historyError" class="mb-4">
						{{ historyError == "unsupported" ? "Your listening history needs a newer version of the Polaris server."
							: "Your listening history could not be loaded." }}
					</Error>

					<div v-for="day of days" :key="day.label" class="mb-6" data-pw="activity-day">
						<h4 class="mb-2 text-xs font-semibold text-ls-500 dark:text-ds-400" v-text="day.label" />
						<ol class="ml-2 border-l border-ls-300 dark:border-ds-600">
							<li v-for="event of day.events" :key="event.key" class="relative pl-5 py-1.5 flex items-center gap-3" data-pw="activity-event">
								<span class="absolute -left-1 size-2 rounded-full bg-accent-600" aria-hidden="true" />
								<div class="size-10 shrink-0 flex items-center justify-center">
									<AlbumArt v-if="event.path" :url="getArtwork(event.path)" />
									<Icon v-else name="queue_music" class="text-ls-400 dark:text-ds-500" />
								</div>
								<div class="grow min-w-0">
									<template v-if="event.path">
										<RouterLink v-if="songs.cache.has(event.path)" :to="makeSongURL(event.path)" :class="linkClass" v-text="getTitle(event.path)" />
										<!-- Songs can be moved or deleted after someone listened to them -->
										<span v-else class="text-sm [overflow-wrap:anywhere]" :class="mutedClass" v-text="getTitle(event.path)" />
										<div :class="mutedClass" class="[overflow-wrap:anywhere]">
											<template v-for="(artist, index) of getArtists(event.path)" :key="artist">
												<template v-if="index">, </template>
												<RouterLink :to="makeArtistURL(artist)" class="hover:underline" v-text="artist" />
											</template>
											<template v-if="getAlbum(event.path)">
												<template v-if="getArtists(event.path).length"> · </template>
												<RouterLink :to="getAlbum(event.path)!.url" class="hover:underline" v-text="getAlbum(event.path)!.name" />
											</template>
										</div>
									</template>
									<template v-else-if="event.playlist">
										<span class="text-sm" :class="mutedClass">Made the playlist </span>
										<RouterLink :to="makePlaylistURL(event.playlist)" :class="linkClass" v-text="event.playlist" />
									</template>
								</div>
								<time :datetime="new Date(event.time).toISOString()" class="shrink-0" :class="mutedClass" v-text="formatTime(event.time)" />
							</li>
						</ol>
					</div>

					<Button v-if="hasMore" label="Show more" severity="secondary" :disabled="isLoading" data-pw="more-activity" @click="loadMore" />
					<div v-else-if="isLoading" class="flex justify-center py-8">
						<Spinner />
					</div>
					<p v-else-if="!historyError && !plays.length" :class="mutedClass" data-pw="no-history">
						Songs you listen to will show up here.
					</p>
				</section>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, useTemplateRef } from "vue";
import { useElementSize, useIntervalFn, useTimestamp } from "@vueuse/core";
import { RouterLink } from "vue-router";

import { Play } from "@/api/dto";
import { getHistory, makeThumbnailURL } from "@/api/endpoints";
import AlbumArt from "@/components/AlbumArt.vue";
import Button from "@/components/basic/Button.vue";
import Error from "@/components/basic/Error.vue";
import Icon from "@/components/basic/Icon.vue";
import PageHeader from "@/components/basic/PageHeader.vue";
import Spinner from "@/components/basic/Spinner.vue";
import { formatDate, formatDay, formatRecentDate, formatTime, formatTitle, getPathTail, pluralize } from "@/format";
import { useMobileLayout } from "@/layout";
import { makeAlbumURLFromSong, makeArtistURL, makePlaylistURL, makeSongURL } from "@/router";
import { usePlaylistsStore } from "@/stores/playlists";
import { useSongsStore } from "@/stores/songs";
import { useUserStore } from "@/stores/user";

const PAGE_SIZE = 50;
const REFRESH_INTERVAL = 60 * 1000;

const headingClass = "mb-3 text-sm uppercase font-medium text-ls-500 dark:text-ds-400";
const mutedClass = "text-xs text-ls-500 dark:text-ds-400";
const linkClass = "text-sm font-semibold [overflow-wrap:anywhere] text-ls-700 dark:text-ds-300 hover:text-accent-600 hover:underline";

const isMobile = useMobileLayout();
const playlistsStore = usePlaylistsStore();
const songs = useSongsStore();
const user = useUserStore();

const { width } = useElementSize(useTemplateRef<HTMLElement>("viewport"));
const isWide = computed(() => width.value >= 800);
const now = useTimestamp({ interval: REFRESH_INTERVAL });

// Playlists

const arePlaylistsLoaded = ref(false);
const playlistsError = ref(false);
const showAllPlaylists = ref(false);

// Most recent first, and those from before dates were saved at the end
const playlists = computed(() => [...playlistsStore.listing].sort((a, b) => (b.created_at || 0) - (a.created_at || 0)));
const visiblePlaylists = computed(() => showAllPlaylists.value ? playlists.value : playlists.value.slice(0, isWide.value ? 10 : 3));

onMounted(async () => {
	try {
		await playlistsStore.fetchList();
	} catch (e) {
		playlistsError.value = true;
	}
	arePlaylistsLoaded.value = true;
});

// Listening history

const plays = shallowRef<Play[]>([]);
const hasMore = ref(false);
const isLoading = ref(false);
const historyError = ref<"unsupported" | "failed">();

function addPlays(newPlays: Play[]) {
	const known = new Map([...plays.value, ...newPlays].map(p => [`${p.played_at} ${p.path}`, p]));
	plays.value = [...known.values()].sort((a, b) => b.played_at - a.played_at);
	songs.request(newPlays.map(p => p.path));
}

async function loadMore() {
	if (isLoading.value) {
		return;
	}
	isLoading.value = true;
	try {
		const older = await getHistory(PAGE_SIZE, plays.value.at(-1)?.played_at);
		addPlays(older);
		hasMore.value = older.length == PAGE_SIZE;
		historyError.value = undefined;
	} catch (e) {
		historyError.value = e instanceof Response && e.status == 404 ? "unsupported" : "failed";
	}
	isLoading.value = false;
}

onMounted(loadMore);

// Songs that are playing while this page is open
useIntervalFn(async () => {
	if (isLoading.value || historyError.value) {
		return;
	}
	try {
		addPlays(await getHistory(PAGE_SIZE));
	} catch (e) {
		// There is another chance soon
	}
}, REFRESH_INTERVAL);

// Timeline

interface ActivityEvent {
	key: string,
	time: number,
	path?: string,
	playlist?: string,
}

const events = computed(() => {
	const events: ActivityEvent[] = plays.value.map(p => ({ key: `${p.played_at} ${p.path}`, time: p.played_at, path: p.path }));
	// What happened before the last song in the list comes with the next part of it
	const start = hasMore.value ? plays.value.at(-1)?.played_at || 0 : 0;
	for (const { name, created_at } of playlists.value) {
		if (created_at && created_at * 1000 >= start) {
			events.push({ key: `playlist ${name}`, time: created_at * 1000, playlist: name });
		}
	}
	return events.sort((a, b) => b.time - a.time);
});

const days = computed(() => {
	const days: { label: string, events: ActivityEvent[] }[] = [];
	for (const event of events.value) {
		const label = formatDay(event.time, now.value);
		if (days.at(-1)?.label != label) {
			days.push({ label, events: [] });
		}
		days.at(-1)!.events.push(event);
	}
	return days;
});

function getTitle(path: string) {
	const song = songs.cache.get(path);
	return song ? formatTitle(song) : getPathTail(path);
}

function getArtists(path: string) {
	const song = songs.cache.get(path);
	return (song?.artists?.length ? song.artists : song?.album_artists) || [];
}

function getAlbum(path: string) {
	const song = songs.cache.get(path);
	const url = song && makeAlbumURLFromSong(song);
	return song?.album && url ? { name: song.album, url } : undefined;
}

function getArtwork(path: string) {
	const artwork = songs.cache.get(path)?.artwork;
	return artwork ? makeThumbnailURL(artwork, "tiny") : undefined;
}
</script>
