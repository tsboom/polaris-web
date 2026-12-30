<!-- Adds a strip of letters next to a scrolling list, to jump through it by touch -->
<template>
    <div ref="root" class="relative min-h-0 flex flex-col" :class="{ '[&>*:first-child]:!pr-7': isVisible }">
        <slot :has-letters="isVisible" />
        <div v-if="isVisible" ref="strip" data-pw="letter-index" aria-hidden="true"
            class="absolute z-10 inset-y-0 -right-4 my-auto w-7 pr-0.5 flex flex-col cursor-pointer touch-none select-none"
            :style="{ maxHeight: `${letters.length * 22}px` }" @pointerdown.prevent="onPointerDown"
            @pointermove="onPointerMove" @pointerup="endDrag" @pointercancel="endDrag" @lostpointercapture="endDrag">
            <div v-for="({ letter, row }, index) of letters" :key="letter"
                class="grow basis-0 min-h-0 flex items-center justify-center text-[0.6875rem] leading-none font-semibold"
                :class="letter == activeLetter ? 'text-accent-600 dark:text-accent-400'
                    : row == undefined ? 'text-ls-300 dark:text-ds-600' : 'text-ls-500 dark:text-ds-400'"
                v-text="getLabel(letter, index)" />
            <div v-if="activeLetter" data-pw="letter-bubble" v-text="activeLetter" class="absolute right-10 size-14 -mt-7 rounded-full
                flex items-center justify-center pointer-events-none
                text-2xl font-semibold shadow-lg bg-accent-600 text-white" :style="{ top: `${bubbleY}px` }" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUpdated, ref, shallowRef, useTemplateRef, watch } from 'vue';
import { useElementSize, useResizeObserver } from '@vueuse/core';

import { useMobileLayout, useTouch } from '@/layout';
import { findLetters, findNearestLetter, LetterRow } from '@/letters';

const props = defineProps<{
    // Sorted alphabetically. Leave empty when the list is in another order.
    names: string[],
    // Row of each name, when it isn't its position in `names`
    rows?: number[],
    scrollToRow: (row: number) => void,
}>();

// Shorter lists are quick to scroll through
const minNames = 20;
const minScreens = 1.5;
const minHeight = 100;
const minLetterHeight = 11;

const isMobile = useMobileLayout();
const isTouch = useTouch();

const root = useTemplateRef("root");
const strip = useTemplateRef("strip");
const { height } = useElementSize(strip);

const list = shallowRef<HTMLElement>();
const listContent = shallowRef<HTMLElement>();
onMounted(updateList);
onUpdated(updateList);
function updateList() {
    list.value = root.value?.firstElementChild as HTMLElement | undefined;
    listContent.value = list.value?.firstElementChild as HTMLElement | undefined;
}

const isLong = ref(false);
useResizeObserver([list, listContent], updateIsLong);
watch(() => props.names, updateIsLong, { flush: "post" });
function updateIsLong() {
    if (!root.value || !list.value) {
        return;
    }
    // The strip takes some width, which may change the height of the list. This must not
    // make it come and go.
    const screens = isLong.value ? minScreens - 0.2 : minScreens;
    const height = root.value.clientHeight;
    isLong.value = height >= minHeight && list.value.scrollHeight > screens * height;
}

// The list may change while scrolling through it, which must not move letters under the finger
const draggedLetters = shallowRef<LetterRow[]>();
const activeLetter = ref<string>();
const bubbleY = ref(0);

const canShow = computed(() => (isMobile.value || isTouch.value) && props.names.length >= minNames && isLong.value);
const currentLetters = computed(() => canShow.value ? findLetters(props.names, props.rows) : []);
const letters = computed(() => draggedLetters.value || currentLetters.value);
const isVisible = computed(() => letters.value.filter(l => l.row != undefined).length > 1);

// On small screens, dots stand for the letters that don't fit
const step = computed(() => height.value ? Math.ceil(letters.value.length * minLetterHeight / height.value) : 1);

function getLabel(letter: string, index: number) {
    const position = index % step.value;
    return position == 0 ? letter : position == Math.floor(step.value / 2) ? "·" : "";
}

function onPointerDown(event: PointerEvent) {
    if (event.button != 0 || !event.isPrimary) {
        return;
    }
    strip.value?.setPointerCapture(event.pointerId);
    draggedLetters.value = currentLetters.value;
    jump(event);
}

function onPointerMove(event: PointerEvent) {
    if (draggedLetters.value && event.isPrimary) {
        jump(event);
    }
}

function endDrag() {
    draggedLetters.value = undefined;
    activeLetter.value = undefined;
}

function jump(event: PointerEvent) {
    if (!strip.value) {
        return;
    }
    const { top, height } = strip.value.getBoundingClientRect();
    const y = Math.max(0, Math.min(event.clientY - top, height - 1));
    bubbleY.value = y;
    const nearest = findNearestLetter(letters.value, Math.floor(y / height * letters.value.length));
    if (nearest?.row != undefined && nearest.letter != activeLetter.value) {
        activeLetter.value = nearest.letter;
        props.scrollToRow(nearest.row);
    }
}
</script>
