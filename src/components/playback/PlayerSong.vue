<template>
    <div class="flex flex-col gap-4">
        <div class="flex justify-center items-center text-md lg:text-sm text-ls-900 dark:text-ds-200 gap-1 px-2">
            <div v-if="artists && !isNarrow" class="overflow-hidden text-ellipsis"
                :title="artists.map(a => a.name).join(', ')">
                <span v-for="artist, index in artists">
                    <span v-link="!!artist.url" @click="onArtistClicked(artist)"
                        :class="artist.url ? 'cursor-pointer hover:underline hover:text-accent-600' : 'pointer-events-none'">
                        {{ artist.name }}
                    </span>
                    <span v-if="index < artists.length - 1">{{ ", " }}</span>
                </span>
            </div>
            <div v-if="artists && !isNarrow" class="text-ls-400 dark:text-ds-200">-</div>
            <button type="button" v-if="song" @click="router.push(makeSongURL(song.path))" :title="formatTitle(song)"
                class="cursor-pointer hover:underline hover:text-accent-600 overflow-hidden text-ellipsis">
                <span>{{ formatTitle(song) }}</span>
                <span class="text-ls-400 dark:text-ds-500"
                    v-if="isNarrow && song.artists && song.album_artists && !equals(song.artists, song.album_artists)">
                    ({{ formatArtists(song.artists) }})
                </span>
            </button>
            <CommentNote v-if="tags.comment" :comment="tags.comment" class="ml-2 shrink-0" />
            <span v-if="!song" class="rounded-full w-40 mt-1 h-3 mb-1 bg-ls-200 dark:bg-ds-700" />
        </div>
        <div class="flex grow items-center gap-4 text-xs text-ls-700 dark:text-ds-400">
            <div class="w-10 text-right">
                {{ currentTrack ? formatDuration(props.secondsPlayed) : "-:--" }}
            </div>
            <Waveform :path="currentTrack?.path" :duration="duration" :progress="progress" @seek="s => emit('seek', s)" @select="s => emit('select', s)"
                class="grow h-8" />
            <div class="w-10">
                {{ song && song.duration ? formatDuration(song.duration) : "-:--" }}
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { vLink } from "@/link";
import equals from "array-equal"
import { computed } from 'vue';
import { useMediaQuery } from '@vueuse/core';
import { useRouter } from 'vue-router';

import CommentNote from '@/components/library/CommentNote.vue';
import Waveform from '@/components/playback/Waveform.vue';
import { formatArtists, formatDuration, formatTitle, isFakeArtist } from "@/format";
import { usePlaybackStore } from '@/stores/playback';
import { makeArtistURL, makeSongURL } from '@/router';
import { useSongTags } from '@/song-tags';

const router = useRouter();
const playback = usePlaybackStore();

interface Artist {
    name: string,
    url?: string,
}

const props = defineProps<{
    miniPlayer: boolean,
    secondsPlayed: number,
    duration: number,
    progress: number,
}>();

const emit = defineEmits<{
    "seek": [seconds: number],
    "select": [seconds: number],
}>();

// The artist is also next to the album cover
const isSmallScreen = useMediaQuery("(width < 80rem)");
const isNarrow = computed(() => props.miniPlayer || isSmallScreen.value);

const currentTrack = computed(() => playback.currentTrack);
const song = computed(() => playback.currentSong);
const tags = useSongTags(() => song.value?.path || "");

const artists = computed(() => {
    if (!song.value) {
        return undefined;
    }

    let names: string[] = [];
    if (song.value.artists?.length) {
        names = song.value.artists;
    } else if (song.value.album_artists?.length) {
        names = song.value.album_artists;
    }

    if (!names.length) {
        return [{ name: "Unknown Artist", url: undefined }];
    }

    return names.map(n => {
        return {
            name: n,
            url: isFakeArtist(n) ? undefined : makeArtistURL(n),
        };
    });
});

function onArtistClicked(artist: Artist) {
    if (artist.url) {
        router.push(artist.url).catch(err => { });
    }
}
</script>
