import { computed } from "vue";
import { createSharedComposable, useMediaQuery, useWindowSize } from "@vueuse/core";

import { usePreferencesStore } from "@/stores/preferences";

// Matches the "lg" breakpoint in tailwind.config.js. Smaller screens have no room for the
// library and the playlist side by side, so they show one page at a time.
export const useMobileLayout = createSharedComposable(() => useMediaQuery("(width < 60rem)"));

// Navigation goes along the side when there is enough width, or not enough height
export const useNavigationRail = createSharedComposable(() => useMediaQuery("(width >= 40rem), (height < 30rem)"));

// Hardly any room next to the title of a page, such as with large text on a phone
export const useTinyLayout = createSharedComposable(() => {
	const { width } = useWindowSize();
	const preferences = usePreferencesStore();
	return computed(() => width.value / preferences.textScale < 310);
});

// Fingers can't double click, right click or drag and drop. Matches "touch" in tailwind.config.js.
export const useTouch = createSharedComposable(() => useMediaQuery("(pointer: coarse)"));

// Height in pixels of a row in a list of songs
export function getSongHeight(compact: boolean, touch: boolean) {
	const height = touch ? (compact ? 44 : 56) : (compact ? 32 : 48);
	return Math.round(height * usePreferencesStore().textScale);
}
