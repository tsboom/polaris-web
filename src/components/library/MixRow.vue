<template>
    <div data-pw="mix" class="grow min-w-0 h-full px-3 rounded-sm flex items-center gap-3 text-xs" :class="rowClass">
        <div v-if="!song" class="grow bg-black/5 dark:bg-white/5 h-3 rounded-full" />
        <template v-else-if="narrow">
            <div class="size-10 shrink-0">
                <AlbumArt :url="song.artwork ? makeThumbnailURL(song.artwork, 'tiny') : undefined" />
            </div>
            <div class="grow min-w-0 leading-tight">
                <div v-text="formatTitle(song)" class="truncate text-sm" />
                <div class="truncate" :class="mutedClass">
                    {{ getMixArtist(song) }}
                    <span v-if="genres.length" data-pw="mix-genres" :title="genresTitle">· {{ genresText }}</span>
                </div>
            </div>
            <div class="shrink-0 text-right" :class="mutedClass" v-text="formatDuration(song.duration || 0)" />
        </template>
        <template v-else>
            <button type="button" :class="mixColumns.add" data-pw="queue-song" title="Add to playlist"
                aria-label="Add to playlist" @click.stop="queue" @dblclick.stop class="h-6 flex items-center justify-center rounded-md
                    hover:bg-ls-200 hover:text-accent-600 dark:hover:bg-ds-0/20 dark:hover:text-accent-500
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600">
                <Icon :name="justAdded ? 'check' : 'playlist_add'" real class="!text-lg !leading-none" />
            </button>
            <div :class="[mixColumns.artist, wrapClass]" v-text="getMixArtist(song)" :title="getMixArtist(song)" />
            <div :class="[mixColumns.title, wrapClass]" v-text="formatTitle(song)" :title="formatTitle(song)" />
            <div :class="[mixColumns.genre, isGuess ? 'italic' : '']" :title="genresTitle" data-pw="mix-genres">
                <GenreTags :genres="genres" :is-guess="isGuess" />
            </div>
            <div :class="mixColumns.year" v-text="song.year" />
            <div :class="mixColumns.duration" v-text="formatDuration(song.duration || 0)" />
            <div :class="mixColumns.type" v-text="getFileType(path)" />
        </template>
    </div>
</template>

<script lang="ts">
import { Song } from "@/api/dto";
import { formatArtists } from "@/format";

// Shared between the table header and its rows
export const mixColumns = {
    add: "basis-6 shrink-0",
    artist: "basis-0 grow-[3] min-w-0",
    title: "basis-0 grow-[4] min-w-0",
    genre: "basis-0 grow-[3] min-w-0",
    year: "basis-10 shrink-0",
    duration: "basis-14 shrink-0 text-right",
    type: "basis-10 shrink-0",
};

export function getMixArtist(song: Song) {
    const artists = song.artists?.length ? song.artists : song.album_artists;
    return artists?.length ? formatArtists(artists) : "Unknown Artist";
}
</script>

<script setup lang="ts">
import { computed, watch } from "vue";
import { refAutoReset } from "@vueuse/core";

import { makeThumbnailURL } from "@/api/endpoints";
import AlbumArt from "@/components/AlbumArt.vue";
import Icon from "@/components/basic/Icon.vue";
import GenreTags from "@/components/library/GenreTags.vue";
import { getFileType } from "@/file-types";
import { formatDuration, formatTitle } from "@/format";
import { usePlaybackStore } from "@/stores/playback";
import { useSongsStore } from "@/stores/songs";

const playback = usePlaybackStore();
const songs = useSongsStore();

const props = defineProps<{
    path: string,
    index: number,
    selected: boolean,
    focused: boolean,
    narrow: boolean,
    genres: string[],
    // The genres come from other songs by the same artist
    isGuess: boolean,
}>();

const song = computed(() => songs.cache.get(props.path));

const genresText = computed(() => props.genres.join(", ") + (props.isGuess ? "?" : ""));
const genresTitle = computed(() => props.isGuess ? "Guessed from other songs by this artist" : props.genres.join(", "));

const wrapClass = "line-clamp-2 leading-[0.875rem] [overflow-wrap:anywhere]";
const mutedClass = computed(() => props.selected ? "" : "text-ls-500 dark:text-ds-500");

const rowClass = computed(() => [
    props.selected
        ? "bg-accent-100 dark:bg-accent-900 text-accent-700 dark:text-accent-200"
        : "text-ls-700 dark:text-ds-400 hover:bg-accent-500/20",
    !props.selected && props.index % 2 == 1 ? "bg-accent-500/10" : "",
    props.focused ? "outline-1 outline-dotted outline-accent-500 -outline-offset-1" : "",
]);

// Briefly confirms the click, as the playlist may be collapsed
const justAdded = refAutoReset(false, 1000);
watch(() => props.path, () => justAdded.value = false);

function queue() {
    playback.queueTracks([props.path]);
    justAdded.value = true;
}
</script>
