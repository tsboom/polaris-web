<template>
    <div ref="root" role="slider" tabindex="0" aria-label="Position in the song" aria-valuemin="0" :aria-valuemax="Math.round(duration)"
        :aria-valuenow="secondsPlayed" :aria-valuetext="`${formatDuration(secondsPlayed)} of ${formatDuration(Math.round(duration))}`"
        @keydown="onKeyDown" class="cursor-pointer relative touch:touch-none" :draggable="!isTouch" @click="onClick"
        @touchstart.passive="beginDrag" @touchend="endDrag" @touchcancel="endDrag" @dragstart="onDragStart"
        @dragend="endDrag">
        <!--
         Preferably, we would draw a single white waveform canvas. We would then
         use it as mask for two empty divs with colored backgrounds. However, this
         requires `mask-image: element(#myMaskID)` which is not well supported.
         See: 
            https://developer.mozilla.org/en-US/docs/Web/CSS/mask-image
            https://developer.mozilla.org/en-US/docs/Web/CSS/image
            https://developer.mozilla.org/en-US/docs/Web/CSS/element
         Until then, we simply draw two distinct pre-colored canvas.
        -->
        <canvas ref="fullWaveform" class="absolute w-full h-full"
            :style="`clip-path: xywh(${progress * 100} 0 100% 100%)`" />
        <canvas ref="playedWaveform" class="absolute w-full h-full" :class="{ invisible: preferences.isTerminal }"
            :style="`clip-path: xywh(0 0 ${progress * 100}% 100%)`" />
        <!-- The same colors as the title bar, only visible where the waveform is -->
        <div v-if="preferences.isTerminal && mask" class="absolute inset-0 overflow-hidden pointer-events-none" data-pw="waveform-colors"
            :style="{ clipPath: `inset(0 ${100 - progress * 100}% 0 0)`, maskImage: mask, WebkitMaskImage: mask, maskSize: '100% 100%', WebkitMaskSize: '100% 100%' }">
            <div class="term-colors" :class="{ 'is-moving': isPlaying }" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, Ref, useTemplateRef, watch } from 'vue';
import { refDebounced, useCssVar, useElementSize, useMouseInElement, watchPausable, watchThrottled } from '@vueuse/core';

import { Peaks } from '@/api/dto';
import { get_peaks } from '@/api/endpoints';
import { blankElement } from '@/dnd';
import { formatDuration } from '@/format';
import { useTouch } from '@/layout';
import { isPlaying } from '@/player-controls';
import { usePreferencesStore } from '@/stores/preferences';
import { computeWaveform } from '@/waveform';

const isTouch = useTouch();
const preferences = usePreferencesStore();

const props = defineProps<{
    path: string | undefined,
    duration: number,
    progress: number,
}>();

const emit = defineEmits<{
    // With the keyboard
    "seek": [seconds: number],
    // With a mouse or finger
    "select": [seconds: number],
}>();

const root = useTemplateRef("root");
const fullWaveform: Ref<HTMLCanvasElement | null> = useTemplateRef("fullWaveform");
const playedWaveform: Ref<HTMLCanvasElement | null> = useTemplateRef("playedWaveform");
const { width, height } = useElementSize(fullWaveform);
const { elementX: mouseX } = useMouseInElement(root);

const peaks: Ref<Peaks | null> = ref(null);
const loading = ref(false);
const mask = ref<string>();
const debouncedLoading = refDebounced(loading, 50);

const { pause: endDrag, resume: beginDrag } = watchPausable(mouseX, seekToCursor);

onMounted(endDrag);

function onDragStart(event: DragEvent) {
    event.dataTransfer?.setDragImage(blankElement, 0, 0);
    beginDrag();
}

function seekToCursor() {
    select(mouseX.value / width.value);
}

// The waveform may have moved since the last time the mouse did
function onClick(event: MouseEvent) {
    const { left, width } = root.value!.getBoundingClientRect();
    select((event.clientX - left) / width);
}

function select(progress: number) {
    if (props.path && !isNaN(progress)) {
        emit("select", props.duration * Math.max(0, Math.min(progress, 1)));
    }
}

const secondsPlayed = computed(() => Math.round(props.progress * props.duration));

function onKeyDown(event: KeyboardEvent) {
    const steps: { [code: string]: number } = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -30, PageUp: 30 };
    const step = steps[event.code];
    if (step && props.path) {
        event.preventDefault();
        emit("seek", Math.max(0, Math.min(props.progress * props.duration + step, props.duration)));
    }
}

watch(() => props.path, endDrag);

const playedColor = useCssVar(() => preferences.isTerminal ? "--accent-600" : preferences.polarity == "light" ? "--accent-600" : "--accent-800", null, { observe: true });
const unplayedColor = useCssVar(() => preferences.polarity == "light" ? "--surface-300" : "--surface-700", null, { observe: true });

watch(() => props.path, async () => {
    if (props.path) {
        loading.value = true;
        try {
            peaks.value = await get_peaks(props.path);
        } catch (e) {
            peaks.value = null;
        }
        loading.value = false;
    } else {
        loading.value = false;
        peaks.value = null;
    }
}, { immediate: true });

onMounted(redraw);

watchThrottled(
    [width, height, fullWaveform, playedWaveform, peaks, debouncedLoading, playedColor, unplayedColor, () => preferences.isTerminal],
    redraw,
    { throttle: 100 },
);

function redraw() {
    if (fullWaveform.value) {
        draw(fullWaveform.value, unplayedColor.value);
    }

    if (playedWaveform.value) {
        draw(playedWaveform.value, playedColor.value);
        const { width, height } = playedWaveform.value;
        mask.value = preferences.isTerminal && width && height ? `url(${playedWaveform.value.toDataURL()})` : undefined;
    }
}

function draw(canvas: HTMLCanvasElement, color: string) {
    const w = width.value;
    const h = height.value;

    const context = canvas.getContext("2d", { alpha: true });
    if (!context) {
        return;
    }

    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * pixelRatio);
    canvas.height = Math.round(h * pixelRatio);
    context.scale(pixelRatio, pixelRatio);
    context.fillStyle = `rgb(${color})`;

    if (loading.value || !peaks.value) {
        context.fillRect(0, h / 2 - 2, w, 4);
        return;
    }

    // Separate lines in terminal themes, and a solid shape in the others
    const spacing = preferences.isTerminal ? 4 : 1;
    const barWidth = preferences.isTerminal ? 3 : 1;
    const bars = computeWaveform(peaks.value, Math.floor((w + spacing - barWidth) / spacing));
    context.beginPath();
    bars.forEach((bar, index) => {
        const barHeight = Math.max(barWidth, bar * h);
        context.rect(index * spacing, (h - barHeight) / 2, barWidth, barHeight);
    });
    context.fill();
}
</script>
