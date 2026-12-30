<template>
    <!-- Like the title bars of old computers. Mostly decoration: screen readers get the name of the region instead. -->
    <div class="term-titlebar" :class="{ 'is-moving': moving, 'is-loading': loading, 'is-full': size == 'full', 'is-mini': size == 'mini' }" :aria-hidden="size == 'bar'" data-pw="title-bar"
        @click="size == 'mini' && emit('open')">
        <div class="term-colors" :class="{ 'is-moving': moving }" />
        <div class="term-titlebar-stripes" />
        <button v-if="size == 'full'" type="button" class="term-titlebar-box" title="Hide player" aria-label="Hide player"
            data-pw="close-player" @click="emit('close')">
            <Icon name="expand_more" real />
        </button>
        <!-- The whole bar can be tapped -->
        <button v-else-if="size == 'mini'" type="button" class="term-titlebar-box" title="Show player" aria-label="Show player"
            data-pw="expand-player">
            <Icon name="expand_less" real />
        </button>
        <span class="term-titlebar-lines" />
        <span class="term-titlebar-text" aria-hidden="true">
            <Icon :name="playing ? 'play_arrow' : 'pause'" real data-pw="title-bar-state" />
            <span v-text="loading ? `Loading ${meter}` : 'Now playing'" />
        </span>
        <span class="term-titlebar-lines" />
        <button v-if="size == 'full'" type="button" class="term-titlebar-box" title="Show playlist" aria-label="Show playlist"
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
    // Small screens have buttons in it, to open a player that fills the screen and to close it again
    size: "bar" | "mini" | "full",
}>();

const emit = defineEmits<{
    close: [],
    open: [],
    openPlaylist: [],
}>();

const WIDTH = 10;
const meter = computed(() => {
    const filled = Math.round(progress * WIDTH);
    return `[${"#".repeat(filled)}${"·".repeat(WIDTH - filled)}]`;
});
</script>
