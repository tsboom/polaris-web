<template>
    <div data-pw="artist-song" class="grow min-w-0 h-full px-3 rounded-sm flex items-center gap-3 whitespace-nowrap text-xs"
        :class="rowClass">
        <template v-if="song">
            <button type="button" :class="artistSongColumns.add" data-pw="queue-song" title="Add to playlist"
                aria-label="Add to playlist" @click.stop="queue" @dblclick.stop class="h-6 flex items-center justify-center rounded-md
                    hover:bg-ls-200 hover:text-accent-600 dark:hover:bg-ds-0/20 dark:hover:text-accent-500
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600">
                <Icon :name="justAdded ? 'check' : 'playlist_add'" real class="!text-lg !leading-none" />
            </button>
            <div :class="artistSongColumns.track" v-text="formatTrackNumber(song)" />
            <!-- The padding keeps the comment from being cut off, and fits within the row -->
            <div :class="[artistSongColumns.title, wrapClass]" class="py-1"
                :title="formatFullTitle(song, artist)">
                <span v-text="formatTitle(song)" :class="{ 'pr-8': comment }" />
                <CommentNote v-if="comment" :comment="comment" inline small class="!h-3.5" />
                <span v-if="otherArtists" :class="selected ? '' : 'text-ls-400 dark:text-ds-600'">
                    ({{ otherArtists }})
                </span>
            </div>
            <div :class="artistSongColumns.bpm" v-text="formatBPM(tags)" data-pw="song-bpm" />
            <div :class="artistSongColumns.duration"
                v-text="song.duration ? formatDuration(song.duration) : '??:??'" />
            <div :class="[artistSongColumns.album, wrapClass]" :title="song.album">
                <span v-if="song.album" v-text="song.album" @click="onAlbumClicked"
                    :class="{ 'cursor-pointer hover:underline touch:pointer-events-none': albumURL }" />
            </div>
            <div :class="artistSongColumns.year" v-text="song.year" />
            <div :class="[artistSongColumns.label, wrapClass]" :title="labels" v-text="labels" />
            <div :class="artistSongColumns.type" v-text="getFileExtension(song.path).toUpperCase()" />
        </template>
        <div v-else class="grow bg-black/5 dark:bg-white/5 h-3 rounded-full" />
    </div>
</template>

<script lang="ts">
import { Song } from '@/api/dto';

// Shared between the table header and its rows
export const artistSongColumns = {
    add: "basis-6 shrink-0",
    track: "basis-12 shrink-0 text-right",
    title: "basis-[--column-title] min-w-0",
    bpm: "basis-10 shrink-0 text-right",
    duration: "basis-14 shrink-0 text-right",
    album: "basis-[--column-album] min-w-0",
    year: "basis-12 shrink-0",
    label: "basis-[--column-label] min-w-0",
    type: "basis-11 shrink-0",
};

export function formatFullTitle(song: Song, artist: string) {
    const otherArtists = formatOtherArtists(song, artist);
    return formatTitle(song) + (otherArtists ? ` (${otherArtists})` : "");
}

// The same text, with digits in place of the comment. Any song may turn out to have one once its file is read.
export function formatWidestTitle(song: Song, artist: string) {
    const otherArtists = formatOtherArtists(song, artist);
    return `${formatTitle(song)}00000` + (otherArtists ? ` (${otherArtists})` : "");
}

// Only worth showing when the song isn't solely performed by the artist being viewed
function formatOtherArtists(song: Song, artist: string) {
    const artists = song.artists || [];
    return artists.some(a => a != artist) ? formatArtists(artists) : "";
}
</script>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
import { computed, watch } from 'vue';
import { refAutoReset } from '@vueuse/core';
import { useRouter } from 'vue-router';

import CommentNote from '@/components/library/CommentNote.vue';
import { formatArtists, formatDuration, formatTitle, formatTrackNumber, getFileExtension } from '@/format';
import { getLabel } from '@/labels';
import { makeAlbumURLFromSong } from '@/router';
import { formatBPM, useSongTags } from '@/song-tags';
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
const labels = computed(() => song.value ? getLabel(song.value) : "");

const tags = useSongTags(() => props.path);
const comment = computed(() => tags.value.comment);

const otherArtists = computed(() => song.value ? formatOtherArtists(song.value, props.artist) : "");

// Rows are tall enough for all lines
const wrapClass = "max-h-full overflow-hidden whitespace-normal leading-[0.875rem] [overflow-wrap:anywhere]";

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
