<template>
    <!-- Like the title bars of old computers. Mostly decoration: screen readers get the name of the region instead. -->
    <div class="term-titlebar" :class="{ 'is-moving': moving, 'is-loading': loading, 'is-full': full }" :aria-hidden="!full" data-pw="title-bar">
        <div class="term-colors" :class="{ 'is-moving': moving }" />
        <div class="term-titlebar-stripes" />
        <span class="term-titlebar-box" aria-hidden="true" data-pw="title-bar-state">
            <Icon :name="playing ? 'play_arrow' : 'pause'" real />
        </span>
        <button v-if="full" type="button" class="term-titlebar-box" title="Hide player" aria-label="Hide player"
            data-pw="close-player" @click="emit('close')">
            <Icon name="expand_more" real />
        </button>
        <span class="term-titlebar-lines" />
        <span v-if="loading" class="term-titlebar-text" aria-hidden="true" v-text="`Loading ${meter}`" />
        <span v-else class="term-titlebar-text" aria-hidden="true">Now playing</span>
        <span class="term-titlebar-lines" />
        <button v-if="full" type="button" class="term-titlebar-box" title="Show playlist" aria-label="Show playlist"
            data-pw="open-queue" @click="emit('openPlaylist')">
            <Icon name="queue_music" real />
        </button>
        <span v-else class="term-titlebar-box">♪</span>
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
    // On small screens, where the player fills the screen and this has buttons
    full?: boolean,
}>();

const emit = defineEmits<{
    close: [],
    openPlaylist: [],
}>();

const WIDTH = 10;
const meter = computed(() => {
    const filled = Math.round(progress * WIDTH);
    return `[${"#".repeat(filled)}${"·".repeat(WIDTH - filled)}]`;
});
</script>
