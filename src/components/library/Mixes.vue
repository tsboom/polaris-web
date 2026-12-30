<template>
    <div class="flex flex-col">
        <PageHeader title="Mixes" caption="Files longer than 30 minutes." />

        <div v-if="mixes.length" class="mb-4 lg:mb-6 flex items-center justify-between gap-4">
            <FilterBar class="grow" v-model:text="filter" v-model:filters="tagFilters" />
            <span class="text-sm whitespace-nowrap text-ls-500 dark:text-ds-400" :class="{ 'sr-only': isNarrow }" data-pw="num-mixes"
                v-text="`${filtered.length} ${filtered.length == 1 ? 'mix' : 'mixes'}`" />
        </div>

        <p v-if="collections.hidden.length" class="mb-4 text-sm text-ls-500 dark:text-ds-400" data-pw="hidden-collections">
            Without {{ collections.hidden.join(", ") }}, which {{ collections.hidden.length == 1 ? "is" : "are" }} turned off in your
            <RouterLink to="/settings/collection" class="text-accent-600 dark:text-accent-500 underline">Collection settings</RouterLink>.
        </p>

        <!-- Keeps its size while there are no results, which the list needs to know how many rows fit -->
        <div v-show="mixes.length" class="relative grow min-h-0 flex flex-col">
        <div ref="table" class="grow min-h-0 flex flex-col" :class="{ invisible: !filtered.length }">
            <div class="shrink-0 -mx-4 px-4 overflow-hidden [scrollbar-gutter:stable]">
                <div class="px-3 pb-2 flex gap-3 text-xs font-semibold whitespace-nowrap border-b border-ls-200 dark:border-ds-700
                    text-ls-500 dark:text-ds-400" :class="{ 'gap-5': isNarrow }" data-pw="mix-sort">
                    <div v-if="!isNarrow" :class="mixColumns.add" />
                    <div v-for="column of columns" :key="column.key" :class="isNarrow ? '' : mixColumns[column.key]">
                        <SortButton v-model="sort" :sort-key="column.key" :label="column.label" :align-right="column.alignRight && !isNarrow" />
                    </div>
                </div>
            </div>
            <!-- Stays in place while it is empty, as it restores its previous content when it is created -->
            <SongList v-model="filtered" :compact="!isNarrow" :get-row-height="isNarrow ? undefined : () => 40 * preferences.textScale"
                class="grow min-h-0 [scrollbar-gutter:stable]">
                <template #default="{ path, index, selected, focused }">
                    <MixRow :path="path" :index="index" :selected="selected" :focused="focused" :narrow="isNarrow"
                        :genres="getMixGenres(path)" :is-guess="isGuess(path)" />
                </template>
            </SongList>
        </div>

        <div v-if="mixes.length && !filtered.length" class="absolute inset-0 flex items-start pt-40 short:pt-4 justify-center text-center">
            <BlankStateFiller icon="filter_alt_off">
                No mixes match this filter.
            </BlankStateFiller>
        </div>
        </div>

        <div v-if="mixes.length" />

        <div v-else-if="isLoading" class="grow flex mt-24 short:mt-4 items-start justify-center">
            <Spinner />
        </div>

        <Error v-else-if="error">
            {{ isUnsupported ? "This page needs a newer version of the Polaris server." : "Something went wrong while listing mixes." }}
        </Error>

        <div v-else class="grow flex items-start mt-40 short:mt-4 justify-center text-center">
            <BlankStateFiller icon="music_off" suggestion="collectionSettings">
                No files found that are longer than 30 minutes.
            </BlankStateFiller>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from "vue";
import { useAsyncState, useElementSize } from "@vueuse/core";

