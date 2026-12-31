<template>
    <svg v-if="drawing" class="art-name" aria-hidden="true" data-pw="site-name" :viewBox="`0 0 ${drawing.width} ${drawing.height}`">
        <path :d="drawing.path" fill="currentColor" />
    </svg>
    <span v-else class="term-title text-lg" aria-hidden="true" v-text="siteName.toLowerCase()" />
</template>

<script setup lang="ts">
import { computed } from "vue";

import { drawBlockLetters, traceBlocks } from "@/block-letters";
import { siteName } from "@/site-name";

const { narrow = false } = defineProps<{ narrow?: boolean }>();

const drawing = computed(() => {
    const rows = drawBlockLetters(siteName, narrow);
    return rows && traceBlocks(rows);
});
</script>
