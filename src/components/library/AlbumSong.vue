<template>
    <div class="relative group flex gap-4">
        <div class="
        absolute -left-1 right-0 bottom-3.5 -top-1 rounded-sm
        group-hover:bg-ls-100 group-hover:dark:bg-ds-900
        outline-dotted outline-accent-500 dark:outline-accent-700
        " :class="[
            focused ? 'outline-1' : 'outline-0',
        ]" />
        <div class="z-10 w-6 shrink-0 text-right" v-text="`${song.track_number}.`" :class="[
            selected ? 'text-accent-500 dark:text-accent-700' : 'text-ls-500 dark:text-ds-400',
            song.track_number ? '' : 'opacity-0',
        ]" />
        <div class="z-10 grow min-w-0 mb-2 pb-2 flex gap-3 border-ls-200 dark:border-ds-700" :class="isLast ? 'border-0' : 'border-b'">
            <div class="grow min-w-0 [overflow-wrap:anywhere]">
                <span v-text="formatTitle(song)"
                    :class="selected ? 'text-accent-700 dark:text-accent-600' : 'text-ls-700 dark:text-ds-300'" />
                <span v-if="artists?.length"
                    :class="selected ? 'text-accent-400 dark:text-accent-800' : 'text-ls-400 dark:text-ds-500'">
                    <span v-text="` (`" />
                    <span v-for="(artist, index) of artists">
                        <span v-text="artist" @click="onArtistClicked($event, artist)"
                            class="cursor-pointer hover:underline" />
                        <span v-if="index < artists.length - 1" v-text="`, `" />
                    </span>
                    <span v-text="`)`" />
                </span>
            </div>
            <div class="basis-6 shrink-0">
                <CommentNote v-if="comment" :comment="comment" />
            </div>
            <div class="basis-12 shrink-0 text-right text-sm leading-6" data-pw="album-song-duration"
                :class="selected ? 'text-accent-500 dark:text-accent-700' : 'text-ls-500 dark:text-ds-400'"
                v-text="song.duration ? formatDuration(song.duration) : '??:??'" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';

import { Song } from '@/api/dto';
import CommentNote from '@/components/library/CommentNote.vue';
import { formatDuration, formatTitle, isFakeArtist } from '@/format';
import { makeArtistURL } from '@/router';
import { useSongComment } from '@/song-comments';

const router = useRouter();

const { song } = defineProps<{
    song: Song,
    selected: boolean,
    focused: boolean,
    isLast: boolean,
}>();

defineExpose({ song });

const comment = useSongComment(() => song.path);

const artists = computed(() => {
    if (!song.album_artists?.length || !song.artists?.length) {
        return [];
    }
    return song.artists.filter(a => !song.album_artists?.includes(a));
});

function onArtistClicked(event: MouseEvent, name: string) {
    if (event.ctrlKey || event.shiftKey) {
        return;
    }
    if (!isFakeArtist(name)) {
        router.push(makeArtistURL(name));
    }
}

</script>
