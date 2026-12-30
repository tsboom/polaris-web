<template>
    <div class="term-header relative lg:mt-11 mb-4 lg:mb-8 shrink-0 border-ls-200 dark:border-ds-700 flex flex-col xl:flex-row short:flex-row gap-x-8 gap-y-4 xl:items-center short:items-center justify-between"
        :class="{ 'border-b': !$slots.jumbo, 'pb-3': !$slots.jumbo, 'mt-10 has-back': backTo, 'short:pr-28': hasCorner && !backTo }">
        <BackButton v-if="backTo" :fallback="backTo" />
        <MobileCorner :class="backTo ? '-top-11' : '-top-0.5'" />
        <div class="min-w-0 grow xl:grow-0 flex flex-col items-stretch gap-y-4 xl:flex-row xl:items-center short:flex-row short:items-center short:gap-x-8">
            <slot name="jumbo">
                <div class="min-w-0 max-w-full flex items-center" :class="{ 'pr-28': hasCorner && !backTo, 'short:!pr-0': hasCorner, 'flex-wrap gap-x-3 gap-y-2': wrap }">
                    <h2 :title="title" class="term-title whitespace-nowrap overflow-hidden text-ellipsis text-2xl lg:text-4xl font-bold text-ls-500 dark:text-ds-400">
                        {{ title }}
                    </h2>
                    <slot name="post-title" />
                </div>
            </slot>
            <MobileListeners class="-mt-2 self-start short:mt-0 short:self-center" />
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
import { computed } from 'vue';

import BackButton from '@/components/basic/BackButton.vue';
import Button from '@/components/basic/Button.vue';
import SwitchText from '@/components/basic/SwitchText.vue';
import MobileCorner from '@/components/terminal/MobileCorner.vue';
import MobileListeners from '@/components/terminal/MobileListeners.vue';
import { useMobileLayout } from '@/layout';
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
    // Moves what comes after the title to the next line when there is no room
    wrap?: boolean,
    // Displays a back button, which leads to this URL when there is no previous page
    backTo?: string,
    actions?: PageAction[],
    viewModes?: PageViewMode<T>[],
}>();

const isMobile = useMobileLayout();
const preferences = usePreferencesStore();
// Needs some space next to the title
const hasCorner = computed(() => isMobile.value && preferences.isTerminal);

const viewMode = defineModel<T>("viewMode", { required: false, });

</script>
