<template>
    <div v-if="artists?.length" class="min-h-0 flex flex-col">
        <div class="min-h-0 flex flex-col">
            <div class="mb-8 flex items-center justify-between gap-4">
                <!-- TODO tooltips -->
                <FilterBar class="peer grow" v-model:text="filter" v-model:filters="tagFilters" />
                <!-- TODO tooltips -->
                <Switch :class="{ 'peer-focus-within:hidden': isMobile }" v-model="displayMode"
                    :items="[{ icon: 'view_list', value: 'fixed' }, { icon: 'text_fields', value: 'proportional' }]" />
            </div>
            <LetterIndex v-if="filteredArtists.length" :names="names" :scroll-to-row="row => artistList?.scrollToIndex(row)">
            <ArtistList ref="list" :artists="filteredArtists" :list-mode="displayMode"
                class="-mx-4 px-4" />
            </LetterIndex>
            <div v-else class="grow flex mt-40 short:mt-4 justify-center text-center">
                <BlankStateFiller icon="filter_alt_off">
                    No artists match this filter.
                </BlankStateFiller>
            </div>
        </div>
    </div>

    <div v-else-if="isLoading" class="grow flex mt-24 short:mt-4 items-start justify-center">
        <Spinner />
    </div>

    <Error v-else-if="error">
        Something went wrong while listing artists.
    </Error>

    <div v-else-if="artists" class="grow flex mt-40 short:mt-4 justify-center text-center">
        <BlankStateFiller icon="person_off">
            No artists found.
        </BlankStateFiller>
    </div>
</template>

<script setup lang="ts">
import { computed, Ref, ref, useTemplateRef, watch } from 'vue';
import { useAsyncState } from '@vueuse/core';

import { ArtistHeader } from '@/api/dto';
import { getGenreArtists } from '@/api/endpoints';
import BlankStateFiller from '@/components/basic/BlankStateFiller.vue';
import Error from '@/components/basic/Error.vue';
import FilterBar from '@/components/basic/FilterBar.vue';
import LetterIndex from '@/components/basic/LetterIndex.vue';
import Spinner from '@/components/basic/Spinner.vue';
import Switch from '@/components/basic/Switch.vue';
import ArtistList from '@/components/library/ArtistList.vue';
import { makeTagFilters, saveTagFilters, useTagFilters } from '@/filters';
import { useMobileLayout } from "@/layout";
import { saveScrollState, useHistory } from '@/history';
import { ArtistListMode } from '@/stores/preferences';

const props = defineProps<{ name: string }>();

const filter = ref("");
const tagFilters = ref(makeTagFilters());
const tags = useTagFilters(tagFilters);
watch(() => !!tags.years.value, isNeeded => isNeeded && tags.load(), { immediate: true });

// TODO save in preferences
const displayMode: Ref<ArtistListMode> = ref("fixed");

const { state: artists, isLoading, error, execute: fetchArtists } = useAsyncState(getGenreArtists, undefined, { immediate: false, resetOnExecute: true });

const artistList = useTemplateRef("list");
const isMobile = useMobileLayout();
const viewport = computed(() => artistList.value?.$el);

function isRelevant(artist: ArtistHeader) {
    return artist.num_albums_as_performer > 0
        || artist.num_albums_as_composer > 0
        || artist.num_albums_as_lyricist > 0
        || artist.num_albums_as_additional_performer > 1;
}

const filteredArtists = computed(() => {
    if (!artists.value) {
        return [];
    }
    const query = filter.value.toLowerCase();
    return artists.value.filter(a => {
        if (!isRelevant(a) || !tags.matchesArtist(a)) {
            return false;
        }
        if (!query.length) {
            return true;
        }
        if (a.name.toLowerCase().includes(query)) {
            return true;
        }
        return false;
    });
});

const names = computed(() => filteredArtists.value.map(a => a.name));

if (!useHistory("genre-artists", [artists, filter, saveScrollState(viewport), saveTagFilters(tagFilters)])) {
    fetchArtists(0, props.name);
}

watch(() => props.name, () => {
    fetchArtists(0, props.name);
});

</script>
