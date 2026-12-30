<template>
    <!-- Decoration, like the title bars of old computers. Screen readers get the name of the region instead. -->
    <div class="term-titlebar" :class="{ 'is-moving': moving, 'is-loading': loading }" aria-hidden="true" data-pw="title-bar">
        <div class="term-colors" :class="{ 'is-moving': moving }" />
        <div class="term-titlebar-stripes" />
        <span class="term-titlebar-box" data-pw="title-bar-state">
            <Icon :name="playing ? 'play_arrow' : 'pause'" real />
        </span>
        <span class="term-titlebar-lines" />
        <span v-if="loading" class="term-titlebar-text" v-text="`Loading ${meter}`" />
        <span v-else class="term-titlebar-text">Now playing</span>
        <span class="term-titlebar-lines" />
        <span class="term-titlebar-box">♪</span>
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

import Icon from "@/components/basic/Icon.vue";

const { progress } = defineProps<{
    // Not paused, but maybe still waiting for data
    playing: boolean,
    moving: boolean,
    loading: boolean,
    // From 0 to 1
    progress: number,
}>();

const WIDTH = 10;
const meter = computed(() => {
    const filled = Math.round(progress * WIDTH);
    return `[${"#".repeat(filled)}${"·".repeat(WIDTH - filled)}]`;
});
</script>
