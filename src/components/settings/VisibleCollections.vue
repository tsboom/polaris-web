<template>
	<Section data-pw="visible-collections">
		<SectionTitle label="Shown Collections">
			<template #right>
				<Button v-if="collections.names.length && collections.numVisible < collections.names.length" label="Show All" icon="visibility"
					severity="tertiary" size="sm" data-pw="show-all-collections" @click="collections.showAll" />
			</template>
		</SectionTitle>
		<Spinner v-if="isLoading" />
		<p v-else-if="error" class="text-sm text-ls-500 dark:text-ds-400"
			v-text="isUnsupported ? 'This needs a newer version of the Polaris server.' : 'Something went wrong while listing collections.'" />
		<template v-else>
			<div class="flex flex-col items-start gap-4">
				<!-- There would be nothing left to see without the last one -->
				<Toggle v-for="name of collections.names" :key="name" :label="name" :model-value="collections.isVisible(name)"
					:disabled="collections.numVisible == 1 && collections.isVisible(name)" data-pw="collection-toggle"
					@update:model-value="visible => setVisible(name, visible)" />
			</div>
			<p class="mt-6 text-sm text-ls-500 dark:text-ds-400">
				Only changes what you see, in this browser. Playlists keep all of their songs.
			</p>
		</template>
	</Section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useAsyncState } from "@vueuse/core";

import Button from "@/components/basic/Button.vue";
import Section from "@/components/basic/Section.vue";
import SectionTitle from "@/components/basic/SectionTitle.vue";
import Spinner from "@/components/basic/Spinner.vue";
import Toggle from "@/components/basic/Toggle.vue";
import { useCollectionsStore } from "@/stores/collections";

const collections = useCollectionsStore();

const { isLoading, error } = useAsyncState(collections.refresh(), undefined);
const isUnsupported = computed(() => error.value instanceof Response && error.value.status == 404);

function setVisible(name: string, visible: boolean) {
	if (visible || collections.numVisible > 1) {
		collections.setVisible(name, visible);
	}
}
</script>
