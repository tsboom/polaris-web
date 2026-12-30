<template>
    <button type="button" @click="props.action" :aria-label="props.label" :title="props.label"
        :aria-current="props.current ? 'page' : undefined" :class="[
        props.current ? 'bg-accent-600 dark:bg-accent-700 text-ls-0 dark:text-ds-0'
            : 'text-ls-600 hover:bg-ls-50 hover:text-accent-600 dark:text-ds-400 dark:hover:bg-ds-800 dark:hover:text-ds-300'
        , 'nav-item w-full text-left cursor-pointer group flex gap-x-3 rounded-md p-2 text-sm font-semibold leading-6']">
        <Icon real :name="props.icon"
            :class="[props.current ? '' : 'text-ls-400 group-hover:text-accent-600 dark:group-hover:text-ds-300']" />
        <span class="nav-label hidden 3xl:inline">{{ props.label }}</span>
        <kbd v-if="props.shortcut" class="term-key ml-auto" aria-hidden="true" v-text="props.shortcut" />
    </button>
</template>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
const props = defineProps<{
    label: string,
    icon: string,
    current?: boolean,
    shortcut?: number,
    action: () => void,
}>();
</script>