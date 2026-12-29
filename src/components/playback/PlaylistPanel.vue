<template>
	<!-- When collapsing, the panel keeps its width and slides past the right edge of its container, leaving only a thin rail visible. -->
	<div data-pw="playlist-panel" class="relative w-1/2 shrink-0 flex bg-ls-0 dark:bg-ds-900
			transition-[margin] duration-200 ease-out motion-reduce:transition-none"
		:class="collapsed ? '-mr-[calc(50%-4rem)]' : 'mr-0'">

		<Playlist id="playlist-panel-content" class="grow min-w-0
				transition-[visibility,opacity] duration-200 motion-reduce:transition-none"
			:class="{ 'invisible opacity-0': collapsed }" />

		<div v-if="collapsed" data-pw="playlist-rail" @dragenter.prevent @dragover.prevent @drop.prevent="onDrop"
			class="absolute left-0 inset-y-0 w-16 p-2 flex">
			<div v-if="activeDnD" class="pointer-events-none grow mt-16 flex items-center justify-center rounded-sm
				bg-accent-100 dark:bg-accent-900
				text-accent-700 dark:text-accent-300
				outline-accent-600 dark:outline-accent-700
				outline-1 outline-dashed">
				<span class="material-icons-round">add</span>
			</div>
		</div>

		<!-- The caret points the way the panel will move -->
		<button type="button" data-pw="toggle-playlist" @click="collapsed = !collapsed" :title="toggleLabel"
			:aria-label="toggleLabel" :aria-expanded="!collapsed" aria-controls="playlist-panel-content" class="absolute left-2 top-2 h-[3.75rem] w-12 rounded-md
				flex flex-col items-center justify-center
				text-ls-700 dark:text-ds-200
				hover:bg-ls-100 dark:hover:bg-ds-0/20
				focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600">
			<span class="material-icons-round !text-4xl !leading-none">playlist_play</span>
			<span class="material-icons-round !text-xl !leading-none">{{ collapsed ? "chevron_left" : "chevron_right" }}</span>
		</button>
	</div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";

import Playlist from "@/components/playback/Playlist.vue";
import { useDragAndDrop } from "@/dnd";
import { usePlaybackStore } from "@/stores/playback";
import { usePreferencesStore } from "@/stores/preferences";

const playback = usePlaybackStore();
const { playlistCollapsed: collapsed } = storeToRefs(usePreferencesStore());
const { activeDnD } = useDragAndDrop();

const toggleLabel = computed(() => collapsed.value ? "Show playlist" : "Hide playlist");

async function onDrop() {
	if (activeDnD.value) {
		playback.queueTracks(await activeDnD.value.getTracks());
	}
}
</script>
