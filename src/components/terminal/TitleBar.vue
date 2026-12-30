<template>
    <!-- Decoration, like the title bars of old computers. Screen readers get the name of the region instead. -->
    <div class="term-titlebar" :class="{ 'is-moving': moving, 'is-loading': loading }" aria-hidden="true" data-pw="title-bar">
        <div class="term-colors" :class="{ 'is-moving': moving }" />
        <div class="term-titlebar-stripes" />
        <span class="term-titlebar-box">≡</span>
        <span class="term-titlebar-lines" />
        <span v-if="loading" class="term-titlebar-text" v-text="`Loading ${meter}`" />
        <span v-else class="term-titlebar-text"><span v-for="(letter, index) of 'Now playing'" v-text="letter"
                :style="{ animationDelay: `${index * 0.09}s` }" /></span>
        <span class="term-titlebar-lines" />
        <span class="term-titlebar-box">♪</span>
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

const { progress } = defineProps<{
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
