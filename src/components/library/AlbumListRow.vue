<template>
    <ContextMenu :items="contextMenuItems" data-pw="album-row">
        <div class="h-full flex items-center gap-4">
            <div v-link :aria-label="album.name" @click="openAlbum" class="size-14 shrink-0 cursor-pointer hover:opacity-90">
                <Draggable :make-payload="() => new DndPayloadAlbumKey(album.name, album.main_artists)">
                    <AlbumArt :url="album.artwork ? makeThumbnailURL(album.artwork, 'small') : undefined"
                        :preview="album.artwork ? makeThumbnailURL(album.artwork, 'tiny') : undefined" />
                    <template #drag-preview>
                        <AlbumDragPreview :album="album" />
                    </template>
                </Draggable>
            </div>

            <div class="basis-0 grow-[3] min-w-0 flex flex-col">
                <div class="line-clamp-2 whitespace-normal [overflow-wrap:anywhere] leading-[1.125rem]">
                    <span @click="openAlbum" v-text="album.name" :title="album.name" class="cursor-pointer text-sm leading-[1.125rem] font-semibold
                        text-ls-700 dark:text-ds-300
                        hover:text-accent-600 hover:underline" />
                </div>
                <div :title="album.main_artists.join(', ') + (!wide && labels ? ` · ${labels}` : '')"
                    class="mt-1 line-clamp-2 whitespace-normal [overflow-wrap:anywhere] text-xs leading-[0.875rem] text-ls-500 dark:text-ds-500">
                    <span v-for="(artist, index) of album.main_artists">
                        <span v-text="artist" v-link="!isFakeArtist(artist)" @click="onArtistClicked(artist)"
                            :class="{ 'cursor-pointer hover:underline hover:text-accent-600': !isFakeArtist(artist) }" />
                        <span v-if="index < album.main_artists.length - 1" v-text="`, `" />
                    </span>
                    <span v-if="!wide && labels" v-text="` · ${labels}`" data-pw="album-label" />
                </div>
            </div>

            <div v-if="wide" class="basis-0 grow-[2] min-w-0 flex flex-col text-xs text-ls-500 dark:text-ds-500">
                <div class="line-clamp-2 whitespace-normal [overflow-wrap:anywhere] leading-[0.875rem]" :title="genres" v-text="genres" />
                <div class="mt-1 line-clamp-2 whitespace-normal [overflow-wrap:anywhere] leading-[0.875rem]" :title="labels" v-text="labels" data-pw="album-label" />
            </div>

            <div class="shrink-0 min-w-28 hidden sm:flex flex-col text-right text-xs text-ls-500 dark:text-ds-500">
                <div class="text-sm text-ls-700 dark:text-ds-300" v-text="album.year || '????'" />
                <div class="mt-1 h-4" v-text="summary" />
            </div>

            <ButtonGroup class="shrink-0">
                <Button icon="play_arrow" severity="secondary" size="sm" title="Play" @click="play(true)" />
                <Button icon="playlist_add" severity="secondary" size="sm" title="Add to playlist"
                    data-pw="queue-album" @click="play(false)" />
            </ButtonGroup>
        </div>
    </ContextMenu>
</template>

<script setup lang="ts">
import { vLink } from "@/link";
import { computed } from 'vue';
import { useRouter } from 'vue-router';

import { AlbumHeader, Song } from '@/api/dto';
import { getAlbum, makeThumbnailURL } from '@/api/endpoints';
import AlbumArt from '@/components/AlbumArt.vue';
import Button from '@/components/basic/Button.vue';
import ButtonGroup from '@/components/basic/ButtonGroup.vue';
import ContextMenu from '@/components/basic/ContextMenu.vue';
import Draggable from '@/components/basic/Draggable.vue';
import AlbumDragPreview from '@/components/library/AlbumDragPreview.vue';
import { DndPayloadAlbumKey } from '@/dnd';
import { formatLongDuration, isFakeArtist, pluralize } from '@/format';
import { getLabels, useLabelRequests } from '@/labels';
import { makeAlbumURL, makeArtistURL } from '@/router';
import { usePlaybackStore } from '@/stores/playback';

const router = useRouter();
const playback = usePlaybackStore();

const props = defineProps<{
    album: AlbumHeader,
    songs?: Song[],
    wide: boolean,
}>();

const genres = computed(() => listUnique(s => s.genres));
useLabelRequests(() => props.songs || []);
const labels = computed(() => getLabels(props.songs || []));

const summary = computed(() => {
    if (!props.songs) {
        return "";
    }
    const count = props.songs.length;
    const minutes = Math.round(props.songs.reduce((total, s) => total + (s.duration || 0), 0) / 60);
    const duration = minutes ? ` · ${formatLongDuration(minutes * 60).replace(/ 0s$/, "")}` : "";
    return `${count} ${pluralize("song", count)}${duration}`;
});

const contextMenuItems = [
    { label: "Play", action: () => { play(true) } },
    { label: "Queue", action: () => { play(false) } },
];

function listUnique(getValues: (song: Song) => string[] | undefined) {
    return [...new Set((props.songs || []).flatMap(s => getValues(s) || []))].join(", ");
}

function openAlbum() {
    router.push(makeAlbumURL(props.album.main_artists, props.album.name));
}

function onArtistClicked(name: string) {
    if (!isFakeArtist(name)) {
        router.push(makeArtistURL(name));
    }
}

async function play(replace: boolean) {
    const songs = props.songs || (await getAlbum({ name: props.album.name, artists: props.album.main_artists })).songs;
    if (replace) {
        playback.clear();
        playback.stop();
    }
    playback.queueTracks(songs.map(s => s.path));
}
</script>
