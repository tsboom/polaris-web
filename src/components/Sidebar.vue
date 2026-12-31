<template>
	<div data-pw="sidebar"
		class="3xl:w-80 rounded-r-lg xl:rounded-lg flex flex-col xl:ml-8 border border-l-0 xl:border-l dark:border-0 bg-ls-0 dark:bg-ds-900 border-ls-200 dark:border-ds-700">
		<div class="menu grow min-h-0 flex flex-col overflow-x-hidden overflow-y-auto" :class="{ 'has-art': isTerminal && showArt }" data-pw="menu">
		<template v-if="isTerminal">
			<span class="sr-only" v-text="siteName" />
			<div class="menu-title shrink-0 flex justify-center items-center">
				<SiteName narrow v-if="showArt" class="menu-title-large" />
				<span class="menu-title-small term-title text-lg" aria-hidden="true" v-text="siteName.toLowerCase()" />
			</div>
		</template>
		<template v-else>
		<div v-if="hasCustomName" class="menu-logo hidden 3xl:flex shrink-0 items-center gap-4 mt-6 mb-10 mx-6">
			<img src="/assets/logo_no_text.svg" class="h-12" alt="" />
			<span class="text-2xl font-semibold text-ls-900 dark:text-ds-100" v-text="siteName" />
		</div>
		<img v-else src="/assets/logo.svg" class="menu-logo hidden 3xl:inline shrink-0 mt-6 mb-10 mx-6" />
		<img src="/assets/logo_no_text.svg" class="menu-logo 3xl:hidden shrink-0 mt-9 mb-11 pb-1" />
		</template>
		<nav class="grow flex flex-col">

			<ul class="shrink-0">
				<li v-for="(item, index) in pages" :key="item.label" class="menu-row">
					<SidebarItem :action="item.action" :label="item.label" :icon="item.icon" :current="item.current"
						:data-pw="item.testID" :shortcut="hasShortcuts ? index + 1 : undefined" />
				</li>
			</ul>

			<!-- Dances while music is playing -->
			<div v-if="isTerminal && showArt" class="menu-ghost grow basis-0 min-h-0 flex justify-center items-end">
				<Ghost :moving="isPlaying" data-pw="ghost" />
			</div>

			<div v-for="item in accountPages" :key="item.label" class="menu-row shrink-0 mt-auto">
				<SidebarItem :action="item.action" :label="item.label" :icon="item.icon" :current="item.current"
					:data-pw="item.testID" :shortcut="hasShortcuts ? navigation.indexOf(item) + 1 : undefined" />
			</div>

			<div class="shrink-0 -mx-4">
				<button type="button" @click="signOut" data-pw="logout" aria-label="Sign Out" title="Sign Out" class="menu-logout w-full cursor-pointer flex items-center gap-x-4 px-6 font-semibold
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
import Ghost from "@/components/terminal/Ghost.vue";
import SiteName from "@/components/terminal/SiteName.vue";
import { isPlaying } from "@/player-controls";
import { usePlaybackStore } from "@/stores/playback";
import { usePreferencesStore } from "@/stores/preferences";
import { useNavigation } from "@/navigation";
import { hasCustomName, siteName } from "@/site-name";
import { useUserStore } from "@/stores/user";

const user = useUserStore();
const playback = usePlaybackStore();
const navigation = useNavigation();
const pages = computed(() => navigation.value.filter(i => !i.isAccount));
const accountPages = computed(() => navigation.value.filter(i => i.isAccount));
const { isTerminal, showArt, singleKeyShortcuts } = storeToRefs(usePreferencesStore());
const hasShortcuts = computed(() => isTerminal.value && singleKeyShortcuts.value);

function signOut() {
	playback.setPlaying(false); // Music doesn't start by itself after signing in again
	user.logout();
}
</script>

<style>
/*
 * Everything in the menu shares the height that is really there, whatever the display, zoom and text size are, so that
 * it doesn't need to scroll. As it gets lower, the name takes less space, the ghost gets smaller and the rows move
 * closer together. In the end, only the rows are left.
 */
.menu {
	container: menu / size;
	/* Without labels, just wide enough for the icons */
	width: calc(24px + 3rem);
	padding: min(1rem, 2.5vh) 1rem 0;

	@media (width >= 120rem) {
		width: 100%;
	}

	/* Not on the menu itself, since cqh and @container only work inside of it */
	& > * {
		--menu-title: 8rem;
		--menu-ghost: 0rem;
		--menu-logout: 2.75rem;
		--menu-icon: 24px;
		--menu-row-max: 2.75rem;
		--menu-row: clamp(18px, (100cqh - var(--menu-title) - var(--menu-ghost) - var(--menu-logout)) / 9, var(--menu-row-max));
	}

	& .menu-row {
		height: var(--menu-row);
		/* Space between rows */
		padding-bottom: min(0.25rem, var(--menu-row) / 9);
	}

	& .menu-row .nav-item {
		height: 100%;
		align-items: center;
		padding-block: 0;
		line-height: min(1.5rem, var(--menu-row) * 0.8);
	}

	& .menu-row .nav-item,
	& .menu-logout {
		font-size: min(0.875rem, var(--menu-row) * 0.7);
	}

	& .menu-row .nav-item .material-icons-round,
	& .menu-logout .material-icons-round.is-real {
		font-size: min(var(--menu-icon), var(--menu-row) * 0.8);
	}

	& .menu-logout {
		height: var(--menu-logout);
		line-height: 1;
	}

	& .menu-title {
		height: var(--menu-title);
		padding-bottom: 1rem;
	}

	& .menu-title-large:not(.term-title) {
		display: none;
	}

	& .menu-ghost {
		container: menu-ghost / size;
	}

	/* 12 lines of 21 characters, with room for leaning and for floating up and down */
	& .art-ghost {
		font-size: min(0.625rem, 100cqh / 15, 100cqw / 15.5);
		margin-bottom: 1em;
	}
}

html[data-polaris-style="terminal"] .menu {
	width: 100%;

	& > * {
		--menu-title: 2.75rem;
		--menu-icon: 1.5rem;
		--menu-row-max: 2.25rem;
	}

	&.has-art > * {
		--menu-ghost: 5rem;
	}
}

@container menu (height >= 30rem) {
	html[data-polaris-style="terminal"] .menu.has-art > * {
		--menu-title: clamp(6.5rem, 21cqh, 9.5rem);
	}

	.menu .menu-title-large:not(.term-title) {
		display: block;
		height: 100%;
		max-width: 100%;

		& + .menu-title-small {
			display: none;
		}
	}
}

@container menu (height < 34rem) {
	.menu > * {
		--menu-title: 4.5rem;
	}

	.menu .menu-logo {
		margin-block: 0.5rem 1rem;
	}
}

@container menu (height < 24rem) {
	html[data-polaris-style="terminal"] .menu.has-art > * {
		--menu-ghost: 0rem;
	}

	.menu .menu-ghost {
		display: none;
	}
}

@container menu (height < 20rem) {
	.menu > * {
		--menu-logout: 2rem;
	}
}

@container menu (height < 17rem) {
	.menu > *,
	html[data-polaris-style="terminal"] .menu > * {
		--menu-title: 0rem;
	}

	.menu > * {
		--menu-logout: max(18px, 100cqh / 10);
	}

	.menu :is(.menu-title, .menu-logo) {
		display: none;
	}
}
</style>
