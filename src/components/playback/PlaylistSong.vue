<template>
    <div @click="isTouch && playback.play(entry)" @dblclick="!isTouch && playback.play(entry)" data-pw="playlist-song" class="flex" :style="{ height: height + 'px' }">
        <!-- TODO tooltips -->
        <div class="basis-8 shrink-0 flex justify-center items-center" :class="!compact ? '-translate-x-2' : ''">
            <Icon name="play_arrow" v-if="isCurrent"
                class="text-ls-600 dark:text-ds-300 translate-x-1.5 xl:translate-x-0" />
        </div>
        <SongListRow :path="entry.path" :compact="compact" :index="index" :selected="selected" :focused="focused"
            :is-current="isCurrent" simple show-comment />
        <MenuButton v-if="isTouch" @click.stop="emit('menu', $event)" />
    </div>
</template>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
import { computed } from 'vue';

import { PlaylistEntry, usePlaybackStore } from "@/stores/playback";
import SongListRow from '@/components/SongListRow.vue';
import MenuButton from '@/components/basic/MenuButton.vue';
import { useTouch } from '@/layout';

const playback = usePlaybackStore();

const props = defineProps<{
    entry: PlaylistEntry,
    height: number,
    index: number,
    selected: boolean,
    focused: boolean,
    compact: boolean,
}>();

const emit = defineEmits<{ "menu": [event: MouseEvent] }>();

const isTouch = useTouch();
const isCurrent = computed(() => props.entry.key == playback.currentTrack?.key);
</script>
