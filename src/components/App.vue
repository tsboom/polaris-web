<template>
	<div class="relative h-full overflow-hidden flex flex-col bg-ls-50 dark:bg-ds-800 select-none" @contextmenu.prevent>
		<a href="#main-content" @click.prevent="skipToContent" data-pw="skip-link"
			class="sr-only focus:not-sr-only focus:!absolute focus:!z-[102] focus:!p-3 bg-ls-0 dark:bg-ds-900 text-ls-900 dark:text-ds-50">Skip to content</a>
		<div class="term-layout flex flex-1 min-h-0" :class="{ 'flex-none': isPlayerOpen && !rail }">
			<MobileNavigation v-if="isMobile && rail" rail />
			<Sidebar v-if="!isMobile" class="shrink-0 my-8" :data-window="isTerminal ? 'Menu' : undefined" />
			<div class="term-pages grow min-w-0 flex overflow-hidden" :class="{ hidden: isPlayerOpen }">
				<router-view id="main-content" role="main" tabindex="-1" :data-window="isTerminal ? pageName : undefined" class="term-page flex-1 min-w-0 px-4 pt-4 lg:px-8 xl:px-16 lg:py-8 min-h-0" />
				<PlaylistPanel v-if="!isMobile" role="complementary" aria-label="Playlist" :data-window="isTerminal ? 'Playlist' : undefined" class="min-h-0 border-l border-ls-200 dark:border-ds-700" />
			</div>
		</div>
		<Player :mode="isPlayerOpen ? 'full' : isMobile ? 'mini' : 'bar'"
			role="region" aria-label="Player" :data-window="isTerminal ? 'Now playing' : undefined" class="border-ls-200 dark:border-ds-700"
			:class="isPlayerOpen ? ['grow', { '!absolute inset-y-0 right-0 left-16': rail }] : 'border-t'" />
		<MobileNavigation v-if="isMobile && !rail" :rail="false" />
		<StatusBar v-if="isTerminal && !isMobile" />
		<SidePanelSetup class="z-[100]" />
		<FloatingWidgetSetup class="z-[101]" />
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { watchImmediate } from '@vueuse/core';
import { useRoute, useRouter } from 'vue-router';

import FloatingWidgetSetup from '@/components/basic/FloatingWidgetSetup.vue';
import SidePanelSetup from '@/components/basic/SidePanelSetup.vue';
import MobileNavigation from '@/components/MobileNavigation.vue';
import StatusBar from '@/components/terminal/StatusBar.vue';
import Sidebar from '@/components/Sidebar.vue';
import Player from '@/components/playback/Player.vue';
import PlaylistPanel from '@/components/playback/PlaylistPanel.vue';
import { useMobileLayout, useNavigationRail } from '@/layout';
import { useListeningReports } from '@/listeners';
import { useNavigation } from '@/navigation';
import { usePreferencesStore } from '@/stores/preferences';

const route = useRoute();
const router = useRouter();

const isMobile = useMobileLayout();
const rail = useNavigationRail();

const { isTerminal } = storeToRefs(usePreferencesStore());
const navigation = useNavigation();
useListeningReports();
const pageName = computed(() => navigation.value.find(i => i.current)?.label || "Details");

function skipToContent() {
	document.getElementById("main-content")?.focus();
}

const isPlayerOpen = computed(() => isMobile.value && route.path == "/now-playing");

// Larger screens (eg. after turning a tablet sideways) show the player and playlist at all times
watchImmediate([isMobile, () => route.meta.mobileOnly], ([mobile, mobileOnly]) => {
	if (!mobile && mobileOnly) {
		router.replace("/files").catch(err => { });
	}
});
</script>
