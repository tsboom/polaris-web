<template>
    <div class="flex flex-col whitespace-nowrap">
        <PageHeader title="Artists" :view-modes="roles" v-model:view-mode="roleFilter" />

        <div v-if="artists.length" class="grow min-h-0 flex flex-col">
            <div class="mb-4 lg:mb-8 flex items-center justify-between gap-4">
                <!-- TODO tooltips -->
                <FilterBar class="peer grow" v-model:text="filter" v-model:filters="tagFilters" />
                <!-- TODO tooltips -->
                <Switch :class="{ 'peer-focus-within:hidden': isMobile }" v-model="preferences.artistListMode"
                    :items="[{ icon: 'apps', value: 'grid' }, { icon: 'view_list', value: 'fixed' }, { icon: 'text_fields', value: 'proportional' }]"
                    data-pw="artists-display-mode" />
            </div>
            <LetterIndex v-if="filtered.length" :names="names" :scroll-to-row="row => list?.scrollToIndex(row)" class="grow">
            <ArtistGrid v-if="preferences.artistListMode == 'grid'" ref="list"
                class="grow min-h-0 -m-4 p-4 mb-0 pb-0" :artists="filtered" />
            <ArtistList v-else ref="list"
                class="grow min-h-0 -mr-4 pr-4" :artists="filtered" :list-mode="preferences.artistListMode" />
            </LetterIndex>
            <div v-else class="grow flex mt-40 short:mt-4 justify-center text-center">
                <BlankStateFiller icon="filter_alt_off">
                    No artists match this filter.
                </BlankStateFiller>
            </div>

        </div>

        <div v-else-if="isLoading" class="grow flex mt-24 short:mt-4 items-start justify-center">
            <Spinner />
        </div>

        <Error v-else-if="error">
            Something went wrong while listing artists.
        </Error>

        <div v-else-if="isReady && !artists.length" class="grow flex mt-40 short:mt-4 justify-center text-center">
            <BlankStateFiller icon="person_off" suggestion="collectionSettings">
                No artists found.
            </BlankStateFiller>
        </div>

    </div>
</template>

<script setup lang="ts">
import { computed, Ref, ref, toRaw, useTemplateRef, watch } from "vue";
import { useAsyncState, useScroll } from "@vueuse/core";

import { ArtistHeader } from "@/api/dto";
import { getArtists } from "@/api/endpoints";
import BlankStateFiller from "@/components/basic/BlankStateFiller.vue";
import Error from "@/components/basic/Error.vue";
import FilterBar from "@/components/basic/FilterBar.vue";
import LetterIndex from "@/components/basic/LetterIndex.vue";
import Switch from "@/components/basic/Switch.vue";
import PageHeader, { PageViewMode } from "@/components/basic/PageHeader.vue";
import Spinner from "@/components/basic/Spinner.vue";
import ArtistGrid from "@/components/library/ArtistGrid.vue";
import ArtistList from "@/components/library/ArtistList.vue";
import { makeTagFilters, saveTagFilters, useTagFilters } from "@/filters";
import { useMobileLayout } from "@/layout";
import { saveScrollState, useHistory } from "@/history";
import { usePreferencesStore } from "@/stores/preferences";

const preferences = usePreferencesStore();

const artists: Ref<ArtistHeader[]> = ref([]);

const { state: fetchedArtists, isLoading, isReady, error } = useAsyncState(getArtists, []);
watch(fetchedArtists, (a) => {
    if (!artists.value.length) {
        artists.value = a;
    }
});

const filter = ref("");
const tagFilters = ref(makeTagFilters());
const tags = useTagFilters(tagFilters);
watch(() => !!tags.years.value, isNeeded => isNeeded && tags.load(), { immediate: true });

type ArtistRole = "performer" | "composer" | "lyricist";
const roleFilter: Ref<ArtistRole> = ref("performer");
const roles: PageViewMode<ArtistRole>[] = [
    { label: 'Performers', value: 'performer' },
    { label: 'Composers', value: 'composer' },
    { label: 'Lyricists', value: 'lyricist' },
];

function isRelevant(artist: ArtistHeader) {
    return artist.num_albums_as_performer > 0
        || artist.num_albums_as_composer > 0
        || artist.num_albums_as_lyricist > 0
        || artist.num_albums_as_additional_performer > 1;
}

const filtered = computed(() => {
    const query = filter.value.toLowerCase();
    return artists.value.filter(a => {
        if (!isRelevant(a) || !tags.matchesArtist(a)) {
            return false;
        }
        switch (roleFilter.value) {
            case "performer":
                if (a.num_albums_as_performer < 1 && a.num_albums_as_additional_performer < 2) {
                    return false;
                }
                break;
            case "composer":
                if (a.num_albums_as_composer < 1) {
                    return false;
                }
                break;
            case "lyricist":
                if (a.num_albums_as_lyricist < 1) {
                    return false;
                }
                break;
        }
        if (!filter.value.length) {
            return true;
        }
        return a.name.toLowerCase().includes(query);
    });
});

const names = computed(() => filtered.value.map(a => a.name));

const list = useTemplateRef("list");
const isMobile = useMobileLayout();
const viewport = computed(() => list.value?.$el);
const { y: scrollY } = useScroll(viewport);

watch(filtered, () => scrollY.value = 0);

const saveArtists = {
    save: () => toRaw(artists.value).filter(isRelevant),
    restore: (v: ArtistHeader[]) => artists.value = v,
};

useHistory("artists", [saveArtists, filter, roleFilter, saveScrollState(viewport), saveTagFilters(tagFilters)]);

</script>
