<template>
    <!-- Sized by the space it is in. Small spaces are an empty box, as the lines of the ghost would run together. -->
    <div v-if="isTerminal && showArt" class="missing-image relative w-full h-full flex items-center justify-center" aria-hidden="true"
        data-pw="missing-image">
        <div class="missing-image-box absolute inset-0" />
        <pre class="art art-ghost text-left leading-none"><span
            v-for="part of ghost" v-text="part" :class="{ 'art-ghost-face': GHOST_FACE.test(part) }" /></pre>
    </div>
    <Icon v-else :name="icon" data-pw="missing-image" />
</template>

<script setup lang="ts">
import { storeToRefs } from "pinia";

import { drawGhost, GHOST_FACE } from "@/ascii-art";
import Icon from "@/components/basic/Icon.vue";
import { usePreferencesStore } from "@/stores/preferences";

defineProps<{
    // For themes without art
    icon: string,
}>();

const { isTerminal, showArt } = storeToRefs(usePreferencesStore());

const ghost = drawGhost(0).split(GHOST_FACE);
</script>
