<template>
    <div class="term-header relative lg:mt-11 mb-4 lg:mb-8 shrink-0 border-ls-200 dark:border-ds-700 flex flex-col xl:flex-row short:flex-row gap-x-8 gap-y-4 xl:items-center short:items-center justify-between"
        :class="{ 'border-b': !$slots.jumbo, 'pb-3': !$slots.jumbo, 'mt-10 has-back': backTo }">
        <BackButton v-if="backTo" :fallback="backTo" />
        <div class="min-w-0 grow xl:grow-0 flex flex-col items-stretch gap-y-4 xl:flex-row xl:items-center short:flex-row short:items-center short:gap-x-8">
            <slot name="jumbo">
                <div class="min-w-0 flex items-center">
                    <h2 :title="title" :class="preferences.hasArt ? 'term-bubble line-clamp-2' : 'term-title whitespace-nowrap overflow-hidden text-ellipsis'" class="text-2xl lg:text-4xl text-ls-500 dark:text-ds-400">
                        {{ title }}
                    </h2>
                    <slot name="post-title" />
                </div>
            </slot>
            <SwitchText v-if="viewModes?.length"
                class="h-9 items-center xl:ml-6 xl:pl-6 xl:border-l border-ls-200 dark:border-ds-700" v-model="viewMode"
                :items="viewModes" />
        </div>
        <slot name="right" />
        <div v-if="caption?.length"
            class="hidden lg:flex xl:hidden border-l-8 border-ls-200 dark:border-ds-700 my-1 pl-2 h-7 items-center">
            <div v-text="caption" class="italic text-sm text-ls-400 dark:text-ds-500" />
        </div>
        <div v-if="actions?.length" class="flex flex-wrap xl:flex-nowrap short:flex-nowrap gap-2">
            <slot name="before-actions" />
            <Button v-for="action in actions" :label="action.label" :icon="action.icon" :disabled="action.disabled"
                @click="action.action" :size="$slots.jumbo ? 'lg' : 'base'"
                :severity="action.danger ? 'danger' : 'secondary'" :data-pw="action.testID" class="grow" />
        </div>
    </div>
</template>

<script setup lang="ts" generic="T">

import BackButton from '@/components/basic/BackButton.vue';
import Button from '@/components/basic/Button.vue';
import SwitchText from '@/components/basic/SwitchText.vue';

import { usePreferencesStore } from '@/stores/preferences';

export type PageAction = {
    label?: string,
    icon?: string,
    disabled?: boolean,
    danger?: boolean,
    testID?: string,
    action: () => void,
};

export type PageViewMode<T> = {
    label: string,
    value: T,
};

defineProps<{
	title: string,
    caption?: string,
    // Displays a back button, which leads to this URL when there is no previous page
    backTo?: string,
    actions?: PageAction[],
    viewModes?: PageViewMode<T>[],
}>();

const preferences = usePreferencesStore();

const viewMode = defineModel<T>("viewMode", { required: false, });

</script>
