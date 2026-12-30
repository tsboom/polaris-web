<template>
    <!-- Stands in for a right click on touch screens -->
    <button type="button" data-pw="row-menu" aria-label="More options" aria-haspopup="menu" @dblclick.stop
        class="w-11 h-full shrink-0 flex items-center justify-center text-ls-500 dark:text-ds-400">
        <Icon name="more_vert" />
    </button>
</template>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
</script>
