<template>
    <div class="relative min-h-0">
        <LetterIndex :names="siblings.names" :rows="siblings.rows" :scroll-to-row="scrollTo" class="h-full" v-slot="{ hasLetters }">
        <div :list="visibleNodes" v-bind="containerProps" tabindex="0" role="tree" aria-label="Files" aria-multiselectable="true"
            :aria-activedescendant="focusedIndex >= 0 ? `${listId}-${focusedIndex}` : undefined" @keydown="onKeyDown" class="h-full" :class="{ '-mr-4': hasLetters }">
            <div v-bind="wrapperProps" ref="virtualList" tabindex="-1" class="outline-none min-w-fit touch:min-w-0">
                <VirtualTreeNode v-for="node in virtualNodes" :style="`height: ${itemHeight}px`" :node="node.data" role="treeitem"
                    :id="`${listId}-${node.index}`" :aria-level="node.data.depth + 1" :aria-selected="selectedKeys.has(node.data.key)"
                    :aria-expanded="node.data.leaf ? undefined : expandedKeys.has(node.data.key)" :aria-label="node.data.label"
                    tabindex="-1" @node-toggle="toggleNode" @click="onNodeClick($event, node.data)" @node-menu="onNodeRightClick($event, node.data)"
                    @contextmenu="onNodeRightClick($event, node.data)" @dblclick="onNodeDoubleClick($event, node.data)"
                    :draggable="!isTouch" @dragstart="onDragStart($event, node.data)" @drag="onDrag($event)"
                    @dragend="onDragEnd($event)" :expanded="expandedKeys.has(node.data.key)"
                    :striped="node.index % 2 == 1" :focused="focusedKey == node.data.key" :selected="selectedKeys.has(node.data.key)">
                </VirtualTreeNode>
            </div>
        </div>
        </LetterIndex>
        <div v-if="findQuery.length" class="absolute z-20 right-0 bottom-0" v-on-click-outside="clearFindQuery">
            <div class="relative text-ls-900 dark:text-ds-400">
                <label
                    class="absolute -top-2 left-2 rounded-sm bg-ls-50 dark:bg-ds-900 px-1 text-xs font-medium">Find</label>
                <input disabled type="text" :value="findQuery"
                    class="rounded-md dark:bg-ds-900 border-0 py-2 shadow-sm ring-2 ring-inset ring-accent-600"
                    :class="findQuery.length && !findMatch ? 'ring-red-600 text-red-900 dark:text-red-400' : ''" />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts" generic="T extends Node">
import { computed, ref, useTemplateRef, watch, useId } from 'vue';
import { useScroll, useVirtualList } from '@vueuse/core';
import { vOnClickOutside } from "@vueuse/components";

import LetterIndex from "@/components/basic/LetterIndex.vue";
import VirtualTreeNode from "@/components/basic/VirtualTreeNode.vue";
import { saveScrollState, useHistory } from '@/history';
import useMultiselect from '@/multiselect';
import { useTouch } from '@/layout';
import { usePreferencesStore } from '@/stores/preferences';

export interface Node {
    depth: number,
    key: string,
    label: string,
    icon?: string,
    leaf: boolean,
    loading?: boolean,
}

const isTouch = useTouch();
const itemHeight = ref(Math.round((isTouch.value ? 44 : 32) * usePreferencesStore().textScale));

const nodes = defineModel<T[]>({ required: true });

const props = defineProps<{ id?: string }>();

const emit = defineEmits<{
    "node-expand": [node: T],
    "node-double-click": [node: T],
    "node-right-click": [event: MouseEvent, node: T],
    "nodes-drag-start": [event: DragEvent, nodes: T[]],
    "nodes-drag": [event: DragEvent],
    "nodes-drag-end": [event: DragEvent],
    "nodes-restored": [],
}>();

const virtualList = useTemplateRef("virtualList");

