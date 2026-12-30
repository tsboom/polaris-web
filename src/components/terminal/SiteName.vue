<template>
    <div v-if="drawing" class="art art-name w-fit leading-none" aria-hidden="true"
        :class="narrow ? 'text-[0.4375rem]' : 'text-[0.375rem] min-[380px]:text-[0.5rem] sm:text-[0.625rem]'">
        <pre v-text="drawing" />
        <pre v-text="drawing" />
    </div>
    <span v-else class="term-bubble inline-block whitespace-nowrap" :class="narrow ? 'text-[1.75rem]' : 'text-4xl sm:text-6xl'"
        aria-hidden="true" v-text="siteName.toLowerCase()" />
</template>

<script setup lang="ts">
import { computed } from "vue";

import { drawBubbleLetters } from "@/bubble-letters";
import { siteName } from "@/site-name";

const { narrow = false } = defineProps<{ narrow?: boolean }>();

const drawing = computed(() => drawBubbleLetters(siteName, narrow));
</script>
