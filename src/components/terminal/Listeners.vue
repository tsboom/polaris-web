<template>
    <div v-if="listeners.length" ref="root" v-on-click-outside="close" class="shrink-0" :class="{ relative: compact }" data-pw="listeners"
        @pointerenter="isHovered = $event.pointerType == 'mouse'" @pointerleave="isHovered = false" @keydown.esc.stop="close" @focusout="onFocusOut">
        <button ref="button" type="button" @click="isPinned = !isPinned" :aria-expanded="isOpen" aria-controls="listeners-popup"
            class="flex items-center text-ls-600 dark:text-ds-300 whitespace-nowrap" :class="compact ? 'gap-3 h-9 -my-1.5 text-xs' : 'gap-1.5 px-1 py-0.5'">
            <template v-if="compact">
                <span class="flex items-center gap-1 term-listening">
                    <Icon name="headphones" real class="term-bouncing" />{{ numStreaming }} listening
                </span>
                <span class="flex items-center gap-1 term-online">
                    <Icon name="group" real class="term-bouncing" />{{ numOnline }} online
                </span>
            </template>
            <template v-else>
                <span class="term-key" aria-hidden="true">♪</span>
                <span><span class="term-listening">{{ numStreaming }} listening</span> · <span class="term-online">{{ numOnline }} online</span></span>
            </template>
        </button>
        <!-- The padding lets the mouse travel to the list without closing it -->
        <div v-if="isOpen" id="listeners-popup" role="region" aria-label="Who is online" data-pw="listeners-popup"
            class="z-[90]" :class="compact ? 'absolute top-full left-0' : 'fixed bottom-6 right-2 pb-1.5'">
            <ul class="w-80 max-w-[calc(100vw-2rem)] max-h-[50vh] overflow-y-auto p-3 flex flex-col gap-3 text-sm whitespace-normal
                border border-ls-300 dark:border-ds-700 bg-ls-0 dark:bg-ds-900 text-ls-800 dark:text-ds-200">
                <li v-for="{ username, song } of sortedListeners" :key="`${username}/${song}`" data-pw="listener">
                    <div class="font-semibold term-title [overflow-wrap:anywhere]">{{ username }}{{ username == user.name ? " (you)" : "" }}</div>
                    <template v-if="song">
                        <RouterLink :to="makeSongURL(song)" @click="close" title="View this song"
                            class="underline text-accent-700 dark:text-accent-400 [overflow-wrap:anywhere]" v-text="getTitle(song)" />
                        <div v-if="getDetails(song)" class="text-xs text-ls-500 dark:text-ds-400 [overflow-wrap:anywhere]" v-text="getDetails(song)" />
                    </template>
                    <div v-else class="text-ls-500 dark:text-ds-400">Not playing anything</div>
                </li>
            </ul>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import { RouterLink } from "vue-router";
import { vOnClickOutside } from "@vueuse/components";

import Icon from "@/components/basic/Icon.vue";
import { formatArtists, formatTitle, getPathTail } from "@/format";
import { listeners } from "@/listeners";
import { makeSongURL } from "@/router";
import { useSongsStore } from "@/stores/songs";
import { useUserStore } from "@/stores/user";

// For small screens, which have no bottom bar
defineProps<{ compact?: boolean }>();

const songs = useSongsStore();
const user = useUserStore();

const root = useTemplateRef("root");
const isHovered = ref(false);
const isPinned = ref(false);
const isOpen = computed(() => isHovered.value || isPinned.value);

const numOnline = computed(() => new Set(listeners.value.map(l => l.username)).size);
const numStreaming = computed(() => new Set(listeners.value.filter(l => l.song).map(l => l.username)).size);
// People who are listening come first
const sortedListeners = computed(() => [...listeners.value].sort((a, b) => +!!b.song - +!!a.song));

function close() {
    isHovered.value = false;
    isPinned.value = false;
}

function onFocusOut(event: FocusEvent) {
    if (event.relatedTarget instanceof Node && !root.value?.contains(event.relatedTarget)) {
        isPinned.value = false;
    }
}

function getTitle(path: string) {
    const song = songs.cache.get(path);
    return song ? formatTitle(song) : getPathTail(path);
}

function getDetails(path: string) {
    const song = songs.cache.get(path);
    if (!song) {
        return "";
    }
    const artists = song.artists?.length ? song.artists : song.album_artists;
    return [artists?.length ? formatArtists(artists) : "", song.album].filter(t => t).join(" · ");
}
</script>