const visibleKeys = computed(() => {
    let keys = new Set<string>();
    let collapseDepth = Number.POSITIVE_INFINITY;
    for (const node of nodes.value) {
        if (node.depth >= collapseDepth) {
            continue;
        }
        keys.add(node.key);
        if (!node.leaf && !expandedKeys.value.has(node.key)) {
            collapseDepth = node.depth + 1;
        } else {
            collapseDepth = Number.POSITIVE_INFINITY;
        }
    }
    return keys;
});

const visibleNodes = computed(() => {
    let visible = [];
    const keys = visibleKeys.value;
    for (const node of nodes.value) {
        if (keys.has(node.key)) {
            visible.push(node);
        }
    }
    return visible;
});

const expandedKeys = ref(new Set<string>());

const { clickItem: clickNode, focusedKey, multiselect, pivotKey, selectedKeys, selection, selectItem: selectNode } = useMultiselect<T>(
    visibleNodes,
    { onMove: snapScrolling },
);

defineExpose({ selection });

// Screen readers read the row with this position
const listId = useId();
const focusedIndex = computed(() => visibleNodes.value.findIndex(n => n.key == focusedKey.value));

const overscan = 1;
const { list: virtualNodes, containerProps, wrapperProps, scrollTo } = useVirtualList(visibleNodes, { itemHeight: itemHeight.value, overscan });
const viewport = computed(() => containerProps.ref.value);

// Letters are for the largest of the folders at the top of the screen, as each folder is
// sorted separately
const { y: scrollY } = useScroll(viewport);
const topRow = computed(() => Math.floor(scrollY.value / itemHeight.value));
const siblingsStart = computed(() => {
    const nodes = visibleNodes.value;
    if (!nodes.length) {
        return 0;
    }

    // First row of each folder that contains the top row, or that starts there
    const starts = [];
    let row = Math.min(topRow.value, nodes.length - 1);
    while (nodes[row + 1]?.depth > nodes[row].depth) {
        row += 1;
    }
    for (let i = row, depth = nodes[row].depth; i >= 0 && depth >= 0; i--) {
        if (i == 0 || nodes[i - 1].depth < depth) {
            starts.push(i);
            depth = i == 0 ? -1 : nodes[i - 1].depth;
        }
    }

    const sizes = starts.map(s => listSiblings(s).length);
    return starts[sizes.indexOf(Math.max(...sizes))];
});
const siblings = computed(() => {
    const rows = listSiblings(siblingsStart.value);
    return { rows, names: rows.map(r => visibleNodes.value[r].label) };
});

function listSiblings(start: number) {
    const nodes = visibleNodes.value;
    const rows = [];
    for (let i = start; i < nodes.length && nodes[i].depth >= nodes[start].depth; i++) {
        if (nodes[i].depth == nodes[start].depth) {
            rows.push(i);
        }
    }
    return rows;
}

const findQuery = ref("");
const findMatch = computed(() => {
    if (!findQuery.value.length) {
        return undefined;
    }
    let lowercaseQuery = findQuery.value.toLowerCase();
    const visible = visibleKeys.value;
    return nodes.value.find(n => visible.has(n.key) && n.label.toLowerCase().startsWith(lowercaseQuery));
});
watch(findMatch, () => {
    if (findMatch.value) {
        selectNode(findMatch.value);
        snapScrolling();
    }
});

function clearFindQuery() {
    findQuery.value = "";
}

function toggleNode(node: T) {
    const key = node.key;

    if (expandedKeys.value.has(key)) {
        expandedKeys.value.delete(key);
    } else {
        expandedKeys.value.add(key);
        emit('node-expand', node);
    }

    virtualList.value?.focus();
}

function onNodeClick(event: MouseEvent, node: T) {
    clickNode(event, node);
    if (isTouch.value) {
        activateNode(node);
    }
}

function onNodeDoubleClick(event: MouseEvent, node: T) {
    if (!isTouch.value) {
        activateNode(node);
    }
}

