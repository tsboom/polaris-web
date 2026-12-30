<template>

    <div class="flex flex-col whitespace-nowrap">
        <PageHeader title="Albums" :view-modes="viewModes" v-model:view-mode="viewMode" />

        <div v-if="albums.length" class="grow min-h-0 flex flex-col">

            <div class="mb-4 lg:mb-8 flex items-center justify-between gap-4">
                <InputText v-if="viewMode == 'all'" class="w-64 xl:w-80" v-model="filter" id="filter"
                    placeholder="Filter" icon="filter_alt" autofocus clearable />
                <Switch class="ml-auto" v-model="preferences.albumDisplayMode"
                    :items="[{ icon: 'apps', value: 'grid' }, { icon: 'view_list', value: 'list' }]"
                    data-pw="album-display-mode" />
            </div>

            <div v-if="!filtered.length" class="grow flex mt-40 short:mt-4 justify-center text-center">
                <BlankStateFiller icon="filter_alt_off">
                    No albums match this filter.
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
                No albums found with more than 4 songs, or longer than 30 minutes.
            </BlankStateFiller>
        </div>

    </div>

</template>

<script setup lang="ts">
import { computed, Ref, ref, ShallowRef, toRaw, useTemplateRef, watch } from "vue";
import { useAsyncState, useElementSize, useScroll, watchThrottled } from "@vueuse/core";

import { AlbumHeader } from "@/api/dto";
import { getAlbums, getRandomAlbums, getRecentAlbums } from "@/api/endpoints";
import BlankStateFiller from "@/components/basic/BlankStateFiller.vue";
import Error from "@/components/basic/Error.vue";
import InputText from "@/components/basic/InputText.vue";
import LetterIndex from "@/components/basic/LetterIndex.vue";
import PageHeader, { PageViewMode } from "@/components/basic/PageHeader.vue";
import Spinner from "@/components/basic/Spinner.vue";
import Switch from "@/components/basic/Switch.vue";
import AlbumGrid from "@/components/library/AlbumGrid.vue";
import AlbumList from "@/components/library/AlbumList.vue";
import { filterFullAlbums } from "@/full-albums";
import { saveScrollState, useHistory } from "@/history";
import { usePreferencesStore } from "@/stores/preferences";

const preferences = usePreferencesStore();

type ViewMode = "recent" | "random" | "all";
const viewMode: Ref<ViewMode> = ref("recent");
const viewModes: PageViewMode<ViewMode>[] = [
    { label: 'Recently Added', value: 'recent' },
    { label: 'Random', value: 'random' },
    { label: 'All', value: 'all' },
];

const albums: ShallowRef<AlbumHeader[]> = ref([]);
const fetchedAll = ref(false);
// Number of albums received from the server, including those filtered out
const numListed = ref(0);
const PAGE_SIZE = 200;
const seed = ref(generateSeed());

const { state: fetchedAlbums, isLoading, isReady, error, execute: fetchAlbums } = useAsyncState(async () => {
    const numColumns = grid.value && "numColumns" in grid.value ? grid.value.numColumns : 5;
    const fetchCount = numColumns * 20;
    const mode = viewMode.value;
    if (mode == "all") {
        return filterFullAlbums(await getAlbums());
    }

    // Many albums may be filtered out, so keep going until there is enough to display
    const results: AlbumHeader[] = [];
    let offset = numListed.value;
    while (results.length < fetchCount) {
        const page = mode == "recent"
            ? await getRecentAlbums(offset, PAGE_SIZE)
            : await getRandomAlbums(seed.value, offset, PAGE_SIZE);
        results.push(...await filterFullAlbums(page));
        offset += page.length;
        if (mode != viewMode.value) {
            // Superseded by another request
            return new Promise<AlbumHeader[]>(() => { });
        }
        if (page.length < PAGE_SIZE) {
            break;
        }
    }
    numListed.value = offset;
    return results;
}, [], { immediate: false });

const grid = useTemplateRef("grid");
const viewport = computed(() => grid.value?.$el);
const { y: scrollY } = useScroll(viewport);
const { height: viewportHeight } = useElementSize(grid);
const gridContentHeight = computed(() => grid.value?.contentHeight);

const needsMoreAlbums = computed(() => {
    if (isLoading.value || fetchedAll.value || !gridContentHeight.value || viewMode.value == "all") {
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
const filtered = computed(() => {
    const query = filter.value.toLowerCase();
    return albums.value.filter(a => {
        if (viewMode.value != "all") {
            return true;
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
const names = computed(() => viewMode.value == "all" ? filtered.value.map(a => a.name) : []);

function generateSeed() {
    return Math.floor(Math.random() * Number.MAX_SAFE_INTEGER);
}

// The list may have been saved before it was loaded
if (!useHistory("full-albums", [albums, filter, viewMode, seed, numListed, saveScrollState(viewport)]) || !albums.value.length) {
    numListed.value = 0;
    fetchAlbums();
}

watch(viewMode, () => {
    albums.value = [];
    fetchedAll.value = false;
    numListed.value = 0;
    fetchAlbums();
});
</script>
