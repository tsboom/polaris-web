<template>
    <!-- Sized by the space it is in. Small spaces have a simpler ghost, as the lines of the other would run together. -->
    <div v-if="isTerminal && showArt" class="missing-image w-full h-full flex items-center justify-center" aria-hidden="true"
        data-pw="missing-image">
        <pre v-for="(ghost, size) of ghosts" class="art art-ghost text-left leading-none" :class="`missing-image-${size}`"><span
            v-for="part of ghost" v-text="part" :class="{ 'art-ghost-face': GHOST_FACE.test(part) }" /></pre>
    </div>
    <Icon v-else :name="icon" data-pw="missing-image" />
</template>

<script setup lang="ts">
import { storeToRefs } from "pinia";

import { drawGhost, drawSmallGhost, GHOST_FACE } from "@/ascii-art";
import Icon from "@/components/basic/Icon.vue";
import { usePreferencesStore } from "@/stores/preferences";

defineProps<{
    // For themes without art
    icon: string,
}>();

const { isTerminal, showArt } = storeToRefs(usePreferencesStore());

const ghosts = {
    large: drawGhost(0).split(GHOST_FACE),
    small: drawSmallGhost().split(GHOST_FACE),
};
</script>