function activateNode(node: T) {
    if (!node.leaf) {
        toggleNode(node);
    }
    emit("node-double-click", node);
}

function onNodeRightClick(event: MouseEvent, node: T) {
    if (!selectedKeys.value.has(node.key)) {
        selectNode(node);
    }
    emit("node-right-click", event, node);
}

function onDragStart(event: DragEvent, node: T) {
    if (!selectedKeys.value.has(node.key)) {
        selectNode(node);
    }
    emit('nodes-drag-start', event, selection.value);
}

function onDrag(event: DragEvent) {
    emit('nodes-drag', event);
}

function onDragEnd(event: DragEvent) {
    emit('nodes-drag-end', event);
}

function onKeyDown(event: KeyboardEvent) {

    const isPrintable = event.key.length == 1 && !event.ctrlKey;
    if (isPrintable) {
        findQuery.value += event.key;
        event.preventDefault();
        return;
    }

    if (event.code != "Escape" || !findQuery.value.length) {
        multiselect.onKeyDown(event);
    }

    let preserveFindQuery = false;
    switch (event.code) {
        case 'AltLeft':
        case 'AltRight':
            preserveFindQuery = true;
            break;
        case 'ArrowLeft':
            moveLeft(event);
            event.preventDefault();
            break;
        case 'ArrowRight':
            moveRight(event);
            event.preventDefault();
            break;
        case 'Backspace':
            findQuery.value = findQuery.value.slice(0, -1);
            preserveFindQuery = true;
            event.preventDefault();
            break;
        case 'ControlLeft':
        case 'ControlRight':
            preserveFindQuery = true;
            break;
        case 'Enter':
            if (findQuery.value.length) {
                event.stopImmediatePropagation();
            }
            event.preventDefault();
            break;
        case 'ShiftLeft':
        case 'ShiftRight':
            preserveFindQuery = true;
            break;
        default:
            break;
    }

    if (!preserveFindQuery) {
        findQuery.value = "";
    }
}

function moveLeft(event: KeyboardEvent) {
    const focusedIndex = visibleNodes.value.findIndex(n => n.key == focusedKey.value);
    if (focusedIndex < 0) {
        return;
    }

    const focusedNode = visibleNodes.value[focusedIndex];

    if (!focusedNode.leaf && expandedKeys.value.has(focusedNode.key)) {
        toggleNode(focusedNode);
    } else {
        for (let i = focusedIndex - 1; i >= 0; i--) {
            const priorNode = visibleNodes.value[i];
            if (priorNode.depth < focusedNode.depth) {
                selectNode(priorNode);
                snapScrolling();
                break;
            }
        }
    }
}

function moveRight(event: KeyboardEvent) {
    const focusedNode = visibleNodes.value.find(n => n.key == focusedKey.value);
    if (!focusedNode) {
        return;
    }

    if (focusedNode.leaf || focusedNode.loading) {
        return;
    } else if (expandedKeys.value.has(focusedNode.key)) {
        multiselect.move(event, 1);
    } else {
        toggleNode(focusedNode);
    }
}

function snapScrolling() {
    const focusedIndex = visibleNodes.value.findIndex(n => n.key == focusedKey.value);
    if (focusedIndex < 0) {
        return;
    }

    const padding = 4 + overscan;
    const nodes = virtualNodes.value;
    const first = nodes[0].index;
    const last = nodes[nodes.length - 1].index;

    if (focusedIndex <= first + padding) {
        scrollTo(Math.max(0, focusedIndex - padding));
    } else if (focusedIndex >= last - padding) {
        scrollTo(focusedIndex - (last - first) + padding);
    }
}

if (useHistory(`virtual-tree-${props.id || 'default'}`, [nodes, expandedKeys, selectedKeys, focusedKey, pivotKey, saveScrollState(viewport)])) {
    emit('nodes-restored');
}

</script>
