<template>
    <div data-pw="song" class="relative grow h-full min-w-0 rounded-sm flex items-center whitespace-nowrap text-xs"
        :class="rowClass">
        <div v-if="!compact" class="basis-10 h-10 mr-3 shrink-0 flex items-center">
            <AlbumArt :url="artworkURL" />
        </div>
        <div v-if="isTinyScreen" class="grow basis-0 min-w-0">
            <div v-if="song && isMobile" class="text-sm leading-tight">
                <div class="flex items-center">
                    <div v-text="formatTitle(song)" class="truncate" />
                    <CommentNote v-if="comment" :comment="comment" class="mx-2 shrink-0 !h-4" />
                </div>
                <div v-text="formatArtists(song.artists || song.album_artists || ['Unknown Artist'])" class="truncate text-xs"
                    :class="selected ? '' : 'text-ls-500 dark:text-ds-500'" />
            </div>
            <div v-else-if="song" class="flex items-center">
                <div v-if="simple" v-text="`${artistNames} - ${formatTitle(song)}`"
                    :title="`${artistNames} - ${formatTitle(song)}`" :class="wrapClass" />
                <div v-else :title="formatTrackShort(song) + (labels ? ` · ${labels}` : '')" :class="wrapClass">
                    {{ formatTrackShort(song) }}
                    <span v-if="labels" v-text="`· ${labels}`" data-pw="song-label"
                        :class="selected ? '' : 'text-ls-400 dark:text-ds-600'" />
                </div>
                <CommentNote v-if="comment" :comment="comment" class="mx-2 shrink-0" />
            </div>
            <div v-else class="bg-black/5 dark:bg-white/5 h-3 rounded-full" />
        </div>
        <div v-if="!isTinyScreen" class="grow basis-0 min-w-0 pr-4">
            <div v-if="song" v-text="simple ? artistNames : formatTrackContext(song)" data-pw="song-context"
                :title="simple ? artistNames : formatTrackContext(song)" :class="wrapClass" />
            <div v-else class="-mr-8 bg-black/5 dark:bg-white/5 h-3 rounded-full" />
        </div>
        <div v-if="!isTinyScreen && !simple" class="basis-8 shrink-0 text-right mr-1">
            <span v-if="song && song.track_number"> {{ formatTrackNumber(song) }}.</span>
        </div>
        <div v-if="!isTinyScreen" class="grow basis-0 min-w-0 pr-4">
            <div v-if="song" class="flex items-center">
                <div :class="wrapClass" :title="formatTitle(song) + (otherArtists ? ` (${otherArtists})` : '')">
                    {{ formatTitle(song) }}
                    <span v-if="otherArtists" :class="selected ? '' : 'text-ls-400 dark:text-ds-600'">
                        ({{ otherArtists }})
                    </span>
                </div>
                <CommentNote v-if="comment" :comment="comment" class="mx-2 shrink-0" />
            </div>
            <div v-else class="bg-black/5 dark:bg-white/5 h-3 rounded-full" />
        </div>
        <div v-if="!isTinyScreen && !simple" class="grow-[0.6] basis-0 min-w-0">
            <div v-if="labels" v-text="labels" :title="labels" data-pw="song-label"
                :class="[wrapClass, selected ? '' : 'text-ls-500 dark:text-ds-500']" />
        </div>
        <div class="min-w-8 ml-2 shrink-0 text-right" data-pw="song-file-type" title="File type"
            :class="selected ? '' : 'text-ls-500 dark:text-ds-500'">
            <span v-if="song" v-text="getFileType(path)" />
        </div>
        <div v-if="showBpm" class="min-w-8 ml-2 shrink-0 text-right" data-pw="song-bpm" title="BPM"
            :class="selected ? '' : 'text-ls-500 dark:text-ds-500'" v-text="formatBPM(tags)" />
        <div class="basis-12 lg:basis-16 shrink-0 pl-2 text-right">
            <span v-if="song">{{ formatTrackDuration(song) }}</span>
            <div v-else class="bg-black/5 dark:bg-white/5 h-3 rounded-full" />
        </div>
    </div>
</template>

<script setup lang="ts">
import equals from "array-equal"
import { computed } from 'vue';
import { useMediaQuery } from "@vueuse/core";

