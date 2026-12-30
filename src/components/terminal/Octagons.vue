<template>
    <pre class="art art-octagons overflow-hidden pointer-events-none leading-none" aria-hidden="true" v-text="drawOctagons(columns, rows)" />
</template>

<script setup lang="ts">
import { drawOctagons } from "@/ascii-art";

defineProps<{ columns: number, rows: number }>();
</script>
