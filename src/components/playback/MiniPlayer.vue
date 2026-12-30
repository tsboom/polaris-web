<template>
    <div data-pw="mini-player" class="relative h-16 flex items-center gap-1 px-2 whitespace-nowrap">
        <div class="absolute inset-x-0 top-0 h-0.5 bg-ls-200 dark:bg-ds-700">
            <div class="h-full bg-accent-600 dark:bg-accent-700" :style="{ width: `${100 * progress}%` }" />
        </div>

        <button type="button" @click="router.push('/now-playing')" aria-label="Show player" data-pw="open-player"
            class="grow min-w-0 h-full flex items-center gap-3 text-left">
            <div class="size-11 shrink-0">
                <AlbumArt :url="artworkURL" />
            </div>
            <div v-if="song" class="min-w-0 flex flex-col text-sm">
                <span class="truncate font-medium text-ls-900 dark:text-ds-200" v-text="formatTitle(song)" />
                <span class="truncate text-xs text-ls-500 dark:text-ds-400" v-text="artists" />
            </div>
            <span v-else class="text-sm text-ls-500 dark:text-ds-400">Nothing playing</span>
        </button>

        <span v-if="error" class="material-icons-round text-red-500 dark:text-red-700" aria-label="Playback error"
            @click="router.push('/now-playing')">error_outline</span>

        <button type="button" @click="paused ? emit('play') : emit('pause')" :disabled="!playback.currentTrack || !!error"
            :aria-label="paused ? 'Play' : 'Pause'" data-pw="mini-play" :class="buttonClass">
            <span class="material-icons-round !text-4xl" v-text="paused ? 'play_arrow' : 'pause'" />
        </button>
        <button type="button" @click="emit('next')" :disabled="!playback.hasNext()" aria-label="Next song"
            data-pw="mini-next" :class="buttonClass">
            <span class="material-icons-round !text-3xl">skip_next</span>
        </button>
        <button type="button" @click="router.push('/queue')" aria-label="Show playlist" data-pw="open-queue"
            :class="buttonClass">
            <span class="material-icons-round">queue_music</span>
        </button>
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";

import { makeThumbnailURL } from "@/api/endpoints";
import AlbumArt from "@/components/AlbumArt.vue";
import { formatArtists, formatTitle } from "@/format";
import { usePlaybackStore } from "@/stores/playback";

const router = useRouter();
const playback = usePlaybackStore();

defineProps<{
    paused: boolean,
    progress: number,
    error: string | null,
}>();

const emit = defineEmits<{
    "next": [],
    "pause": [],
    "play": [],
}>();

const song = computed(() => playback.currentSong);
const artists = computed(() => formatArtists(song.value?.artists || song.value?.album_artists || ["Unknown Artist"]));
const artworkURL = computed(() => song.value?.artwork ? makeThumbnailURL(song.value.artwork, "small") : undefined);

const buttonClass = `size-11 shrink-0 flex items-center justify-center rounded-full
    text-ls-900 dark:text-ds-0 disabled:text-ls-400 dark:disabled:text-ds-700`;
</script>
