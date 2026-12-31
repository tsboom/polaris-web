<template>

    <div class="flex flex-col whitespace-nowrap">
        <PageHeader title="Albums" :view-modes="viewModes" v-model:view-mode="viewMode">
            <template #post-title>
                <ListTotal :total="total" :shown="isComplete && albums.length ? filtered.length : undefined" />
            </template>
        </PageHeader>

        <div v-if="albums.length" class="grow min-h-0 flex flex-col">

            <div class="mb-4 lg:mb-8 flex items-center justify-between gap-4">
                <FilterBar v-if="isComplete" class="peer grow" v-model:text="filter" v-model:filters="tagFilters" />
                <Switch :class="{ 'peer-focus-within:hidden': isMobile }" class="ml-auto" v-model="preferences.albumDisplayMode"
                    :items="[{ icon: 'apps', value: 'grid' }, { icon: 'view_list', value: 'list' }]"
                    data-pw="album-display-mode" />
            </div>

            <div v-if="!filtered.length" class="grow flex mt-40 short:mt-4 justify-center text-center">
                <BlankStateFiller icon="filter_alt_off">
                    {{ tags.failed.value ? "Genres could not be loaded." : "No albums match this filter." }}
                </BlankStateFiller>
            </div>

            <LetterIndex :names="names" :scroll-to-row="row => grid?.scrollToIndex(row)" class="grow">
            <AlbumList v-if="preferences.albumDisplayMode == 'list'" ref="grid" class="grow min-h-0 -mr-4 pr-4"
                :albums="filtered">
                <template #footer>
                    <div v-if="isLoading" class="flex p-8 items-start justify-center">
                        <Spinner />
                    </div>
                </template>
            </AlbumList>

            <AlbumGrid v-else ref="grid" class="-m-4 p-4 overflow-y-auto" :albums="filtered" :show-artists="true">
                <template #footer>
                    <div v-if="isLoading" class="flex p-8 items-start justify-center">
                        <Spinner />
                    </div>
                </template>
            </AlbumGrid>
            </LetterIndex>

        </div>

        <div v-else-if="isLoading" class="grow flex mt-24 short:mt-4 items-start justify-center">
            <Spinner />
        </div>

        <Error v-else-if="error">
            Something went wrong while listing albums.
        </Error>

        <div v-else-if="isReady && !albums.length" class="grow flex mt-40 short:mt-4 justify-center text-center">
            <BlankStateFiller icon="music_off" suggestion="collectionSettings">
                {{ viewMode == "long" ? "No albums found with more than 4 songs and longer than 30 minutes." : "No albums found." }}
            </BlankStateFiller>
        </div>

    </div>

</template>

<script setup lang="ts">
import { computed, Ref, ref, ShallowRef, toRaw, useTemplateRef, watch } from "vue";
import { useAsyncState, useElementSize, useScroll, watchThrottled } from "@vueuse/core";

import { AlbumHeader } from "@/api/dto";
import { getAlbums, getNumAlbums, getRandomAlbums, getRecentAlbums } from "@/api/endpoints";
import BlankStateFiller from "@/components/basic/BlankStateFiller.vue";
import Error from "@/components/basic/Error.vue";
import FilterBar from "@/components/basic/FilterBar.vue";
import LetterIndex from "@/components/basic/LetterIndex.vue";
import ListTotal from "@/components/basic/ListTotal.vue";
import PageHeader, { PageViewMode } from "@/components/basic/PageHeader.vue";
import Spinner from "@/components/basic/Spinner.vue";
import Switch from "@/components/basic/Switch.vue";
import AlbumGrid from "@/components/library/AlbumGrid.vue";
import AlbumList from "@/components/library/AlbumList.vue";
import { makeTagFilters, saveTagFilters, useTagFilters } from "@/filters";
import { useMobileLayout } from "@/layout";
import { saveScrollState, useHistory } from "@/history";
import { listLongAlbums } from "@/long-albums";
import { usePreferencesStore } from "@/stores/preferences";

const preferences = usePreferencesStore();

