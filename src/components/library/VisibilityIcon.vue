<template>
    <Icon :name="isPublic ? 'public' : 'lock'" class="!leading-none align-middle text-ls-400 dark:text-ds-500" role="img"
        :aria-label="isPublic ? 'Public' : 'Private'"
        :title="isPublic ? 'Public playlist, visible to all users' : 'Private playlist, only visible to you'"
        data-pw="playlist-visibility" />
</template>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
defineProps<{ isPublic: boolean }>();
</script>
