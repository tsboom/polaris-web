<template>
    <svg class="art shrink-0" aria-hidden="true" shape-rendering="crispEdges" :width="SPRITE_WIDTH * pixelSize"
        :height="SPRITE_HEIGHT * pixelSize" :viewBox="`0 0 ${SPRITE_WIDTH} ${SPRITE_HEIGHT}`">
        <path v-for="{ color, path } of paths" :key="color" :fill="color" :d="path" />
    </svg>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useDocumentVisibility, useIntervalFn } from "@vueuse/core";

import { drawRabbit, SPRITE_HEIGHT, SPRITE_WIDTH } from "@/rabbit-sprite";
import { usePreferencesStore } from "@/stores/preferences";

const { moving = false, pixelSize = 2 } = defineProps<{
    moving?: boolean,
    // Whole numbers keep the pixels square, and so do halves on sharp screens
    pixelSize?: number,
}>();

const preferences = usePreferencesStore();
const visibility = useDocumentVisibility();

const frame = ref(0);
const paths = computed(() => drawRabbit(frame.value));

// A dance step takes about two seconds. Stops where it is.
const { pause, resume } = useIntervalFn(() => frame.value++, 160, { immediate: false });
watch(() => moving && preferences.canAnimate && visibility.value == "visible", isMoving => {
    isMoving ? resume() : pause();
}, { immediate: true });
</script>