import { Mixes, Song } from "@/api/dto";
import { getMixes } from "@/api/endpoints";
import BlankStateFiller from "@/components/basic/BlankStateFiller.vue";
import Error from "@/components/basic/Error.vue";
import FilterBar from "@/components/basic/FilterBar.vue";
import PageHeader from "@/components/basic/PageHeader.vue";
import SortButton from "@/components/basic/SortButton.vue";
import Spinner from "@/components/basic/Spinner.vue";
import MixRow, { getMixArtist, mixColumns } from "@/components/library/MixRow.vue";
import SongList from "@/components/SongList.vue";
import { getFileType } from "@/file-types";
import { hasGenres, isInYears, makeTagFilters, parseYears, saveTagFilters } from "@/filters";
import { formatTitle } from "@/format";
import { useHistory } from "@/history";
import { useTouch } from "@/layout";
import { compareValues, SortState, SortValue } from "@/sort";
import { useCollectionsStore } from "@/stores/collections";
import { usePreferencesStore } from "@/stores/preferences";
import { useSongsStore } from "@/stores/songs";

const collections = useCollectionsStore();
const preferences = usePreferencesStore();
const songs = useSongsStore();

type SortKey = Exclude<keyof typeof mixColumns, "add">;

const allColumns: { key: SortKey, label: string, alignRight?: boolean, narrow?: boolean }[] = [
    { key: "artist", label: "Artist", narrow: true },
    { key: "title", label: "Title", narrow: true },
    { key: "genre", label: "Genre", narrow: true },
    { key: "year", label: "Year" },
    { key: "duration", label: "Length", alignRight: true, narrow: true },
    { key: "type", label: "Type" },
];

const isTouch = useTouch();
const { width } = useElementSize(useTemplateRef<HTMLElement>("table"));
const isNarrow = computed(() => isTouch.value || width.value < 480);
const columns = computed(() => allColumns.filter(c => c.narrow || !isNarrow.value));

const filter = ref("");
const tagFilters = ref(makeTagFilters());
const sort = ref<SortState<SortKey>>({ key: "artist", descending: false });

const { state: list, isLoading, error } = useAsyncState<Mixes>(getMixes(), { paths: [], first_songs: [] });
const mixes = computed(() => list.value.paths);
const isUnsupported = computed(() => error.value instanceof Response && error.value.status == 404);

function isGuess(path: string) {
    return !songs.cache.get(path)?.genres?.length && !!list.value.guessed_genres?.[path]?.length;
}

function getMixGenres(path: string) {
    const genres = songs.cache.get(path)?.genres;
    return genres?.length ? genres : list.value.guessed_genres?.[path] || [];
}

function getSortValue(song: Song, key: SortKey): SortValue {
    switch (key) {
        case "artist": return song.artists?.length || song.album_artists?.length ? getMixArtist(song) : undefined;
        case "title": return formatTitle(song);
        case "genre": return getMixGenres(song.path).join(", ");
        case "year": return song.year || undefined;
        case "duration": return song.duration;
        case "type": return getFileType(song.path);
    }
}

function compareMixes(a: string, b: string) {
    const [songA, songB] = [songs.cache.get(a), songs.cache.get(b)];
    if (!songA || !songB) {
        return +!songA - +!songB;
    }
    const compareBy = (key: SortKey, descending = false) =>
        compareValues(getSortValue(songA, key), getSortValue(songB, key), descending);
    return compareBy(sort.value.key, sort.value.descending) || compareBy("artist") || compareBy("title");
}

// The list only changes when its content does, as it scrolls back to the top
const filtered = ref<string[]>([]);
watch([list, filter, tagFilters, sort, () => songs.cache.size], () => {
    if (!mixes.value.length) {
        return;
    }
    const query = filter.value.trim().toLowerCase();
    const { genres } = tagFilters.value;
    const years = parseYears(tagFilters.value);
    const matches = mixes.value.filter(path => {
        const song = songs.cache.get(path);
        return hasGenres(genres, getMixGenres(path))
            && isInYears(years, song?.year)
            && (!query || path.toLowerCase().includes(query)
                || (!!song && [getMixArtist(song), formatTitle(song), song.album].some(text => text?.toLowerCase().includes(query))));
    }).sort(compareMixes);
    if (matches.join("\n") != filtered.value.join("\n")) {
        filtered.value = matches;
    }
});

useHistory("mixes", [filter, saveTagFilters(tagFilters), sort]);
</script>
