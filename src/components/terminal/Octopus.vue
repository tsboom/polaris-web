<template>
    <div class="art inline-block text-left leading-none" aria-hidden="true">
        <pre class="art-octopus-head" v-text="octopus.head.join('\n')" />
        <pre class="art-octopus-tentacles" v-text="octopus.tentacles.join('\n')" />
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useDocumentVisibility, useIntervalFn } from "@vueuse/core";

import { drawOctopus } from "@/ascii-art";
import { usePreferencesStore } from "@/stores/preferences";

const { swaying = false, tentacleRows = 6 } = defineProps<{
    swaying?: boolean,
    tentacleRows?: number,
}>();

const preferences = usePreferencesStore();
const visibility = useDocumentVisibility();

const phase = ref(0);
const octopus = computed(() => drawOctopus(phase.value, tentacleRows));

// Slow enough to stay in the background: a sway takes about five seconds
const { pause, resume } = useIntervalFn(() => phase.value += 0.3, 240, { immediate: false });
watch(() => swaying && preferences.canAnimate && visibility.value == "visible", isMoving => {
    isMoving ? resume() : pause();
}, { immediate: true });
</script>
