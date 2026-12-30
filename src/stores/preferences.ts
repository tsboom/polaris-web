import { defineStore, acceptHMRUpdate } from "pinia";
import { computed, WritableComputedRef } from "vue";
import { usePreferredReducedMotion, watchImmediate } from "@vueuse/core";

import { useUserStorage } from "@/storage";
import { applyTheme, getDefaultAccentHue, getDefaultTheme, getThemePolarity, isKnownTheme, isTerminalTheme, Theme } from "@/theming";

export type AlbumDisplayMode = "grid" | "list";
export type ArtistDisplayMode = "grid" | "timeline" | "songs";
export type ArtistListMode = "fixed" | "proportional";
export type ArtistsDisplayMode = ArtistListMode | "grid";
export type SongListDisplayMode = "compact" | "tall";

export const usePreferencesStore = defineStore("preferences", () => {
	const theme = useUserStorage("theme", getDefaultTheme());
	// The browser may remember a theme that no longer exists
	watchImmediate(theme, () => {
		if (!isKnownTheme(theme.value)) {
			theme.value = getDefaultTheme();
		}
	});
	// Negative until a hue is picked, in which case each theme has its own
	const pickedAccentHue = useUserStorage("accentBaseHue", -1);
	const accentBaseHue = computed({
		get: () => pickedAccentHue.value < 0 ? getDefaultAccentHue(theme.value) : pickedAccentHue.value,
		set: (value: number) => pickedAccentHue.value = value,
	});
	const accentChromaMultiplier = useUserStorage("accentChromaMultiplier", 1.0);
	const isTerminal = computed(() => isTerminalTheme(theme.value));
	const polarity = computed(() => getThemePolarity(theme.value));

	const albumDisplayMode: WritableComputedRef<AlbumDisplayMode> = useUserStorage("albumDisplayMode", "grid");
	const artistDisplayMode: WritableComputedRef<ArtistDisplayMode> = useUserStorage("artistDisplayMode", "grid");
	const artistListMode: WritableComputedRef<ArtistsDisplayMode> = useUserStorage("artistListMode", "fixed");
	const playlistCollapsed = useUserStorage("playlistCollapsed", false);
	const playlistDisplayMode: WritableComputedRef<SongListDisplayMode> = useUserStorage("playlistDisplayMode", "tall");
	const searchResultsDisplayMode: WritableComputedRef<SongListDisplayMode> = useUserStorage("searchResultsDisplayMode", "tall");
	const savedPlaylistDisplayMode: WritableComputedRef<SongListDisplayMode> = useUserStorage("savedPlaylistDisplayMode", "tall");

	const textScale = useUserStorage("textScale", 1.0);
	const showArt = useUserStorage("showArt", true);
	const animate = useUserStorage("animate", true);
	const singleKeyShortcuts = useUserStorage("singleKeyShortcuts", true);
	const reducedMotion = usePreferredReducedMotion();
	const canAnimate = computed(() => animate.value && reducedMotion.value != "reduce");

	watchImmediate(textScale, () => {
		document.documentElement.style.fontSize = textScale.value == 1 ? "" : `${100 * textScale.value}%`;
	});

	watchImmediate(canAnimate, () => {
		document.documentElement.setAttribute("data-polaris-motion", canAnimate.value ? "on" : "off");
	});

	watchImmediate([theme, accentBaseHue, accentChromaMultiplier], () => {
		applyTheme(theme.value, accentBaseHue.value, accentChromaMultiplier.value);
	});

	function setTheme(newTheme: Theme) {
		theme.value = newTheme;
	}

	function setTextScale(newScale: number) {
		textScale.value = newScale;
	}

	function setPlaylistCollapsed(isCollapsed: boolean) {
		playlistCollapsed.value = isCollapsed;
	}

	function resetTheme() {
		theme.value = getDefaultTheme();
		pickedAccentHue.value = -1;
		accentChromaMultiplier.value = 1.0;
	}

	return {
		accentBaseHue,
		accentChromaMultiplier,
		polarity,
		theme,
		isTerminal,

		textScale,
		showArt,
		animate,
		canAnimate,
		singleKeyShortcuts,

		albumDisplayMode,
		artistDisplayMode,
		artistListMode,
		playlistCollapsed,
		playlistDisplayMode,
		searchResultsDisplayMode,
		savedPlaylistDisplayMode,

		setPlaylistCollapsed,
		setTextScale,
		setTheme,
		resetTheme,
	};
});

if (import.meta.hot) {
	import.meta.hot.accept(acceptHMRUpdate(usePreferencesStore, import.meta.hot));
}
