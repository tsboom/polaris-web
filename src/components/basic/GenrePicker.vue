<!-- A button that opens a list of all genres, where each one can be turned on and off -->
<template>
    <div>
        <button ref="button" type="button" @click="toggle" id="filter-genre" data-pw="genre-filter" aria-haspopup="dialog" :aria-expanded="isOpen"
            :aria-label="summary ? `Genres: ${summary}` : 'Genres'" :title="summary || 'Filter by genre'" class="w-full h-10 flex items-center gap-2 rounded-md shadow-sm
                text-sm touch:text-base text-left ring-1 ring-inset ring-ls-300 dark:ring-white/10 dark:bg-white/5
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600" :class="compact ? 'justify-center' : 'px-3'">
            <Icon name="label" real :class="compact && summary ? 'text-accent-600 dark:text-accent-500' : 'text-ls-400'" />
            <span v-if="!compact" class="grow min-w-0 truncate" :class="summary ? 'text-ls-900 dark:text-ds-0' : 'text-ls-400'" v-text="summary || 'Genres'" />
            <span v-if="!compact && selected.length > 1" class="shrink-0 text-xs text-ls-500 dark:text-ds-400" v-text="selected.length" />
        </button>

        <Teleport to="body" v-if="isOpen">
            <div ref="panel" role="dialog" aria-label="Genres" data-pw="genre-picker" :style="position" @keydown.esc.stop.prevent="close"
                class="fixed z-50 flex flex-col gap-3 p-3 rounded-md shadow-lg ring-1 ring-ls-300 dark:ring-ds-600
                    bg-ls-0 dark:bg-ds-900 text-ls-700 dark:text-ds-300">
                <div class="shrink-0 flex items-center gap-2">
                    <InputText v-model="query" id="find-genre" class="grow min-w-0" placeholder="Find a genre" icon="search" autofocus clearable />
                    <button type="button" :class="actionClass" :disabled="!selected.length" @click="selected = []" data-pw="clear-genres">Clear</button>
                    <button type="button" :class="actionClass" @click="close" data-pw="close-genres">Done</button>
                </div>
                <div class="min-h-0 overflow-y-auto flex flex-wrap gap-1 touch:gap-1.5 p-0.5" role="group" aria-label="Genres" @pointerleave="families.onPointerLeave">
                    <div v-for="entry of families.entries.value" :key="entry.name" class="flex" @pointerenter="families.onPointerEnter($event, entry)">
                        <button type="button" @click="toggleGenre(entry.name)" :aria-pressed="selected.includes(entry.name)" data-pw="genre-option"
                            class="px-1.5 py-0.5 touch:px-2 touch:py-1.5 rounded-md text-[0.6875rem] leading-4 touch:text-xs font-medium whitespace-nowrap ring-1 ring-inset
                                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600"
                            :class="selected.includes(entry.name)
                                ? 'bg-accent-600 ring-accent-600 text-ls-0 dark:bg-accent-500 dark:ring-accent-500 dark:text-ds-950'
                                : [entry.family ? 'bg-accent-500/10 ring-accent-500/40' : 'ring-ls-200 dark:ring-white/10', 'hover:bg-ls-100 hover:dark:bg-ds-700']"
                            v-text="entry.name" />
                        <GenreKindsButton v-if="entry.numKinds" :genre="entry.name" :count="entry.numKinds" :is-open="families.open.value == entry.name"
                            @click="families.onToggle($event, entry)" />
                    </div>
                    <div v-if="!listed.length" class="py-1 text-sm text-ls-500 dark:text-ds-400"
                        v-text="hasFailed ? 'Genres could not be loaded.' : genres ? 'No genres found.' : 'Loading…'" />
                </div>
            </div>
        </Teleport>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from "vue";
import { onClickOutside, useElementBounding, useWindowSize } from "@vueuse/core";

import { getGenres } from "@/api/endpoints";
import Icon from "@/components/basic/Icon.vue";
import InputText from "@/components/basic/InputText.vue";
import GenreKindsButton from "@/components/library/GenreKindsButton.vue";
import { useGenreFamilies } from "@/genre-families";

defineProps<{
    // Too narrow for more than the icon
    compact?: boolean,
}>();

const selected = defineModel<string[]>({ required: true });

const button = useTemplateRef<HTMLElement>("button");
const panel = useTemplateRef<HTMLElement>("panel");

const isOpen = ref(false);
const query = ref("");
const genres = ref<string[]>();
const hasFailed = ref(false);

const summary = computed(() => selected.value.join(", "));

const listed = computed(() => {
    const simplify = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    const wanted = simplify(query.value);
    // Selected genres can be missing when a collection was hidden, and still have to be turned off
    const all = genres.value ? [...selected.value.filter(g => !genres.value!.includes(g)), ...genres.value] : selected.value;
    return all.filter(genre => simplify(genre).includes(wanted));
});

// Searching looks through all genres, and selected ones always stay visible
const families = useGenreFamilies(() => listed.value, { isFlat: () => !!query.value.trim(), getPinned: () => selected.value });

async function load() {
    try {
        hasFailed.value = false;
        genres.value = (await getGenres()).map(({ name }) => name);
    } catch (e) {
        hasFailed.value = true;
    }
}

function toggle() {
    if (isOpen.value) {
        close();
        return;
    }
    query.value = "";
    families.close();
    isOpen.value = true;
    updateBounds();
    openedAt.value = left.value;
    load();
}

function close() {
    isOpen.value = false;
    button.value?.focus();
}

function toggleGenre(genre: string) {
    selected.value = selected.value.includes(genre) ? selected.value.filter(g => g != genre) : [...selected.value, genre];
}

onClickOutside(panel, () => isOpen.value = false, { ignore: [button] });

// Below the button, and as wide as possible to show many genres at once
const margin = 8;
const maxWidth = 800;
const { bottom, left, update: updateBounds } = useElementBounding(button);
const { width: windowWidth, height: windowHeight } = useWindowSize();
// The button moves when it gets more space for the first genre, but genres shouldn't move away from the mouse
const openedAt = ref(0);
watch(windowWidth, () => openedAt.value = left.value, { flush: "post" });
const position = computed(() => {
    const width = Math.min(maxWidth, windowWidth.value - 2 * margin);
    const top = Math.min(bottom.value + 4, windowHeight.value / 2);
    return {
        left: `${Math.max(margin, Math.min(openedAt.value, windowWidth.value - width - margin))}px`,
        top: `${top}px`,
        width: `${width}px`,
        maxHeight: `${windowHeight.value - top - margin}px`,
    };
});

const actionClass = `h-10 shrink-0 px-3 rounded-md text-sm font-medium ring-1 ring-inset ring-ls-300 dark:ring-white/10
    enabled:hover:bg-ls-100 enabled:hover:dark:bg-ds-700 disabled:opacity-50
    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600`;
</script>
