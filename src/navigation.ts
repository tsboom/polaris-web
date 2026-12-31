import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";

export interface NavigationItem {
	label: string,
	icon: string,
	pattern: RegExp,
	testID: string,
	url: string,
	// Belongs next to the button to sign out
	isAccount?: boolean,
}

const items: NavigationItem[] = [
	{ label: "Search", icon: "search", pattern: new RegExp("^/search"), testID: "search", url: "/search" },
	{ label: "Files", icon: "folder", pattern: new RegExp("^/files"), testID: "files", url: "/files" },
	{ label: "Artists", icon: "person", pattern: new RegExp("^/artists"), testID: "artists", url: "/artists" },
	{ label: "Albums", icon: "library_music", pattern: new RegExp("^/albums"), testID: "albums", url: "/albums" },
	{ label: "Mixes", icon: "graphic_eq", pattern: new RegExp("^/mixes"), testID: "mixes", url: "/mixes" },
	{ label: "Playlists", icon: "playlist_play", pattern: new RegExp("^/playlist"), testID: "playlists", url: "/playlists" },
	{ label: "Genres", icon: "label", pattern: new RegExp("^/genres"), testID: "genres", url: "/genres" },
	{ label: "Settings", icon: "settings", pattern: new RegExp("^/settings"), testID: "settings", url: "/settings/preferences" },
	{ label: "Profile", icon: "account_circle", pattern: new RegExp("^/profile"), testID: "profile-link", url: "/profile", isAccount: true },
];

export function useNavigation() {
	const route = useRoute();
	const router = useRouter();
	return computed(() => items.map(item => ({
		...item,
		current: item.pattern.test(route.path),
		action: () => { router.push(item.url).catch(err => { }); },
	})));
}
