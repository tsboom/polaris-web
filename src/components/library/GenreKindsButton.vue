<!-- Shows how many kinds a genre has. Needed on touch screens and with a keyboard, as a mouse opens these by pointing at the genre. -->
<template>
    <button type="button" :aria-expanded="isOpen" :aria-label="`Kinds of ${genre}`" data-pw="genre-kinds"
        class="px-1.5 touch:px-2.5 self-stretch rounded-md text-[0.6875rem] touch:text-xs text-ls-500 dark:text-ds-400 ring-1 ring-inset
            ring-ls-200 dark:ring-white/10 hover:bg-ls-100 hover:dark:bg-ds-700
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600" v-text="isOpen ? '−' : `+${count}`" />
</template>

<script setup lang="ts">
defineProps<{
    genre: string,
    count: number,
    isOpen: boolean,
}>();
</script>
