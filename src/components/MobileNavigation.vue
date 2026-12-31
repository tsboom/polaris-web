<template>
	<nav data-pw="mobile-navigation" class="flex bg-ls-0 dark:bg-ds-900 border-ls-200 dark:border-ds-700" :class="rail
		? 'w-16 shrink-0 flex-col items-stretch gap-1 short:gap-0 border-r px-2 py-2 short:py-1 overflow-y-auto'
		: 'border-t px-1 py-1'">
		<button v-for="item of navigation" :key="item.label" type="button" @click="item.action" :data-pw="item.testID"
			:aria-current="item.current ? 'page' : undefined"
			class="flex flex-col items-center justify-center rounded-md text-[max(0.625rem,9.5px)] leading-3 font-medium" :class="[
				rail ? 'min-h-11 short:min-h-[2.125rem] grow max-h-14' : 'h-12 basis-0 grow min-w-0 [@media(width<400px)]:tracking-tighter [@media(width<360px)]:text-[9px]',
				item.current ? 'text-accent-600 dark:text-accent-500' : 'text-ls-500 dark:text-ds-400',
			]">
			<Icon real :name="item.icon" />
			<span v-text="item.label" />
		</button>
	</nav>
</template>

<script setup lang="ts">
import { computed } from "vue";

import Icon from "@/components/basic/Icon.vue";
import { useNavigation } from "@/navigation";

defineProps<{
	// Along the side of the screen rather than its bottom
	rail: boolean,
}>();

// The profile is in the settings on small screens, as there is no room for it here
const allPages = useNavigation();
const navigation = computed(() => allPages.value.filter(i => !i.isAccount));
</script>
