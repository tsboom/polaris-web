<template>
    <pre class="art art-ghost inline-block text-left leading-none" aria-hidden="true" :data-eyes="eyes" :style="{ translate: `0 ${lift}em` }"><span
        v-for="part of parts" v-text="part" :class="{ 'art-ghost-face': GHOST_FACE.test(part) }" /></pre>
</template>

<script setup lang="ts">
import { computed } from "vue";

import { drawGhost, GHOST_FACE } from "@/ascii-art";
import { useGhostMotion } from "@/ghost-motion";

const { moving = false, idle = true } = defineProps<{
    // Dances to the current song
    moving?: boolean,
    // Blinks now and then while it isn't dancing
    idle?: boolean,
}>();

const { frame, lift, eyes } = useGhostMotion(() => moving, () => idle);
const parts = computed(() => drawGhost(frame.value, eyes.value).split(GHOST_FACE));
</script>
