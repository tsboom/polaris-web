<template>
    <span class="term-bubble inline-block whitespace-nowrap" aria-hidden="true" v-text="siteName.toLowerCase()" />
</template>

<script setup lang="ts">
import { siteName } from "@/site-name";
</script>
