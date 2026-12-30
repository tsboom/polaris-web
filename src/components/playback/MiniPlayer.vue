<template>
    <div data-pw="mini-player" class="relative h-16 flex items-center gap-1 px-2 whitespace-nowrap">
        <div class="absolute inset-x-0 top-0 h-0.5 bg-ls-200 dark:bg-ds-700">
            <div class="h-full bg-accent-600 dark:bg-accent-700" :class="{ 'animate-pulse': buffering }" :style="{ width: `${100 * progress}%` }" />
        </div>

        <button type="button" @click="router.push('/now-playing')" aria-label="Show player" data-pw="open-player"
            class="grow min-w-0 h-full flex items-center gap-3 text-left">
            <div class="size-11 shrink-0">
                <AlbumArt :url="artworkURL" />
            </div>
            <div v-if="song" class="min-w-0 flex flex-col text-sm">
                <span class="flex items-center gap-1">
                    <span class="truncate font-medium text-ls-900 dark:text-ds-200" v-text="formatTitle(song)" />
                    <span class="shrink-0 text-xs text-ls-500 dark:text-ds-400" v-text="fileExtension" data-pw="player-file-extension" />
                    <CommentNote v-if="comment" :comment="comment" class="mx-1 shrink-0 !h-5" />
                </span>
                <span class="flex gap-1 text-xs text-ls-500 dark:text-ds-400">
                    <span v-if="buffering" class="shrink-0" data-pw="mini-loading">Loading...</span>
                    <span v-else class="truncate" v-text="artists" />
                    <span v-if="tags.bpm" v-text="`· ${tags.bpm} BPM`" data-pw="player-bpm" class="shrink-0" />
                </span>
            </div>
            <span v-else class="text-sm text-ls-500 dark:text-ds-400">Nothing playing</span>
        </button>

        <Icon name="error_outline" v-if="error" class="text-red-500 dark:text-red-700" aria-label="Playback error"
            @click="router.push('/now-playing')" />

        <button type="button" @click="paused ? emit('play') : emit('pause')" :disabled="!playback.currentTrack || !!error"
            :aria-label="paused ? 'Play' : 'Pause'" data-pw="mini-play" :class="buttonClass">
            <Icon :name="paused ? 'play_arrow' : 'pause'" real class="!text-4xl" />
        </button>
        <button type="button" @click="emit('next')" :disabled="!playback.hasNext()" aria-label="Next song"
            data-pw="mini-next" :class="buttonClass">
            <Icon name="skip_next" class="!text-3xl" />
        </button>
        <button type="button" @click="router.push('/queue')" aria-label="Show playlist" data-pw="open-queue"
            :class="buttonClass">
            <Icon name="queue_music" />
        </button>
    </div>
</template>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
import { computed } from "vue";
import { useRouter } from "vue-router";

import { makeThumbnailURL } from "@/api/endpoints";
import AlbumArt from "@/components/AlbumArt.vue";
import CommentNote from "@/components/library/CommentNote.vue";
import { formatArtists, formatTitle, getFileExtension } from "@/format";
import { useSongTags } from "@/song-tags";
import { usePlaybackStore } from "@/stores/playback";

const router = useRouter();
const playback = usePlaybackStore();

defineProps<{
    paused: boolean,
    buffering: boolean,
    progress: number,
    error: string | null,
}>();

const emit = defineEmits<{
    "next": [],
    "pause": [],
    "play": [],
}>();

const song = computed(() => playback.currentSong);
const fileExtension = computed(() => song.value && getFileExtension(song.value.path).replace(/^(?=.)/, "."));
const tags = useSongTags(() => song.value?.path || "");
const comment = computed(() => tags.value.comment);
const artists = computed(() => formatArtists(song.value?.artists || song.value?.album_artists || ["Unknown Artist"]));
const artworkURL = computed(() => song.value?.artwork ? makeThumbnailURL(song.value.artwork, "small") : undefined);

const buttonClass = `size-11 shrink-0 flex items-center justify-center rounded-full
    text-ls-900 dark:text-ds-0 disabled:text-ls-400 dark:disabled:text-ds-700`;
</script>
