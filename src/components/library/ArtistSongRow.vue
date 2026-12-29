<template>
    <div data-pw="artist-song" class="h-full px-3 rounded-sm flex items-center gap-4 whitespace-nowrap text-xs"
        :class="rowClass">
        <template v-if="song">
            <button type="button" :class="artistSongColumns.add" data-pw="queue-song" title="Add to playlist"
                aria-label="Add to playlist" @click.stop="queue" @dblclick.stop class="h-6 flex items-center justify-center rounded-md
                    hover:bg-ls-200 hover:text-accent-600 dark:hover:bg-ds-0/20 dark:hover:text-accent-500
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600">
                <span class="material-icons-round !text-lg !leading-none"
                    v-text="justAdded ? 'check' : 'playlist_add'" />
            </button>
            <div :class="artistSongColumns.track" v-text="formatTrackNumber(song)" />
            <div :class="artistSongColumns.title" :title="formatTitle(song)">
                {{ formatTitle(song) }}
                <span v-if="otherArtists" :class="selected ? '' : 'text-ls-400 dark:text-ds-600'">
                    ({{ otherArtists }})
                </span>
            </div>
            <div :class="artistSongColumns.duration"
                v-text="song.duration ? formatDuration(song.duration) : '??:??'" />
            <div :class="artistSongColumns.album" :title="song.album">
                <span v-if="song.album" v-text="song.album" @click="onAlbumClicked"
                    :class="{ 'cursor-pointer hover:underline': albumURL }" />
            </div>
            <div :class="artistSongColumns.year" v-text="song.year" />
            <div :class="artistSongColumns.label" :title="labels" v-text="labels" />
            <div :class="artistSongColumns.type" v-text="getFileExtension(song.path).toUpperCase()" />
        </template>
        <div v-else class="grow bg-black/5 dark:bg-white/5 h-3 rounded-full" />
    </div>
</template>

<script lang="ts">
// Shared between the table header and its rows
export const artistSongColumns = {
    add: "basis-6 shrink-0",
    track: "basis-14 shrink-0 text-right",
    title: "basis-0 grow-[4] min-w-0 truncate",
    duration: "basis-14 shrink-0 text-right",
    album: "basis-0 grow-[3] min-w-0 truncate",
    year: "basis-12 shrink-0",
    label: "basis-0 grow-[2] min-w-0 truncate",
    type: "basis-12 shrink-0",
};
</script>

<script setup lang="ts">
import { computed, watch } from 'vue';
import { refAutoReset } from '@vueuse/core';
import { useRouter } from 'vue-router';

import { formatArtists, formatDuration, formatTitle, formatTrackNumber, getFileExtension } from '@/format';
import { makeAlbumURLFromSong } from '@/router';
import { usePlaybackStore } from '@/stores/playback';
import { useSongsStore } from '@/stores/songs';

const router = useRouter();
const playback = usePlaybackStore();
const songs = useSongsStore();

const props = defineProps<{
    path: string,
    artist: string,
    index: number,
    selected: boolean,
    focused: boolean,
}>();

const song = computed(() => songs.cache.get(props.path));
const albumURL = computed(() => song.value ? makeAlbumURLFromSong(song.value) : undefined);
const labels = computed(() => song.value?.labels?.join(", "));

// Only worth showing when the song isn't solely performed by the artist being viewed
const otherArtists = computed(() => {
    const artists = song.value?.artists || [];
    return artists.some(a => a != props.artist) ? formatArtists(artists) : "";
});

const rowClass = computed(() => [
    props.selected
        ? "bg-accent-100 dark:bg-accent-900 text-accent-700 dark:text-accent-200"
        : "text-ls-700 dark:text-ds-400 hover:bg-ls-100 dark:hover:bg-ds-700/30",
    !props.selected && props.index % 2 == 0 ? "bg-ls-0 dark:bg-ds-900/30" : "",
    props.focused ? "outline-1 outline-dotted outline-accent-500 -outline-offset-1" : "",
]);

// Briefly confirms the click, as the playlist may be collapsed
const justAdded = refAutoReset(false, 1000);
watch(() => props.path, () => justAdded.value = false);

function queue() {
    playback.queueTracks([props.path]);
    justAdded.value = true;
}

function onAlbumClicked(event: MouseEvent) {
    // Leave modified clicks to multi-selection
    if (event.ctrlKey || event.shiftKey || !albumURL.value) {
        return;
    }
    router.push(albumURL.value);
}
</script>
