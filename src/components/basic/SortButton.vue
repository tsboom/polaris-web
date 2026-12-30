<template>
    <button type="button" @click="sort = toggleSort(sort, sortKey)" :data-pw="`sort-${sortKey}`"
        :title="`Sort by ${label.toLowerCase()}`" class="max-w-full inline-flex items-center rounded-sm
            hover:text-accent-600 dark:hover:text-accent-500
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600" :class="[
                alignRight ? 'flex-row-reverse' : '',
                sort.key == sortKey ? 'text-ls-900 dark:text-ds-0' : '',
            ]">
        <span v-text="label" />
        <Icon :name="sort.descending ? 'arrow_downward' : 'arrow_upward'" v-if="sort.key == sortKey" class="!text-sm !leading-none" />
    </button>
</template>

<script setup lang="ts" generic="K extends string">
import Icon from "@/components/basic/Icon.vue";
import { SortState, toggleSort } from '@/sort';

defineProps<{
    label: string,
    sortKey: K,
    alignRight?: boolean,
}>();

const sort = defineModel<SortState<K>>({ required: true });
</script>
