<template>
    <div>
        <div v-if="label" class="block mb-2 text-sm font-medium leading-6 text-ls-900 dark:text-ds-0">
            {{ label }}
        </div>
        <div ref="root" @click="snapToCursor" @keydown="onKeyDown" tabindex="0" role="slider" :aria-label="label || ariaLabel" :aria-valuemin="min" :aria-valuemax="max"
            :aria-valuenow="Number(model.toFixed(2))" :aria-valuetext="`${Math.round(100 * unscale(model))}%`"
            :aria-orientation="vertical ? 'vertical' : 'horizontal'"
            class="cursor-pointer group relative touch:touch-none touch:before:absolute rounded-full bg-ls-300 dark:bg-ds-700"
            :class="vertical ? 'w-1.5 h-full touch:before:inset-y-0 touch:before:-inset-x-4' : [sizes[size], 'touch:before:inset-x-0 touch:before:-inset-y-4']">
            <slot name="fill">
                <div class="absolute bottom-0 rounded-full bg-accent-600 dark:bg-accent-700" :class="vertical ? 'w-full' : 'h-full'"
                    :style="`${vertical ? 'height' : 'width'}: ${100 * unscale(model)}%`" />
            </slot>
            <div data-pw="knob" class="term-knob cursor-grab
            absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5
            rounded-full shadow-sm border-2
            bg-ls-0 dark:bg-ds-900 
            border-ls-300 dark:border-ds-700
            group-active:border-accent-500 group-focus:border-accent-500
            dark:group-active:border-accent-600 dark:group-focus:border-accent-600"
                :class="{ 'is-vertical': vertical }"
                :style="vertical ? `left: 50%; top: ${100 - 100 * unscale(model)}%` : `top: 50%; left: ${100 * unscale(model)}%`" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { onMounted, useTemplateRef, watch, } from 'vue';
import { useMouseInElement, useMousePressed, watchPausable } from '@vueuse/core';

const model = defineModel<number>({ required: true });

const { min = 0, max = 1, size = "base", vertical } = defineProps<{
    min?: number,
    max?: number
    label?: string,
    // For sliders without a visible label
    ariaLabel?: string,
    size?: "base" | "lg",
    // As tall as the element around it, with the highest value at the top
    vertical?: boolean,
}>();

const root = useTemplateRef("root");

const { elementX: mouseX, elementY: mouseY, elementWidth: width, elementHeight: height } = useMouseInElement(root);
const { pressed } = useMousePressed({ target: root })
const { pause: endDrag, resume: beginDrag } = watchPausable([mouseX, mouseY], snapToCursor);

onMounted(endDrag);

watch(pressed, (down) => {
    if (down) {
        beginDrag();
    } else {
        endDrag();
    }
});

const sizes = {
    base: "h-1.5",
    lg: "h-3.5",
};

function scale(value: number) {
    return min + (max - min) * Math.max(0, Math.min(value, 1));
}

function unscale(value: number) {
    return (value - min) / (max - min);
}

function onKeyDown(event: KeyboardEvent) {
    switch (event.code) {
        case 'ArrowLeft':
        case 'ArrowDown':
            model.value = scale(unscale(model.value) - 0.02);
            event.preventDefault();
            break;
        case 'ArrowRight':
        case 'ArrowUp':
            model.value = scale(unscale(model.value) + 0.02);
            event.preventDefault();
            break;
    }
}

function snapToCursor() {
    model.value = scale(vertical ? 1 - mouseY.value / height.value : mouseX.value / width.value);
    root.value?.focus();
}
</script>
