import { computed, ref } from "vue";
import { defineStore, acceptHMRUpdate } from "pinia";

import { getCollections } from "@/api/endpoints";
import { useUserStorage } from "@/storage";

// Which music sources the current user wants to see
export const useCollectionsStore = defineStore("collections", () => {
	const names = ref<string[]>([]);
	// Those which are hidden rather than visible, so that new ones show up
	const hidden = useUserStorage<string[]>("hiddenCollections", []);

	const numVisible = computed(() => names.value.filter(isVisible).length);

	async function refresh() {
		names.value = await getCollections();
	}

	function isVisible(name: string) {
		return !hidden.value.includes(name);
	}

	function setVisible(name: string, visible: boolean) {
		const others = hidden.value.filter(n => n != name);
		hidden.value = visible ? others : [...others, name].sort();
	}

	function showAll() {
		hidden.value = [];
	}

	return { names, hidden, numVisible, refresh, isVisible, setVisible, showAll };
});

if (import.meta.hot) {
	import.meta.hot.accept(acceptHMRUpdate(useCollectionsStore, import.meta.hot));
}
