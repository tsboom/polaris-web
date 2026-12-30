<!-- Genres in rows of tables, as separate tags on up to two lines -->
<template>
    <div class="flex flex-wrap items-center gap-x-1 gap-y-0.5 overflow-hidden whitespace-nowrap max-h-[1.875rem]">
        <span v-for="genre of genres" :key="genre" v-link @click.stop="router.push(makeGenreURL(genre))" @dblclick.stop data-pw="genre-tag"
            class="max-w-full truncate cursor-pointer rounded px-1 text-[0.625rem] leading-[0.875rem] ring-1 ring-inset ring-ls-300 dark:ring-white/15
                hover:text-accent-600 dark:hover:text-accent-500" v-text="isGuess ? `${genre}?` : genre" />
    </div>
</template>

<script setup lang="ts">
import { useRouter } from "vue-router";

import { vLink } from "@/link";
import { makeGenreURL } from "@/router";

defineProps<{
    genres: string[],
    isGuess?: boolean,
}>();

const router = useRouter();
</script>
