<template>
	<div data-pw="sidebar"
		class="3xl:w-80 rounded-r-lg xl:rounded-lg flex flex-col xl:ml-8 border border-l-0 xl:border-l dark:border-0 bg-ls-0 dark:bg-ds-900 border-ls-200 dark:border-ds-700">
		<div class="grow min-h-0 flex flex-col overflow-x-hidden overflow-y-auto p-4 pb-0">
		<template v-if="isTerminal">
			<div class="mt-2 mb-6 flex justify-center text-[0.5625rem]">
				<span class="sr-only">Polaris</span>
				<BubbleText v-if="showArt" text="polaris" />
				<span v-else class="term-title text-lg" aria-hidden="true">polaris</span>
			</div>
		</template>
		<template v-else>
		<img src="/assets/logo.svg" class="hidden 3xl:inline mt-6 mb-10 mx-6" />
		<img src="/assets/logo_no_text.svg" class="3xl:hidden mt-9 mb-11 pb-1" />
		</template>
		<nav class="grow flex flex-col gap-y-7">

			<ul class="space-y-1">
				<li v-for="(item, index) in navigation" :key="item.label">
					<SidebarItem :action="item.action" :label="item.label" :icon="item.icon" :current="item.current"
						:data-pw="item.testID" :shortcut="hasShortcuts ? index + 1 : undefined" />
				</li>
			</ul>

			<!-- Dances while music is playing -->
			<div v-if="isTerminal && showArt" class="mt-auto -mb-4 flex justify-center text-[0.625rem] [@media(height<52rem)]:hidden">
				<Octopus :swaying="isPlaying" data-pw="octopus" />
			</div>

			<div class="-mx-4" :class="{ 'mt-auto': !(isTerminal && showArt) }">
				<button type="button" @click="user.logout" data-pw="logout" aria-label="Sign Out" title="Sign Out" class="w-full cursor-pointer flex items-center gap-x-4 px-6 py-3 text-sm font-semibold
						text-ls-700 dark:text-ds-400
						hover:bg-ls-50 dark:hover:bg-ds-900">
					<Icon name="logout" class="text-ls-400" />
					<span :class="{ 'hidden 3xl:inline': !isTerminal }">Sign Out</span>
				</button>
			</div>

		</nav>
		</div>
	</div>
</template>

<script setup lang="ts">
import Icon from "@/components/basic/Icon.vue";
import { computed } from "vue";
import { storeToRefs } from "pinia";

import SidebarItem from "@/components/SidebarItem.vue";
import BubbleText from "@/components/terminal/BubbleText.vue";
import Octopus from "@/components/terminal/Octopus.vue";
import { isPlaying } from "@/player-controls";
import { usePreferencesStore } from "@/stores/preferences";
import { useNavigation } from "@/navigation";
import { useUserStore } from "@/stores/user";

const user = useUserStore();
const navigation = useNavigation();
const { isTerminal, showArt, singleKeyShortcuts } = storeToRefs(usePreferencesStore());
const hasShortcuts = computed(() => isTerminal.value && singleKeyShortcuts.value);
</script>
