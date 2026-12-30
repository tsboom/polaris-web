<template>
    <div class="flex flex-col gap-4">
        <!-- A comment sits at the right end of the waveform. Long titles may use the space to the left of it. -->
        <div class="flex justify-center items-center text-md lg:text-sm text-ls-900 dark:text-ds-200 gap-1"
            :class="comment ? 'pl-2 pr-14' : 'px-2'">
            <div v-if="comment" class="grow shrink-[9999] basis-12" />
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
            <template v-if="song">
                <span v-text="fileExtension" title="File type" data-pw="player-file-extension"
                    class="shrink-0 text-ls-500 dark:text-ds-400" />
                <span v-if="tags.bpm" v-text="`· ${tags.bpm} BPM`" data-pw="player-bpm" class="ml-1 shrink-0 text-ls-500 dark:text-ds-400" />
                <div v-if="comment" class="flex-1 flex justify-end">
                    <!-- Icons have a small margin of their own -->
                    <CommentNote :comment="comment" class="ml-2 shrink-0" :class="{ '-mr-0.5': !preferences.isTerminal }" />
                </div>
            </template>
            <span v-else class="rounded-full w-40 mt-1 h-3 mb-1 bg-ls-200 dark:bg-ds-700" />
        </div>
        <div class="flex grow items-center gap-4 text-xs text-ls-700 dark:text-ds-400">
            <div class="w-10 text-right">
                {{ currentTrack ? formatDuration(props.secondsPlayed) : "-:--" }}
            </div>
            <Waveform :path="currentTrack?.path" :duration="duration" :progress="progress" @seek="s => emit('seek', s)"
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

import Waveform from '@/components/playback/Waveform.vue';
import CommentNote from '@/components/library/CommentNote.vue';
import { formatArtists, formatDuration, formatTitle, getFileExtension, isFakeArtist } from "@/format";
import { usePlaybackStore } from '@/stores/playback';
import { usePreferencesStore } from '@/stores/preferences';
import { makeArtistURL, makeSongURL } from '@/router';
import { useSongTags } from '@/song-tags';

const router = useRouter();
const playback = usePlaybackStore();
const preferences = usePreferencesStore();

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
    "seek": [progress: number],
}>();

// The artist is also next to the album cover
const isSmallScreen = useMediaQuery("(width < 80rem)");
const isNarrow = computed(() => props.miniPlayer || isSmallScreen.value);

const currentTrack = computed(() => playback.currentTrack);
const song = computed(() => playback.currentSong);
const fileExtension = computed(() => song.value && getFileExtension(song.value.path).replace(/^(?=.)/, "."));
const tags = useSongTags(() => song.value?.path || "");
const comment = computed(() => tags.value.comment);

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
