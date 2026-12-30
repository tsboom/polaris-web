import { computed } from "vue";
import { useMediaQuery } from "@vueuse/core";

import { useMobileLayout } from "@/layout";
import { usePreferencesStore } from "@/stores/preferences";

export function useGridColumns() {
	const preferences = usePreferencesStore();
	const isPhone = useMediaQuery("(width < 40rem)");
	const isMobile = useMobileLayout();
	const isTinyScreen = useMediaQuery("(width < 80rem)");
	const isSmallScreen = useMediaQuery("(width < 96rem)");

	return computed(() => {
		// The playlist has its own page
		if (isMobile.value) {
			return isPhone.value ? 2 : 4;
		}
		// Collapsing the playlist more than doubles the space available
		if (preferences.playlistCollapsed) {
			return isTinyScreen.value ? 4 : isSmallScreen.value ? 6 : 8;
		}
		return isTinyScreen.value ? 2 : isSmallScreen.value ? 3 : 5;
	});
}

export function useGridGap() {
	const isMobile = useMobileLayout();
	return computed(() => isMobile.value ? 16 : 32);
}
