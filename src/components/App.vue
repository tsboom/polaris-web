<template>
	<div class="relative h-full overflow-hidden flex flex-col bg-ls-50 dark:bg-ds-800 select-none" @contextmenu.prevent>
		<div class="flex flex-1 min-h-0" :class="{ 'flex-none': isPlayerOpen && !rail }">
			<MobileNavigation v-if="isMobile && rail" rail />
			<Sidebar v-if="!isMobile" class="shrink-0 my-8" />
			<div class="grow min-w-0 flex overflow-hidden" :class="{ hidden: isPlayerOpen }">
				<router-view class="flex-1 min-w-0 px-4 pt-4 lg:px-8 xl:px-16 lg:py-8 min-h-0" />
				<PlaylistPanel v-if="!isMobile" class="min-h-0 border-l border-ls-200 dark:border-ds-700" />
			</div>
		</div>
		<Player :mode="isPlayerOpen ? 'full' : isMobile ? 'mini' : 'bar'"
			class="border-ls-200 dark:border-ds-700"
			:class="isPlayerOpen ? ['grow', { '!absolute inset-y-0 right-0 left-16': rail }] : 'border-t'" />
		<MobileNavigation v-if="isMobile && !rail" :rail="false" />
		<SidePanelSetup class="z-[100]" />
		<FloatingWidgetSetup class="z-[101]" />
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { watchImmediate } from '@vueuse/core';
import { useRoute, useRouter } from 'vue-router';

import FloatingWidgetSetup from '@/components/basic/FloatingWidgetSetup.vue';
import SidePanelSetup from '@/components/basic/SidePanelSetup.vue';
import MobileNavigation from '@/components/MobileNavigation.vue';
import Sidebar from '@/components/Sidebar.vue';
import Player from '@/components/playback/Player.vue';
import PlaylistPanel from '@/components/playback/PlaylistPanel.vue';
import { useMobileLayout, useNavigationRail } from '@/layout';

const route = useRoute();
const router = useRouter();

const isMobile = useMobileLayout();
const rail = useNavigationRail();

const isPlayerOpen = computed(() => isMobile.value && route.path == "/now-playing");

// Larger screens (eg. after turning a tablet sideways) show the player and playlist at all times
watchImmediate([isMobile, () => route.meta.mobileOnly], ([mobile, mobileOnly]) => {
	if (!mobile && mobileOnly) {
		router.replace("/files").catch(err => { });
	}
});
</script>