import { Song } from "@/api/dto";
import { makeThumbnailURL } from "@/api/endpoints";
import AlbumArt from '@/components/AlbumArt.vue';
import CommentNote from '@/components/library/CommentNote.vue';
import { formatArtists, formatDuration, formatTitle, formatTrackNumber } from '@/format';
import { getFileType } from '@/file-types';
import { getLabel, useLabelRequests } from '@/labels';
import { useMobileLayout } from '@/layout';
import { formatBPM, useSongTags } from '@/song-tags';
import { useSongsStore } from '@/stores/songs';

const songs = useSongsStore();

const props = defineProps<{
    path: string,
    index: number,
    compact: boolean,
    selected: boolean,
    focused: boolean,
    isCurrent?: boolean,
    showBpm?: boolean,
    showComment?: boolean,
    // Only the artwork, artists, title, file type and duration
    simple?: boolean,
}>();

const isMobile = useMobileLayout();
const isTinyScreen = useMediaQuery("(width < 80rem)");

const song = computed(() => songs.cache.get(props.path));

const tags = useSongTags(() => props.showBpm || props.showComment ? props.path : "");
const comment = computed(() => props.showComment ? tags.value.comment : "");

useLabelRequests(() => song.value && !props.simple ? [song.value] : []);
const labels = computed(() => song.value ? getLabel(song.value) : "");

const artistNames = computed(() => {
    const { artists, album_artists } = song.value || {};
    return formatArtists(artists?.length ? artists : album_artists?.length ? album_artists : ["Unknown Artist"]);
});

const otherArtists = computed(() => {
    if (props.simple) {
        return ""; // Already with the other artists
    }
    const { artists, album_artists } = song.value || {};
    return artists && album_artists && !equals(artists, album_artists) ? formatArtists(artists) : "";
});

// Fits as many lines as possible within a row
const wrapClass = computed(() => [
    "whitespace-normal leading-[0.875rem] [overflow-wrap:anywhere]",
    props.compact ? "line-clamp-2" : "line-clamp-3",
]);

const artworkURL = computed(() => song.value?.artwork ? makeThumbnailURL(song.value.artwork, "tiny") : undefined);

const rowClass = computed(() => {

    const isOdd = props.index % 2 == 1;

    let background;
    if (props.selected) {
        background = "bg-accent-100 dark:bg-accent-900";
    } else {
        // Tinted with the accent color, so that it suits every theme
        background = ["hover:bg-accent-500/20", isOdd ? "bg-accent-500/10" : ""];
    }

    let text;
    if (props.isCurrent && props.selected) {
        text = "text-accent-700 dark:text-accent-100";
    } else if (props.selected) {
        text = "text-accent-700 dark:text-accent-200";
    } else if (props.isCurrent) {
        text = "text-ls-700 dark:text-ds-0";
    } else {
        text = "text-ls-700 dark:text-ds-400";
    }

    return [
        text,
        background,
        props.isCurrent ? "font-semibold" : "",
        props.compact ? "px-3" : "pr-2",
        // Only touch screens have space for it within the row
        !props.compact ? (props.selected ? "-ml-2 pl-2 touch:ml-0" : "touch:pl-2") : "",
        props.focused ? "outline-1 outline-dotted outline-accent-500 -outline-offset-1" : "",
    ];

});

function formatTrackContext(song: Song) {
    let context = "";
    if (song.album_artists) {
        context += formatArtists(song.album_artists);
    } else if (song.artists) {
        context += formatArtists(song.artists);
    } else {
        context += "Unknown Artist";
    }
    context += " - ";
    context += song.album ? song.album : "Unknown Album";
    return context;
}

function formatTrackDuration(song: Song) {
    if (!song.duration || isNaN(song.duration)) {
        return "??:??";
    }
    return formatDuration(song.duration);
}

function formatTrackShort(song: Song) {
    let formatted = "";
    if (song.album_artists) {
        formatted += formatArtists(song.album_artists);
    } else if (song.artists) {
        formatted += formatArtists(song.artists);
    } else {
        formatted += "Unknown Artist";
    }
    formatted += ` - ${formatTitle(song)}`;
    return formatted;
}
</script>