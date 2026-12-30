<template>
    <span v-if="total != undefined" v-text="text" data-pw="list-total"
        class="ml-3 shrink-0 self-end pb-0.5 lg:pb-1 text-sm whitespace-nowrap text-ls-500 dark:text-ds-400" />
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
    total?: number,
    // When only some are listed
    shown?: number,
}>();

const text = computed(() => {
    const { shown, total } = props;
    if (shown == undefined || shown == total) {
        return `${total?.toLocaleString()} total`;
    }
    return `${shown.toLocaleString()} of ${total?.toLocaleString()}`;
});
</script>
