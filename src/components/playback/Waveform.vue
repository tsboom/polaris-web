<template>
    <div ref="root" role="slider" tabindex="0" aria-label="Position in the song" aria-valuemin="0" :aria-valuemax="Math.round(duration)"
        :aria-valuenow="secondsPlayed" :aria-valuetext="`${formatDuration(secondsPlayed)} of ${formatDuration(Math.round(duration))}`"
        @keydown="onKeyDown" class="cursor-pointer relative touch:touch-none" :draggable="!isTouch" @click="seekToCursor"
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
        <canvas ref="playedWaveform" class="absolute w-full h-full"
            :style="`clip-path: xywh(0 0 ${progress * 100}% 100%)`" />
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
import { usePreferencesStore } from '@/stores/preferences';

const isTouch = useTouch();
const preferences = usePreferencesStore();

const props = defineProps<{
    path: string | undefined,
    duration: number,
    progress: number,
}>();

const emit = defineEmits<{
    "seek": [seconds: number],
}>();

const root = useTemplateRef("root");
const fullWaveform: Ref<HTMLCanvasElement | null> = useTemplateRef("fullWaveform");
const playedWaveform: Ref<HTMLCanvasElement | null> = useTemplateRef("playedWaveform");
const { width, height } = useElementSize(fullWaveform);
const { elementX: mouseX } = useMouseInElement(root);

const peaks: Ref<Peaks | null> = ref(null);
const loading = ref(false);
const debouncedLoading = refDebounced(loading, 50);

const { pause: endDrag, resume: beginDrag } = watchPausable(mouseX, seekToCursor);

onMounted(endDrag);

function onDragStart(event: DragEvent) {
    event.dataTransfer?.setDragImage(blankElement, 0, 0);
    beginDrag();
}

function seekToCursor() {
    emit("seek", props.duration * Math.max(0, Math.min(mouseX.value / width.value, 1)));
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
    }
}

// Bars as wide as a character, split into blocks
function drawColumns(context: CanvasRenderingContext2D, data: Peaks, w: number, h: number) {
    const columnWidth = 6;
    const blockHeight = 4;
    const numPeaks = Math.floor(data.length / 2);
    const numColumns = Math.floor(w / columnWidth);
    for (let column = 0; column < numColumns; column++) {
        const first = Math.floor(column / numColumns * numPeaks);
        const last = Math.max(first + 1, Math.floor((column + 1) / numColumns * numPeaks));
        let loudest = 0;
        for (let i = first; i < last; i++) {
            loudest = Math.max(loudest, Math.abs(data[2 * i] / 128 - 1), Math.abs(data[2 * i + 1] / 128 - 1));
        }
        const numBlocks = Math.max(1, Math.round(loudest * h / blockHeight));
        for (let block = 0; block < numBlocks; block++) {
            context.fillRect(column * columnWidth, h - (block + 1) * blockHeight + 1, columnWidth - 2, blockHeight - 1);
        }
    }
}

function draw(canvas: HTMLCanvasElement, color: string) {
    const w = width.value;
    const h = height.value;

    const context = canvas.getContext("2d", { alpha: true });
    if (!context) {
        return;
    }

    canvas.width = w;
    canvas.height = h;
    context.clearRect(0, 0, w, h);
    context.fillStyle = `rgb(${color})`;

    if (loading.value || !peaks.value) {
        context.fillRect(0, h / 2 - 2, w, 4);
        return;
    }

    let data = peaks.value;

    if (preferences.isTerminal) {
        drawColumns(context, data, w, h);
        return;
    }

    const numPeaks = Math.floor(data.length / 2);
    const read = (i: number) => data[i] / 128 - 1;
    const halfHeight = h / 2;

    context.beginPath();
    if (numPeaks > w) {
        let x = 0;
        let min = 1;
        let max = -1;

        // Downsample (expected codepath)
        for (let i = 0; i < numPeaks; i++) {
            if ((x / w) < (i / numPeaks)) {
                const y = halfHeight * (1 - max);
                const height = Math.max(1, halfHeight * Math.abs(max - min));
                context.rect(x, y, 1, height);
                min = 1;
                max = -1;
                x += 1;
            }
            min = Math.min(min, read(2 * i));
            max = Math.max(max, read(2 * i + 1));
        }

    } else {

        // Upsample (only for very short songs and/or very wide screens)
        for (let x = 0; x < w; x++) {
            const floatIndex = (x + 0.5) / w * (numPeaks - 1);
            const sampleLeft = Math.floor(floatIndex);
            const sampleRight = Math.ceil(floatIndex);
            const t = floatIndex - sampleLeft;
            const min = t * read(2 * sampleLeft) + (1 - t) * read(2 * sampleRight);
            const max = t * read(2 * sampleLeft + 1) + (1 - t) * read(2 * sampleRight + 1);
            const y = halfHeight * (1 - max);
            const height = Math.max(1, halfHeight * Math.abs(max - min));
            context.rect(x, y, 1, height);
        }

    }

    context.fill();
    context.closePath();

}
</script>
