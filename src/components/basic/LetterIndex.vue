<!-- Adds a strip of letters next to a scrolling list, to jump through it by touch or with a mouse -->
<template>
    <div ref="root" class="relative min-h-0 flex flex-col" :class="{ '[&>*:first-child]:!pr-[var(--strip-space)]': isVisible }"
        :style="{ '--strip-space': `${stripWidth + scrollbarGap}px` }">
        <slot :has-letters="isVisible" />
        <div v-if="isVisible" ref="strip" data-pw="letter-index" aria-hidden="true"
            class="absolute z-10 inset-y-0 my-auto flex flex-col cursor-pointer touch-none select-none"
            :class="isTouch ? 'pr-0.5' : 'pl-[3px]'"
            :style="{ width: `${stripWidth}px`, right: `${stripRight}px`, maxHeight: `${letters.length * 22}px` }"
            @wheel="onWheel" @pointerdown.prevent="onPointerDown"
            @pointermove="onPointerMove" @pointerup="endDrag" @pointercancel="endDrag" @lostpointercapture="endDrag">
            <div v-for="({ letter, row }, index) of letters" :key="letter"
                class="grow basis-0 min-h-0 flex items-center justify-center text-[0.6875rem] leading-none font-semibold
                    hover:text-accent-600 dark:hover:text-accent-400"
                :class="letter == activeLetter ? 'text-accent-600 dark:text-accent-400' : getColor(row != undefined)"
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

import { useTouch } from '@/layout';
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

// Lists extend this far into the margin of the page
const listMargin = 16;
// Room for scrollbars that appear on top of the list, like on macOS
const overlayScrollbarWidth = 12;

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

// With a mouse, there is room to keep the letters away from the list. They are halfway between
// the list and the handle of the scrollbar, which is 3 pixels inside of the scrollbar.
const stripWidth = computed(() => isTouch.value ? 28 : 36);

// With a mouse, the strip goes next to the scrollbar so that both can be used. Touch screens
// have no scrollbar to grab.
const scrollbarWidth = ref(0);
const scrollbarGap = computed(() => isTouch.value ? 0 : Math.max(0, overlayScrollbarWidth - scrollbarWidth.value));
const stripRight = computed(() => (isTouch.value ? 0 : scrollbarWidth.value + scrollbarGap.value) - listMargin);

const isLong = ref(false);
useResizeObserver([list, listContent], updateIsLong);
watch(() => props.names, updateIsLong, { flush: "post" });
function updateIsLong() {
    if (!root.value || !list.value) {
        return;
    }
    scrollbarWidth.value = list.value.offsetWidth - list.value.clientWidth;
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

const canShow = computed(() => props.names.length >= minNames && isLong.value);
const currentLetters = computed(() => canShow.value ? findLetters(props.names, props.rows) : []);
const letters = computed(() => draggedLetters.value || currentLetters.value);
const isVisible = computed(() => letters.value.filter(l => l.row != undefined).length > 1);

// On small screens, dots stand for the letters that don't fit
const step = computed(() => height.value ? Math.ceil(letters.value.length * minLetterHeight / height.value) : 1);

function getLabel(letter: string, index: number) {
    const position = index % step.value;
    return position == 0 ? letter : position == Math.floor(step.value / 2) ? "·" : "";
}

// With a mouse, the letters are the same grey as the handle of the scrollbar next to them
function getColor(hasRow: boolean) {
    if (isTouch.value) {
        return hasRow ? "text-ls-500 dark:text-ds-400" : "text-ls-300 dark:text-ds-600";
    }
    return hasRow ? "text-ls-400 dark:text-ds-500" : "text-ls-200 dark:text-ds-700";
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

// The strip isn't part of the list, which would otherwise not scroll while pointing at it
function onWheel(event: WheelEvent) {
    if (!list.value || event.ctrlKey) {
        return;
    }
    // Browsers sometimes scroll the list by themselves
    event.preventDefault();
    const unit = event.deltaMode == WheelEvent.DOM_DELTA_LINE ? 40
        : event.deltaMode == WheelEvent.DOM_DELTA_PAGE ? list.value.clientHeight : 1;
    list.value.scrollTop += event.deltaY * unit;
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
