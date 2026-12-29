import { defineStore, acceptHMRUpdate } from "pinia";
import { computed, markRaw, Ref, ref } from "vue";

import { Playlist, PlaylistHeader } from "@/api/dto";
import { deletePlaylist as doDeletePlaylist, getPlaylist, listPlaylists, listPublicPlaylists, importPlaylists as doImportPlaylists, putPlaylist, putPlaylistVisibility } from "@/api/endpoints";
import { usePlaybackStore } from "./playback";
import { useUserStore } from "./user";

export type PlaylistsState = {
	listing: PlaylistHeader[];
};

// Avoids overwriting one's own playlists when saving a copy of someone else's
export function makePlaybackName(name: string, owner?: string) {
	return owner ? `${name} (${owner})` : name;
}

export const usePlaylistsStore = defineStore("playlists", () => {

	const user = useUserStore();

	// Playlists from the current user
	const listing: Ref<PlaylistHeader[]> = ref([]);
	// Public playlists from all users, if supported by the server
	const publicListing: Ref<PlaylistHeader[] | undefined> = ref();
	const canShare = computed(() => publicListing.value != undefined);
	const sharedByOthers = computed(() => (publicListing.value || []).filter(p => p.owner != user.name));

	const playlists: Ref<Map<string, Playlist>> = ref(new Map());

	async function fetchList() {
		[listing.value, publicListing.value] = await Promise.all([listPlaylists(), listPublicPlaylists()]);
		return listing.value;
	}

	function makeKey(name: string, owner?: string) {
		return JSON.stringify([owner, name]);
	}

	function find(name: string, owner?: string) {
		return playlists.value.get(makeKey(name, owner));
	}

	async function fetchPlaylist(name: string, owner?: string) {
		const playlist = markRaw(await getPlaylist(name, owner));
		playlists.value.set(makeKey(name, owner), playlist);
		return playlist;
	}

	async function setVisibility(name: string, isPublic: boolean) {
		await putPlaylistVisibility(name, isPublic);
		const playlist = find(name);
		if (playlist) {
			playlists.value.set(makeKey(name), markRaw({ ...playlist, is_public: isPublic }));
		}
		await fetchList();
	}

	async function save(isPublic?: boolean) {
		const playback = usePlaybackStore();
		const name = playback.name;
		await putPlaylist(name, playback.playlist.map(e => e.path), isPublic);
		await Promise.all([fetchList(), fetchPlaylist(name)]);
	}

	async function deletePlaylist(name: string) {
		await doDeletePlaylist(name);
		await fetchList();
	}

	async function importPlaylists(files: { filename: string, content: Blob }[]) {
		await doImportPlaylists(files);
		await fetchList();
	}

	return {
		canShare,
		listing,
		sharedByOthers,

		deletePlaylist,
		fetchList,
		fetchPlaylist,
		find,
		importPlaylists,
		save,
		setVisibility,
	};
});

if (import.meta.hot) {
	import.meta.hot.accept(acceptHMRUpdate(usePlaylistsStore, import.meta.hot));
}
