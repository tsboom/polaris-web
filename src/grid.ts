import { computed } from "vue";
import { useMediaQuery } from "@vueuse/core";

import { usePreferencesStore } from "@/stores/preferences";

export function useGridColumns() {
	const preferences = usePreferencesStore();
	const isTinyScreen = useMediaQuery("(width < 80rem)");
	const isSmallScreen = useMediaQuery("(width < 96rem)");

	return computed(() => {
		// Collapsing the playlist more than doubles the space available
		if (preferences.playlistCollapsed) {
			return isTinyScreen.value ? 4 : isSmallScreen.value ? 6 : 8;
		}
		return isTinyScreen.value ? 2 : isSmallScreen.value ? 3 : 5;
	});
}
