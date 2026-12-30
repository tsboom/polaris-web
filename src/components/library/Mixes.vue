<template>
    <div class="flex flex-col">
        <PageHeader title="Mixes" caption="Files longer than 30 minutes." />

        <div v-if="mixes.length" class="mb-4 lg:mb-8 flex items-center justify-between gap-4">
            <InputText class="w-64 xl:w-80" v-model="filter" id="filter" placeholder="Filter" icon="filter_alt" autofocus
                clearable />
            <span class="text-sm whitespace-nowrap text-ls-500 dark:text-ds-400" data-pw="num-mixes"
                v-text="`${filtered.length} ${filtered.length == 1 ? 'mix' : 'mixes'}`" />
        </div>

        <!-- Stays in place while it is empty, as it restores its previous content when it is created -->
        <SongList v-show="filtered.length" v-model="filtered" :compact="false" show-comment class="grow min-h-0" />

        <div v-if="filtered.length" />

        <div v-else-if="mixes.length" class="grow flex items-start mt-40 short:mt-4 justify-center text-center">
            <BlankStateFiller icon="filter_alt_off">
                No mixes match this filter.
            </BlankStateFiller>
        </div>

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
import { computed, ref, watch } from "vue";
import { useAsyncState } from "@vueuse/core";

import { getMixes } from "@/api/endpoints";
import BlankStateFiller from "@/components/basic/BlankStateFiller.vue";
import Error from "@/components/basic/Error.vue";
import InputText from "@/components/basic/InputText.vue";
import PageHeader from "@/components/basic/PageHeader.vue";
import Spinner from "@/components/basic/Spinner.vue";
import SongList from "@/components/SongList.vue";
import { formatSong } from "@/format";
import { useHistory } from "@/history";
import { useSongsStore } from "@/stores/songs";

const songs = useSongsStore();

const filter = ref("");
const { state: mixes, isLoading, error } = useAsyncState(getMixes().then(list => list.paths), []);
const isUnsupported = computed(() => error.value instanceof Response && error.value.status == 404);

// The list only changes when its content does, as it scrolls back to the top
const filtered = ref<string[]>([]);
watch([mixes, filter, () => songs.cache.size], () => {
    const query = filter.value.trim().toLowerCase();
    const matches = mixes.value.filter(path => {
        const song = songs.cache.get(path);
        return !query || path.toLowerCase().includes(query)
            || (!!song && [formatSong(song), song.album].some(text => text?.toLowerCase().includes(query)));
    });
    if (matches.join("\n") != filtered.value.join("\n")) {
        filtered.value = matches;
    }
});

useHistory("mixes", [filter]);
</script>
