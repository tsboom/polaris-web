<template>
    <div v-bind="containerProps" tabindex="0" role="listbox" aria-label="Songs" aria-multiselectable="true"
        :aria-activedescendant="focusedIndex >= 0 ? `${listId}-${focusedIndex}` : undefined" @keydown="onKeyDown" class="-mx-4 px-4">
        <div v-bind="wrapperProps">
            <Draggable v-for="item in virtualItems" :key="item.index" role="option" :id="`${listId}-${item.index}`"
                :aria-selected="selectedKeys.has(item.data.key)" :aria-posinset="item.index + 1" :aria-setsize="items.length" :allow-pointer-events-inside="true"
                @draggable-start="onDragStart($event, item.data.key)"
                :make-payload="() => new DndPayloadPaths(selection.map(s => s.key))" :style="`height: ${getItemHeight(item.index)}px`"
                @click="(e: MouseEvent) => onSongClicked(e, item.data)" @dblclick="!isTouch && playSong(item.data.key)"
                @contextmenu="(e: MouseEvent) => onSongRightClicked(e, item.data.key)">
                <!-- The menu button is on top of the row, so that the color of the row spans the entire width -->
                <div class="relative h-full flex items-center" :class="{ '[&>:first-child]:pr-11': isTouch }">
                <slot :path="item.data.key" :index="item.index + +!!invertStripes"
                    :selected="selectedKeys.has(item.data.key)" :focused="focusedKey == item.data.key">
                    <SongListRow :path="item.data.key" :index="item.index + +!!invertStripes" :compact="compact"
                        :selected="selectedKeys.has(item.data.key)" :focused="focusedKey == item.data.key" :show-bpm="showBpm" :show-comment="showComment" />
                </slot>
                <MenuButton v-if="isTouch" class="absolute right-0 inset-y-0" @click.stop="onSongRightClicked($event, item.data.key)" />
                </div>
                <template #drag-preview="{ payload }">
                    <div class="flex items-center gap-2">
                        <Icon name="audiotrack" />
                        <span v-text="payload?.getDescription()" />
                    </div>
                </template>
            </Draggable>
        </div>
        <ContextMenu ref="contextMenu" :items="contextMenuItems" />
    </div>
</template>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
import { computed, nextTick, onMounted, useTemplateRef, watch, useId } from 'vue';
import { useElementSize, useScroll, useVirtualList } from '@vueuse/core';
import { useRouter } from 'vue-router';

import { DndPayloadPaths } from '@/dnd';
import useMultiselect from '@/multiselect';
import ContextMenu, { ContextMenuItem } from '@/components/basic/ContextMenu.vue';
import Draggable from '@/components/basic/Draggable.vue';
import MenuButton from '@/components/basic/MenuButton.vue';
import SongListRow from '@/components/SongListRow.vue';
import { saveScrollState, useHistory } from '@/history';
import { getSongHeight, useTouch } from '@/layout';
import { usePlaybackStore } from '@/stores/playback';
import { useSongsStore } from '@/stores/songs';
import { makeAlbumURLFromSongPaths, makeSongURL } from '@/router';

const playback = usePlaybackStore();
const router = useRouter();
const songs = useSongsStore();

const props = defineProps<{
    showBpm?: boolean,
    showComment?: boolean,
    compact: boolean,
    invertStripes?: boolean,
    // For rows which don't all have the same height
    getRowHeight?: (path: string) => number,
}>();

const paths = defineModel<string[]>({ required: true });

const items = computed(() => paths.value.map(p => ({ key: p })));


const isTouch = useTouch();
const itemHeight = computed(() => getSongHeight(props.compact, isTouch.value));

function getItemHeight(index: number) {
    const path = paths.value[index];
    return Math.max((path != undefined && props.getRowHeight?.(path)) || 0, props.getRowHeight && !isTouch.value ? 0 : itemHeight.value) || itemHeight.value;
}

const overscan = 1;
const { list: virtualItems, containerProps, wrapperProps, scrollTo } = useVirtualList(items, { itemHeight: getItemHeight, overscan });
const viewport = computed(() => containerProps.ref.value);
const { y: scrollY } = useScroll(viewport);
const { height: viewportHeight } = useElementSize(viewport);

const { clickItem, focusedKey, multiselect, pivotKey, selectedKeys, selectItem, selection } = useMultiselect(
    items,
    { onMove: snapScrolling }
);

// Screen readers read the row with this position
const listId = useId();
const focusedIndex = computed(() => items.value.findIndex(i => i.key == focusedKey.value));

// Otherwise, only scrolling or resizing the list counts how many rows fit on the screen
const totalHeight = computed(() => items.value.reduce((sum, _, index) => sum + getItemHeight(index), 0));
watch(totalHeight, () => containerProps.onScroll(), { flush: "post" });

watch(itemHeight, (to, from) => {
    const halfHeight = viewportHeight.value / 2;
    const y = (scrollY.value + halfHeight) * to / from - halfHeight;
    nextTick(() => {
        scrollY.value = y;
    });
});

watch(paths, () => {
    scrollY.value = 0;
});

function snapScrolling() {
    const focusedIndex = items.value.findIndex(n => n.key == focusedKey.value);
    if (focusedIndex < 0) {
        return;
    }

    const padding = 4 + overscan;
    const nodes = virtualItems.value;
    const first = nodes[0].index;
    const last = nodes[nodes.length - 1].index;

    if (focusedIndex <= first + padding) {
        scrollTo(Math.max(0, focusedIndex - padding));
    } else if (focusedIndex >= last - padding) {
        scrollTo(focusedIndex - (last - first) + padding);
    }
}

function onKeyDown(event: KeyboardEvent) {
    multiselect.onKeyDown(event);
    if (event.code == "Enter") {
        queueSelection(!event.shiftKey);
    }
}

async function queueSelection(replace: boolean) {
    const tracks = selection.value.map(s => s.key);
    if (!tracks.length) {
        return;
    }

    if (replace) {
        playback.playSelection(tracks);
    } else {
        playback.queueTracks(tracks);
    }
}

function onDragStart(event: DragEvent, path: string) {
    if (!selectedKeys.value.has(path)) {
        selectItem({ key: path });
    }
}

function onSongClicked(event: MouseEvent, item: { key: string }) {
    clickItem(event, item);
    if (isTouch.value) {
        playSong(item.key);
    }
}

function playSong(path: string) {
    playback.playAlone(path);
}

function onSongRightClicked(e: MouseEvent, path: string) {
    if (!selectedKeys.value.has(path)) {
        selectItem({ key: path });
    }
    contextMenu.value?.show(e);
}

const contextMenu = useTemplateRef("contextMenu");
const contextMenuItems = computed(() => {
    const items: ContextMenuItem[] = [
        { label: "Play", shortcut: "Enter", action: () => { queueSelection(true) } },
        { label: "Queue", shortcut: "Shift+Enter", action: () => { queueSelection(false) } },
    ];

    const selectedSongs = selection.value.map(s => s.key);

    const albumURL = makeAlbumURLFromSongPaths(selectedSongs);
    if (albumURL) {
        items.push({ label: "Album Details", action: () => { router.push(albumURL); } });
    }

    if (selectedSongs.length == 1) {
        const songURL = makeSongURL(selectedSongs[0]);
        items.push({ label: "File Properties", action: () => { router.push(songURL); } });
    }

    return items;
});

useHistory("song-list", [paths, selectedKeys, focusedKey, pivotKey, saveScrollState(viewport)]);

onMounted(() => {
    songs.request(paths.value);
})
</script>
