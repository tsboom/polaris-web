<template>
    <div v-if="lines" class="art art-puffy flex flex-col items-center leading-none" aria-hidden="true">
        <div v-for="line of lines" class="flex">
            <pre v-for="letter of line" v-text="letter" />
        </div>
    </div>
    <BubbleText v-else :text="siteName.toLowerCase()" />
</template>

<script setup lang="ts">
import { drawPuffyLetters } from "@/bubble-letters";
import BubbleText from "@/components/terminal/BubbleText.vue";
import { siteName } from "@/site-name";

const lines = drawPuffyLetters(siteName);
</script>