type ViewMode = "recent" | "random" | "long" | "all";
const viewMode: Ref<ViewMode> = ref("recent");
const viewModes: PageViewMode<ViewMode>[] = [
    { label: 'Recently Added', value: 'recent' },
    { label: 'Random', value: 'random' },
    { label: 'LPs', value: 'long' },
    { label: 'All', value: 'all' },
];
// These are received all at once, in alphabetical order
const isComplete = computed(() => viewMode.value == "long" || viewMode.value == "all");

const albums: ShallowRef<AlbumHeader[]> = ref([]);
const fetchedAll = ref(false);
const seed = ref(generateSeed());

const { state: fetchedAlbums, isLoading, isReady, error, execute: fetchAlbums } = useAsyncState(async () => {
    const numColumns = grid.value && "numColumns" in grid.value ? grid.value.numColumns : 5;
    const fetchCount = numColumns * 20;
    const mode = viewMode.value;
    const offset = albums.value.length;
    const results = mode == "recent" ? await getRecentAlbums(offset, fetchCount)
        : mode == "random" ? await getRandomAlbums(seed.value, offset, fetchCount)
        : mode == "long" ? await listLongAlbums()
        : await getAlbums();
    if (mode != viewMode.value) {
        // Superseded by another request
        return new Promise<AlbumHeader[]>(() => { });
    }
    return results;
}, [], { immediate: false });

// Not known by older servers
const { state: numAlbums } = useAsyncState(getNumAlbums, undefined);
const total = computed(() => viewMode.value == "all" && albums.value.length ? albums.value.length : numAlbums.value);

const grid = useTemplateRef("grid");
const isMobile = useMobileLayout();
const viewport = computed(() => grid.value?.$el);
const { y: scrollY } = useScroll(viewport);
const { height: viewportHeight } = useElementSize(grid);
const gridContentHeight = computed(() => grid.value?.contentHeight);

const needsMoreAlbums = computed(() => {
    if (isLoading.value || fetchedAll.value || !gridContentHeight.value || isComplete.value) {
        return false;
    }
    return Math.abs(scrollY.value + viewportHeight.value - gridContentHeight.value) < 100;
});

watchThrottled(needsMoreAlbums, () => {
    if (needsMoreAlbums.value) {
        fetchAlbums();
    }
}, { throttle: 200 });

watch(fetchedAlbums, () => {
    fetchedAll.value = !fetchedAlbums.value.length;
    switch (viewMode.value) {
        case "long":
        case "all":
            albums.value = fetchedAlbums.value;
            break;
        case "recent":
        case "random":
            albums.value = [...toRaw(albums.value), ...fetchedAlbums.value];
            break;
    }
});

const filter = ref("");
const tagFilters = ref(makeTagFilters());
const tags = useTagFilters(tagFilters);
watch(() => tags.genres.value.length > 0, isNeeded => isNeeded && tags.load(), { immediate: true });
const filtered = computed(() => {
    const query = filter.value.toLowerCase();
    return albums.value.filter(a => {
        if (!isComplete.value) {
            return true;
        }
        if (!tags.matchesAlbum(a)) {
            return false;
        }
        if (!query.length) {
            return true;
        }
        if (a.name.toLowerCase().includes(query)) {
            return true;
        }
        for (const artist of a.main_artists) {
            if (artist.toLowerCase().includes(query)) {
                return true;
            }
        }
        return false;
    });
});

// Other views aren't in alphabetical order
const names = computed(() => isComplete.value ? filtered.value.map(a => a.name) : []);

function generateSeed() {
    return Math.floor(Math.random() * Number.MAX_SAFE_INTEGER);
}

// The list may have been saved before it was loaded
if (!useHistory("albums-by-view", [albums, filter, viewMode, seed, saveScrollState(viewport), saveTagFilters(tagFilters)]) || !albums.value.length) {
    fetchAlbums();
}

watch(viewMode, () => {
    albums.value = [];
    fetchedAll.value = false;
    fetchAlbums();
});
</script>
