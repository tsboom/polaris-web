<template>
    <div class="flex flex-col whitespace-nowrap">
        <PageHeader title="Genres" caption="Explore music by genre tags." />

        <div v-if="genres && genres.length" class="grow min-h-0 flex flex-col">
            <FilterBar class="mb-4 lg:mb-8" v-model:text="filter" v-model:filters="tagFilters" years-only />
            <LetterIndex v-if="filtered.length" :names="names" :scroll-to-row="scrollToGenre">
            <div ref="viewport" class="flex flex-wrap gap-2 -mx-4 px-4 overflow-y-auto" @pointerleave="families.onPointerLeave">
                <div v-for="genre of families.entries.value" :key="genre.name" class="flex" :data-genre="genre.name" @pointerenter="families.onPointerEnter($event, genre)">
                <Draggable :make-payload="() => new DndPayloadGenre(genre.name)"
                    class="cursor-pointer !w-fit !h-fit" v-link @click="onGenreClicked(genre)">
                    <Badge :label="genre.name" size="lg" auto-color :class="['!flex', { 'bg-accent-500/10': genre.family }]" />
                    <template #drag-preview>
                        <div class="flex items-center gap-2">
                            <Icon name="label" />
                            <span v-text="genre.name" />
                        </div>
                    </template>
                </Draggable>
                <GenreKindsButton v-if="genre.numKinds" :genre="genre.name" :count="genre.numKinds" :is-open="families.open.value == genre.name"
                    @click="families.onToggle($event, genre)" />
                </div>
            </div>
            </LetterIndex>
            <div v-else class="grow flex mt-40 short:mt-4 justify-center text-center">
                <BlankStateFiller icon="label_off">
                    No genres match this filter.
                </BlankStateFiller>
            </div>
        </div>

        <div v-else-if="genres && !genres.length" class="grow flex mt-40 short:mt-4 justify-center text-center">
            <BlankStateFiller icon="label_off">
                No genres found.
            </BlankStateFiller>
        </div>

        <div v-else-if="isLoading" class="grow flex mt-24 short:mt-4 items-start justify-center">
            <Spinner />
        </div>

        <Error v-else-if="error">
            Something went wrong while listing genres.
        </Error>

    </div>
</template>

<script setup lang="ts">
import { vLink } from "@/link";
import Icon from "@/components/basic/Icon.vue";
import { computed, ref, useTemplateRef, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useAsyncState } from '@vueuse/core';

import { getGenres } from '@/api/endpoints';
import Badge from '@/components/basic/Badge.vue';
import BlankStateFiller from '@/components/basic/BlankStateFiller.vue';
import Draggable from '@/components/basic/Draggable.vue';
import Error from '@/components/basic/Error.vue';
import FilterBar from '@/components/basic/FilterBar.vue';
import LetterIndex from '@/components/basic/LetterIndex.vue';
import PageHeader from '@/components/basic/PageHeader.vue';
import GenreKindsButton from '@/components/library/GenreKindsButton.vue';
import Spinner from '@/components/basic/Spinner.vue';
import { DndPayloadGenre } from '@/dnd';
import { makeTagFilters, saveTagFilters, useTagFilters } from '@/filters';
import { useGenreFamilies } from '@/genre-families';
import { saveScrollState, useHistory } from '@/history';
import { makeGenreURL } from '@/router';

const router = useRouter();

const viewport = useTemplateRef("viewport");

const tagFilters = ref(makeTagFilters());
const tags = useTagFilters(tagFilters);
watch(() => !!tags.years.value, isNeeded => isNeeded && tags.load(), { immediate: true });

const { state: genres, isLoading, error, execute: fetchGenres } = useAsyncState(
    () => getGenres(),
    undefined,
    { immediate: false }
);

const filtered = computed(() => {
    if (!genres.value) {
        return [];
    }
    let query = filter.value.toLowerCase();
    return genres.value.filter(g => g.name.toLowerCase().includes(query) && tags.matchesGenre(g.name));
});

const filter = ref("");

const families = useGenreFamilies(() => filtered.value.map(g => g.name), { isFlat: () => !!filter.value.trim() });

// Open kinds of a genre aren't in alphabetical order
const names = computed(() => families.entries.value.filter(g => !g.family).map(g => g.name));

function scrollToGenre(index: number) {
    const genre = viewport.value?.querySelector(`[data-genre="${CSS.escape(names.value[index])}"]`);
    if (viewport.value && genre) {
        viewport.value.scrollTop += genre.getBoundingClientRect().top - viewport.value.getBoundingClientRect().top;
    }
}

function onGenreClicked(genre: { name: string }) {
    router.push(makeGenreURL(genre.name));
}

if (!useHistory("genres", [genres, filter, saveScrollState(viewport), saveTagFilters(tagFilters)])) {
    fetchGenres();
}

</script>
