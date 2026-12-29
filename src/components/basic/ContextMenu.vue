<template>
	<div @contextmenu="show">
		<slot />
		<FloatingWidget ref="el" :position="position" @dismissed="open = false">
			<div v-if="open" ref="menu" class="flex flex-col min-w-40 p-2 text-sm 
				rounded-md bg-ls-0 dark:bg-ds-900
				border border-ls-200 dark:border-ds-700
				shadow-lg shadow-accent-800/20 dark:shadow-accent-900/20">
				<div v-for="item in items"
					class="group cursor-pointer flex justify-between gap-8 px-3 py-1.5 touch:py-3 touch:text-base rounded-sm hover:bg-accent-100 dark:hover:bg-accent-900"
					@click="execute(item)">
					<div v-text="item.label"
						class="font-medium text-ls-700 dark:text-ds-300 group-hover:text-accent-700 dark:group-hover:text-accent-200" />
					<div v-if="items.find(s => s.shortcut)" v-text="item.shortcut"
						class="touch:hidden text-right min-w-20 text-ls-400 dark:text-ds-600 group-hover:text-accent-400 dark:group-hover:text-accent-400" />
				</div>
			</div>
		</FloatingWidget>
	</div>
</template>

<script setup lang="ts">
import { nextTick, Ref, ref, useTemplateRef } from "vue";
import FloatingWidget from "@/components/basic/FloatingWidget.vue";

export type ContextMenuItem = {
	label: string,
	shortcut?: string,
	action: () => void,
};

defineProps<{
	items: ContextMenuItem[],
}>();

const open = ref(false);

const el = useTemplateRef("el");
const menu = useTemplateRef("menu");
const position: Ref<[number, number]> = ref([0, 0] as [number, number]);

defineExpose({ show });

async function show(event: MouseEvent) {
	open.value = true;
	el.value?.open();
	const { clientX, clientY } = event;
	position.value = [clientX, clientY];

	// Stay within the window
	await nextTick();
	if (menu.value) {
		const { offsetWidth, offsetHeight } = menu.value;
		const margin = 8;
		position.value = [
			Math.max(margin, Math.min(clientX, document.documentElement.clientWidth - offsetWidth - margin)),
			Math.max(margin, Math.min(clientY, document.documentElement.clientHeight - offsetHeight - margin)),
		];
	}
}

function execute(item: ContextMenuItem) {
	item.action();
	el.value?.close();
}
</script>
