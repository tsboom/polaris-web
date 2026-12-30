<template>
    <pre class="art art-ghost inline-block text-left leading-none" aria-hidden="true" :style="{ translate: `0 ${lift}em` }"><span
        v-for="part of parts" v-text="part" :class="{ 'art-ghost-face': GHOST_FACE.test(part) }" /></pre>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useDocumentVisibility, useIntervalFn } from "@vueuse/core";

import { drawGhost, GHOST_FACE } from "@/ascii-art";
import { usePreferencesStore } from "@/stores/preferences";

const { moving = false } = defineProps<{ moving?: boolean }>();

const preferences = usePreferencesStore();
const visibility = useDocumentVisibility();

const frame = ref(0);
const parts = computed(() => drawGhost(frame.value).split(GHOST_FACE));
// Floats up and down
const lift = computed(() => -0.4 * Math.sin(frame.value * Math.PI / 4));

const { pause, resume } = useIntervalFn(() => frame.value++, 280, { immediate: false });
watch(() => moving && preferences.canAnimate && visibility.value == "visible", isMoving => {
    isMoving ? resume() : pause();
}, { immediate: true });
</script>
