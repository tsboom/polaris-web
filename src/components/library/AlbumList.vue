<template>
    <div v-bind="containerProps" tabindex="-1">
        <div class="divide-y divide-ls-200 dark:divide-ds-700" v-bind="wrapperProps">
            <AlbumListRow v-for="item of virtualAlbums" :key="makeKey(item.data)" :album="item.data"
                :songs="songs.get(makeKey(item.data))" :wide="isWide" :style="{ height: `${itemHeight}px` }" />
        </div>
        <slot name="footer" />
    </div>
</template>

<script setup lang="ts">
import { computed, shallowReactive } from 'vue';
import { useElementSize, useVirtualList, watchDebounced } from '@vueuse/core';

import { AlbumHeader, Song } from '@/api/dto';
import { getAlbum } from '@/api/endpoints';
import AlbumListRow from '@/components/library/AlbumListRow.vue';

const props = defineProps<{ albums: AlbumHeader[] }>();

// Fits two lines each for the name and artists
const itemHeight = 81;
const allAlbums = computed(() => props.albums);
const { list: virtualAlbums, containerProps, wrapperProps, scrollTo } = useVirtualList(allAlbums, { itemHeight });
const { width } = useElementSize(containerProps.ref);
const isWide = computed(() => width.value >= 640);

const contentHeight = computed(() => props.albums.length * itemHeight);
defineExpose({ contentHeight, scrollToIndex: scrollTo });

function makeKey(album: AlbumHeader) {
    return JSON.stringify([album.name, album.main_artists]);
}

// Album listings don't include song details. Retrieve them for albums the user stops scrolling at.
const songs = shallowReactive(new Map<string, Song[]>());
const requested = new Set<string>();
watchDebounced(virtualAlbums, () => {
    for (const { data: album } of virtualAlbums.value) {
        const key = makeKey(album);
        if (requested.has(key)) {
            continue;
        }
        requested.add(key);
        getAlbum({ name: album.name, artists: album.main_artists })
            .then(a => songs.set(key, a.songs))
            .catch(() => requested.delete(key));
    }
}, { debounce: 150, immediate: true });
</script>
