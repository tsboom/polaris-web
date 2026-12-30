<!-- A text filter, followed by filters for genres and years -->
<template>
    <div class="min-w-0 flex flex-wrap items-center gap-2 lg:gap-3">
        <InputText class="grow basis-48 max-w-full lg:max-w-80" v-model="text" id="filter" placeholder="Filter" icon="filter_alt" autofocus
            clearable />
        <InputText v-if="!yearsOnly" class="grow basis-32 max-w-full lg:max-w-64" :model-value="filters.genre"
            @update:model-value="genre => update({ genre })" id="filter-genre" placeholder="Genres" icon="label"
            :suggestions="suggestions" title="Separate several genres with commas" clearable data-pw="genre-filter" />
        <div class="shrink-0 flex items-center gap-1.5 text-sm text-ls-500 dark:text-ds-400" role="group" aria-label="Years"
            data-pw="year-filter">
            <InputText class="w-[5.5rem]" :model-value="filters.from" @update:model-value="from => update({ from })" id="filter-from"
                placeholder="From" label-text="From year" numeric />
            <span aria-hidden="true">–</span>
            <InputText class="w-[5.5rem]" :model-value="filters.to" @update:model-value="to => update({ to })" id="filter-to"
                placeholder="To" label-text="To year" numeric />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";

import { getGenres } from "@/api/endpoints";
import InputText from "@/components/basic/InputText.vue";
import { TagFilters } from "@/filters";

const props = defineProps<{
    // Where the text filter is already about genres
    yearsOnly?: boolean,
}>();

const text = defineModel<string>("text", { required: true });
const filters = defineModel<TagFilters>("filters", { required: true });

function update(changes: Partial<TagFilters>) {
    filters.value = { ...filters.value, ...changes };
}

const genres = ref<string[]>([]);
onMounted(async () => {
    if (!props.yearsOnly) {
        genres.value = await getGenres().then(g => g.map(({ name }) => name), () => []);
    }
});

// Completes the last genre, and keeps those before it
const suggestions = computed(() => {
    const previous = filters.value.genre.match(/^.*,\s*/)?.[0] || "";
    return genres.value.map(genre => previous + genre);
});
</script>
