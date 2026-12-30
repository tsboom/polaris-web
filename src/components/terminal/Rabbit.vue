<template>
    <pre class="art art-rabbit inline-block text-left leading-none" aria-hidden="true"><span v-for="part of parts"
        v-text="part" :class="{ 'art-rabbit-pink': RABBIT_PINK.test(part) }" /></pre>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useDocumentVisibility, useIntervalFn } from "@vueuse/core";

import { drawRabbit, RABBIT_PINK } from "@/ascii-art";
import { usePreferencesStore } from "@/stores/preferences";

const { moving = false, headOnly = false } = defineProps<{
    moving?: boolean,
    headOnly?: boolean,
}>();

const preferences = usePreferencesStore();
const visibility = useDocumentVisibility();

const frame = ref(0);
const parts = computed(() => drawRabbit(frame.value, headOnly).split(RABBIT_PINK));

// Slow enough to stay in the background: the ears take about five seconds to sway
const { pause, resume } = useIntervalFn(() => frame.value++, 240, { immediate: false });
watch(() => moving && preferences.canAnimate && visibility.value == "visible", isMoving => {
    isMoving ? resume() : pause();
}, { immediate: true });
</script>
