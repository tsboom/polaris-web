<template>
    <!-- For small screens: press to mute, or hold for a slider -->
    <div ref="root" class="relative flex" @keydown.esc.stop="isOpen = false">
        <button ref="button" type="button" data-pw="volume-button" :aria-label="volume == 0 ? 'Unmute' : 'Mute'"
            title="Press to mute, hold to change the volume" @click="onClick" @contextmenu.prevent
            @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="onPointerUp" @pointercancel="onPointerUp"
            @keydown.up.prevent.stop="open(true)" @keydown.down.prevent.stop="open(true)"
            class="size-11 flex items-center justify-center touch-none select-none [-webkit-touch-callout:none]"
            :class="isOpen ? 'text-accent-600 dark:text-accent-400' : 'text-ls-900 dark:text-ds-200'">
            <Icon :name="icon" real />
        </button>
        <div v-if="isOpen" ref="popup" data-pw="volume-popup" class="absolute z-20 right-0 bottom-full mb-1 w-11 h-40 py-5 flex justify-center rounded-md shadow-lg
            border border-ls-300 dark:border-ds-700 bg-ls-0 dark:bg-ds-800">
            <Slider vertical aria-label="Volume" v-model="volume" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onScopeDispose, ref, useTemplateRef } from "vue";
import { onClickOutside } from "@vueuse/core";

import Icon from "@/components/basic/Icon.vue";
import Slider from "@/components/basic/Slider.vue";

const HOLD_DURATION = 350;

const volume = defineModel<number>({ required: true });
const emit = defineEmits<{ "toggleMute": [] }>();

const button = useTemplateRef("button");
const popup = useTemplateRef("popup");
const isOpen = ref(false);
const icon = computed(() => volume.value == 0 ? "volume_off" : volume.value < 0.5 ? "volume_down" : "volume_up");

let timer: ReturnType<typeof setTimeout> | undefined;
let wasHeld = false;
let pointerY = 0;
// Set while the finger that opened the slider is still down, which can then move it right away
let drag: { y: number, volume: number } | undefined;

function getSlider() {
    return popup.value?.querySelector<HTMLElement>('[role="slider"]');
}

async function open(focus: boolean) {
    isOpen.value = true;
    await nextTick();
    if (focus) {
        getSlider()?.focus();
    }
}

function onPointerDown(event: PointerEvent) {
    if (event.button != 0 || !event.isPrimary) {
        return;
    }
    button.value?.setPointerCapture(event.pointerId);
    wasHeld = false;
    pointerY = event.clientY;
    clearTimeout(timer);
    timer = setTimeout(() => {
        wasHeld = true;
        drag = { y: pointerY, volume: volume.value };
        open(false);
    }, HOLD_DURATION);
}

function onPointerMove(event: PointerEvent) {
    pointerY = event.clientY;
    const height = getSlider()?.clientHeight;
    if (drag && height) {
        volume.value = Math.max(0, Math.min(drag.volume + (drag.y - pointerY) / height, 1));
    }
}

function onPointerUp() {
    clearTimeout(timer);
    drag = undefined;
}

function onClick() {
    // Letting go after holding is also a click
    if (wasHeld) {
        wasHeld = false;
        return;
    }
    emit("toggleMute");
}

onClickOutside(useTemplateRef("root"), () => isOpen.value = false);
onScopeDispose(() => clearTimeout(timer));
</script>
