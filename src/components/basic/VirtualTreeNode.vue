<template>
    <div data-pw="node" tabindex="0"
        class="group flex items-center px-2 py-1 min-w-fit touch:min-w-0 touch:pr-0 rounded-sm cursor-pointer hover:bg-ls-100 dark:hover:bg-ds-800"
        :class="rootClass" :style="rootStyle">
        <button type="button" @mousedown.prevent @click.stop="toggle" data-pw="toggle" class="size-7 pt-1 shrink-0 "
            :class="{ invisible: node.leaf }" tabindex="-1">
            <Spinner v-if="node.loading" class="mb-1 ml-1 mr-3" />
            <span v-else :class="iconClass" class="material-icons-round -mt-0.5">
                {{ expanded ? "expand_more" : "chevron_right" }}
            </span>
        </button>
        <span v-text="node.icon" :class="iconClass" class="material-icons-round mr-2" />
        <span v-text="props.node.label" :title="props.node.label" class="text-nowrap touch:grow touch:min-w-0 touch:whitespace-normal touch:line-clamp-2 touch:text-sm touch:leading-4 touch:[overflow-wrap:anywhere]" />
        <MenuButton v-if="isTouch" class="touch:h-10" @click.stop="emit('node-menu', $event)" />
    </div>
</template>

<script setup lang="ts" generic="T extends Node">
import { computed, StyleValue } from 'vue';

import Spinner from '@/components/basic/Spinner.vue';
import MenuButton from '@/components/basic/MenuButton.vue';
import { useTouch } from '@/layout';
import { Node } from "@/components/basic/VirtualTree.vue";

const props = defineProps<{
    node: T,
    expanded: boolean,
    selected: boolean,
    focused: boolean,
}>();

const emit = defineEmits<{
    'node-toggle': [node: T],
    'node-menu': [event: MouseEvent],
}>();

const isTouch = useTouch();

function toggle() {
    emit('node-toggle', props.node);
}

const rootClass = computed(() => {
    return [
        props.selected ? "!bg-accent-100 text-accent-700 dark:!bg-accent-900 dark:text-accent-200" : "text-ls-700 dark:text-ds-300 dark:hover:text-ds-200",
        props.focused ? "outline-1 -outline-offset-2 outline-dotted outline-accent-500" : "",
    ];
});

const iconClass = computed(() => {
    return [
        props.selected ? "text-accent-700 dark:text-accent-300" : "text-ls-400 dark:text-ds-500 dark:group-hover:text-ds-400",
    ];
});

const rootStyle = computed((): StyleValue => {
    return {
        "margin-left": `${16 * props.node.depth}px`,
    }
});

</script>