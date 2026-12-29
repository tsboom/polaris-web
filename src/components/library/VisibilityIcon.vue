<template>
    <span class="material-icons-round !leading-none align-middle text-ls-400 dark:text-ds-500" role="img"
        :aria-label="isPublic ? 'Public' : 'Private'"
        :title="isPublic ? 'Public playlist, visible to all users' : 'Private playlist, only visible to you'"
        data-pw="playlist-visibility" v-text="isPublic ? 'public' : 'lock'" />
</template>

<script setup lang="ts">
defineProps<{ isPublic: boolean }>();
</script>
