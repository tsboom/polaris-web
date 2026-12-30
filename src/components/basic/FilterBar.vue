<!-- A text filter, followed by filters for genres and years. They share one line, and the one in use gets the most space. -->
<template>
    <div ref="bar" class="min-w-0 flex items-center" :class="isTiny ? 'gap-1' : 'gap-2'" data-pw="filter-bar" @focusout="onFocusOut">
        <InputText v-model="text" id="filter" placeholder="Filter" icon="filter_alt" autofocus clearable
            :compact="isCompact('text')" :class="getFieldClass('text', !!text)" @focusin="active = 'text'" />
        <GenrePicker v-if="!yearsOnly" :model-value="filters.genres" @update:model-value="genres => update({ genres })"
            :compact="isCompact('genre')" :class="getFieldClass('genre', !!filters.genres.length)" />
        <div v-if="areYearsOpen" class="flex items-center gap-1.5 text-sm text-ls-500 dark:text-ds-400" role="group" aria-label="Years"
            :class="isWide ? 'shrink-0' : 'grow basis-0 min-w-0'" @focusin="active = 'years'" data-pw="year-filter">
            <label v-if="width >= 340" for="filter-from">From</label>
            <YearSelect :class="yearClass" :model-value="filters.from" @update:model-value="setFrom" id="filter-from" aria-label="From year" />
            <label for="filter-to" v-text="width >= 340 ? 'to' : '–'" />
            <YearSelect :class="yearClass" :model-value="filters.to" @update:model-value="setTo" id="filter-to" aria-label="To year" />
        </div>
        <!-- Pressing it doesn't take away the focus, as the button would move before the click -->
        <button v-else type="button" @mousedown.prevent @click="openYears" :aria-label="yearsText ? `Years: ${yearsText}` : 'Years'" aria-expanded="false"
            title="Filter by year" data-pw="open-years" class="h-10 flex items-center justify-center gap-2 rounded-md shadow-sm
                text-sm touch:text-base whitespace-nowrap ring-1 ring-inset ring-ls-300 dark:ring-white/10 dark:bg-white/5
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600"
            :class="[isCompact('years') ? getFieldClass('years', false) : 'shrink-0 px-3',
                yearsText ? 'text-ls-900 dark:text-ds-0' : 'text-ls-400']">
            <Icon v-if="isCompact('years') || !yearsText" name="event" real :class="yearsText ? 'text-accent-600 dark:text-accent-500' : 'text-ls-400'" />
            <span v-if="!isCompact('years')" v-text="yearsText || 'Years'" />
        </button>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from "vue";
import { onClickOutside, useElementSize } from "@vueuse/core";

import GenrePicker from "@/components/basic/GenrePicker.vue";
import Icon from "@/components/basic/Icon.vue";
import InputText from "@/components/basic/InputText.vue";
import YearSelect from "@/components/basic/YearSelect.vue";
import { TagFilters } from "@/filters";
import { useTouch } from "@/layout";

type Field = "text" | "genre" | "years";

const props = defineProps<{
    // Where the text filter is already about genres
    yearsOnly?: boolean,
}>();

const text = defineModel<string>("text", { required: true });
const filters = defineModel<TagFilters>("filters", { required: true });

function update(changes: Partial<TagFilters>) {
    filters.value = { ...filters.value, ...changes };
}

// The other year makes way when nothing could be in between
function setFrom(from: string) {
    const { to } = filters.value;
    update({ from, to: from && to && from > to ? "" : to });
}

function setTo(to: string) {
    const { from } = filters.value;
    update({ to, from: from && to && from > to ? "" : from });
}

const isTouch = useTouch();
const bar = useTemplateRef<HTMLElement>("bar");
const { width } = useElementSize(bar);
const isTiny = computed(() => width.value < 170);
const isWide = computed(() => width.value >= 560);

const active = ref<Field>();

// The button that opens the years goes away, and some browsers report this as a loss of focus
let isOpening = false;

function onFocusOut(event: FocusEvent) {
    // Closing the list of years on a phone can take away the focus, and the other year may still have to be chosen
    const isChoosingYear = active.value == "years" && !event.relatedTarget;
    if (!isOpening && !isChoosingYear && !bar.value?.contains(event.relatedTarget as Node | null)) {
        active.value = undefined;
    }
}

onClickOutside(bar, () => active.value = undefined);

// Only the icon
function isCompact(field: Field) {
    if (active.value) {
        return active.value != field && width.value < (isTouch.value || active.value == "years" ? 480 : 330);
    }
    return width.value < 300;
}

function getFieldClass(field: Field, isFilled: boolean) {
    if (isCompact(field)) {
        return active.value ? "w-10 shrink-0" : ["min-w-10 basis-0", isFilled ? "grow-[2]" : "grow"];
    }
    return [
        "min-w-0 basis-0",
        active.value == field || isFilled ? "grow-[2]" : field == "text" ? "grow-[1.4]" : "grow",
        isWide.value ? "max-w-96" : "",
    ];
}

const areYearsOpen = computed(() => isWide.value || active.value == "years");
const yearClass = computed(() => isWide.value ? "w-[4.75rem]" : "grow basis-0 min-w-0");
const yearsText = computed(() => {
    const { from, to } = filters.value;
    return from && to ? (from == to ? from : `${from}–${to}`) : from ? `From ${from}` : to ? `To ${to}` : "";
});

async function openYears() {
    isOpening = true;
    active.value = "years";
    await nextTick();
    bar.value?.querySelector<HTMLElement>("#filter-from")?.focus();
    isOpening = false;
}
</script>
