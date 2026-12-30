<template>
    <div ref="viewport" class="overflow-y-auto" tabindex="-1">
        <div class="relative" :style="{ height: `${contentHeight}px` }">
            <ArtistGridCell v-for="(artist, index) of virtualArtists" :key="artist.name" :artist="artist"
                :image-urls="imageURLs.get(artist.name)" class="absolute" :style="{
                    width: `${itemWidth}px`,
                    height: `${itemHeight}px`,
                    left: `${(index % numColumns) * (itemWidth + gapSize)}px`,
                    top: `${Math.floor((index + firstVirtual) / numColumns) * (itemHeight + gapSize)}px`,
                }" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, shallowReactive, useTemplateRef } from 'vue';
import { useElementSize, useScroll, watchDebounced } from '@vueuse/core';

import { ArtistHeader } from '@/api/dto';
import { getArtist } from '@/api/endpoints';
import { getArtistImages } from '@/artist-photos';
import ArtistGridCell from '@/components/library/ArtistGridCell.vue';
import { useGridColumns, useGridGap } from '@/grid';

const props = defineProps<{ artists: ArtistHeader[] }>();

const captionHeight = 48;

const gapSize = useGridGap();
const numColumns = useGridColumns();
const viewport = useTemplateRef("viewport");
const { width: viewportWidth, height: viewportHeight } = useElementSize(viewport);
const { y: scrollY } = useScroll(viewport);

const itemWidth = computed(() => Math.max(0, (viewportWidth.value - (numColumns.value - 1) * gapSize.value) / numColumns.value));
const itemHeight = computed(() => itemWidth.value + captionHeight);
const rowHeight = computed(() => itemHeight.value + gapSize.value);
const contentHeight = computed(() => Math.ceil(props.artists.length / numColumns.value) * rowHeight.value);

const firstVirtual = computed(() => Math.floor(scrollY.value / rowHeight.value) * numColumns.value);
const numVirtualItems = computed(() => Math.ceil(1 + viewportHeight.value / rowHeight.value) * numColumns.value);
const virtualArtists = computed(() => {
    // Nothing is worth loading until the layout is known
    if (!viewportWidth.value) {
        return [];
    }
    return props.artists.slice(firstVirtual.value, firstVirtual.value + numVirtualItems.value);
});

function scrollToIndex(index: number) {
    scrollY.value = Math.floor(index / numColumns.value) * rowHeight.value;
}

defineExpose({ scrollToIndex });

// Images to try for each artist, in order of preference. Only populated for artists the user stops scrolling at.
const imageURLs = shallowReactive(new Map<string, string[]>());
const requested = new Set<string>();
watchDebounced(virtualArtists, () => {
    for (const { name } of virtualArtists.value) {
        if (!requested.has(name)) {
            requested.add(name);
            loadImages(name);
        }
    }
}, { debounce: 150, immediate: true });

function loadImages(name: string) {
    const albums = getArtist(name).then(a => a.albums).catch(() => []);
    getArtistImages(name, albums, urls => imageURLs.set(name, urls));
}
</script>
