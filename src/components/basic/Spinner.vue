<template>
	<span v-if="preferences.isTerminal" role="img" aria-label="Loading" class="inline-block whitespace-pre text-accent-700 dark:text-accent-400" v-text="frames[frame]" />
	<svg v-else role="img" aria-label="Loading" class="text-ls-700 dark:text-ds-400 animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none"
		viewBox="0 0 24 24">
		<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
		<path class="opacity-75" fill="currentColor"
			d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z">
		</path>
	</svg>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useIntervalFn } from "@vueuse/core";

import { usePreferencesStore } from "@/stores/preferences";

const preferences = usePreferencesStore();

// A bubble on its way up
const frames = [".  ", ".o ", ".oO", " oO", "  O", "   "];
const frame = ref(2);
useIntervalFn(() => {
	if (preferences.isTerminal && preferences.canAnimate) {
		frame.value = (frame.value + 1) % frames.length;
	}
}, 300);
</script>
