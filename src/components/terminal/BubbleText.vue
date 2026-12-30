<template>
    <pre class="art art-bubbles leading-none" aria-hidden="true" v-text="drawBubbles(text)" />
</template>

<script setup lang="ts">
import { drawBubbles } from "@/ascii-art";

defineProps<{ text: string }>();
</script>
