import { computed, Ref, ref, ShallowRef, shallowRef, watch } from "vue";
import { defineStore, acceptHMRUpdate } from "pinia";

import { pickRandomSong } from "@/random-songs";
import { loadUserValue, saveUserValue } from "@/storage";
import { useCollectionsStore } from "@/stores/collections";
import { useSongsStore } from "@/stores/songs";
import { useUserStore } from "@/stores/user";

// Music that stopped longer ago than this doesn't start again by itself
export const RESUME_LIMIT = 60 * 60 * 1000;

// Milliseconds before asking for a random song again, when that failed
const RANDOM_SONG_RETRY_DELAY = 10 * 1000;

let next_key = 0;

function make_key() {
	next_key += 1;
	return next_key;
}

export type PlaybackOrder = "default" | "random" | "repeat-track" | "repeat-all";

export interface PlaylistEntry {
	key: number,
	path: string,
}

export const usePlaybackStore = defineStore("playback", () => {
	const user = useUserStore();
	const songs = useSongsStore();
	const collections = useCollectionsStore();

	const name = ref("");
	const playlist: ShallowRef<PlaylistEntry[]> = shallowRef([]);
	const currentTrack: Ref<PlaylistEntry | null> = ref(null);
	const currentSong = computed(() => {
		if (!currentTrack.value) {
			return undefined;
		}
		return songs.cache.get(currentTrack.value.path);
	});
	const playbackOrder: Ref<PlaybackOrder> = ref("default");
	const volume = ref(1);
	const elapsedSeconds = ref(0);
	// Picked in advance, so that the next song can be downloaded before it is needed
	const nextRandomTrack: Ref<PlaylistEntry | null> = ref(null);
	// Likewise, from the whole library, for when the playlist is over
	const nextLibraryTrack: Ref<PlaylistEntry | null> = ref(null);
	let libraryRequest: Promise<void> | undefined;
	let libraryRequestedAt = 0;
	const duration = ref(0);
	// Where the playlist was when a song outside of it started
	const interruptedKey: Ref<number | null> = ref(null);

	reset();

	watch(
		() => user.isLoggedIn,
		() => {
			if (user.isLoggedIn) {
				loadFromDisk();
			} else {
				reset();
			}
		},
		{ immediate: true }
	);

	const getVisibility = () => JSON.stringify([user.name, collections.hidden]);
	watch(getVisibility, () => { nextLibraryTrack.value = null; });

	function hasPrevious(): boolean {
		return advance(-1) != null;
	}

	function hasNext(): boolean {
		return advance(1) != null || isLibraryNext();
	}

	// True when nothing is left to play, so that a random song from the library comes next
	function isLibraryNext(): boolean {
		return !!currentTrack.value && playbackOrder.value != "repeat-track" && advance(1) == null;
	}

	function prepareLibraryTrack(): Promise<void> {
		const isUsable = nextLibraryTrack.value && nextLibraryTrack.value.path != currentTrack.value?.path;
		if (isUsable) {
			return Promise.resolve();
		}
		nextLibraryTrack.value = null;
		if (!libraryRequest) {
			libraryRequestedAt = Date.now();
			libraryRequest = requestLibraryTrack().finally(() => { libraryRequest = undefined; });
		}
		return libraryRequest;
	}

	async function requestLibraryTrack() {
		const visibility = getVisibility();
		try {
			const path = await pickRandomSong(currentTrack.value?.path);
			if (path != undefined && getVisibility() == visibility) {
				songs.request([path]);
				nextLibraryTrack.value = { key: make_key(), path };
			}
		} catch (e) {
			// Asked again later
		}
	}

	function advance(delta: number): PlaylistEntry | null {
		const order = playbackOrder.value;
		const tracks = playlist.value;
		const numTracks = tracks.length;

		let newTrack = null;
		if (numTracks > 0) {
			if (order == "random") {
				const picked = nextRandomTrack.value;
				newTrack = delta > 0 && picked && tracks.find(t => t.key == picked.key) || pickRandomTrack(tracks);
			} else if (order == "repeat-track") {
				newTrack = currentTrack.value || tracks[0];
			} else {
				const currentTrackIndex = tracks.findIndex(t => t.key == currentTrack.value?.key);
				const interruptedIndex = tracks.findIndex(t => t.key == interruptedKey.value);

				if (currentTrackIndex < 0 && interruptedIndex < 0) {
					newTrack = tracks[0];
				} else {
					// Going back from a song outside the playlist returns to the one it interrupted
					const newTrackIndex = currentTrackIndex >= 0 ? currentTrackIndex + delta : interruptedIndex + Math.max(0, delta);
					if (newTrackIndex >= 0 && newTrackIndex < numTracks) {
						newTrack = tracks[newTrackIndex];
					} else if (order == "repeat-all") {
						if (delta > 0) {
							newTrack = tracks[0];
						} else {
							newTrack = tracks[numTracks - 1];
						}
					}
				}
			}
		}

		return newTrack;
	}

	function pickRandomTrack(tracks: PlaylistEntry[]): PlaylistEntry {
		return tracks[Math.floor(Math.random() * tracks.length)];
	}

	// The song that will play after the current one, if nothing changes until then
	function peekNext(): PlaylistEntry | null {
		if (playbackOrder.value == "random" && playlist.value.length) {
			const picked = nextRandomTrack.value;
			if (!picked || !playlist.value.some(t => t.key == picked.key)) {
				nextRandomTrack.value = pickRandomTrack(playlist.value);
			}
		}
		if (!isLibraryNext()) {
			return advance(1);
		}
		if (Date.now() - libraryRequestedAt > RANDOM_SONG_RETRY_DELAY || nextLibraryTrack.value) {
			prepareLibraryTrack();
		}
		return nextLibraryTrack.value;
	}

	function play(track: PlaylistEntry) {
		interruptedKey.value = null;
		if (track != currentTrack.value) {
			currentTrack.value = track;
			elapsedSeconds.value = 0;
		}
		savePlaybackState();
	}

	// Where the playlist is now, including while a song outside of it plays
	function getPlaylistKey(): number | null {
		const isInPlaylist = playlist.value.some(t => t.key == currentTrack.value?.key);
		return isInPlaylist && currentTrack.value ? currentTrack.value.key : interruptedKey.value;
	}

	// Plays a song without changing the playlist, which continues afterwards
	function playAlone(path: string) {
		const interrupted = getPlaylistKey();
		currentTrack.value = null; // The same song starts over
		play({ key: make_key(), path });
		interruptedKey.value = interrupted;
		savePlaybackState();
	}

	// One song leaves the playlist alone. Several songs replace it.
	function playSelection(paths: string[]) {
		if (paths.length == 1) {
			playAlone(paths[0]);
		} else if (paths.length) {
			clear();
			stop();
			queueTracks(paths);
		}
	}

	function stop() {
		interruptedKey.value = null;
		currentTrack.value = null;
		elapsedSeconds.value = 0;
		savePlaybackState();
	}

	function next(): PlaylistEntry | null {
		const isFromLibrary = isLibraryNext();
		const newTrack = isFromLibrary ? nextLibraryTrack.value : advance(1);
		nextRandomTrack.value = null;
		if (newTrack) {
			// Songs from the library leave the playlist alone, which continues if more is added to it
			interruptedKey.value = isFromLibrary ? getPlaylistKey() : null;
			if (isFromLibrary) {
				nextLibraryTrack.value = null;
				libraryRequestedAt = 0;
			}
			currentTrack.value = newTrack;
			elapsedSeconds.value = 0;
		}
		savePlaybackState();
		return newTrack;
	}

	// Like next(), but waits for a random song from the library if that is what comes next
	async function nextWhenReady(): Promise<PlaylistEntry | null> {
		if (!isLibraryNext()) {
			return next();
		}
		const track = currentTrack.value;
		const seconds = elapsedSeconds.value;
		// Without waiting when possible, as phones may not let a song start later
		if (!nextLibraryTrack.value || nextLibraryTrack.value.path == track?.path) {
			await prepareLibraryTrack();
			// Someone may have played something else, or the same song again, in the meantime
			if (currentTrack.value != track || elapsedSeconds.value < seconds) {
				return null;
			}
		}
		return next();
	}

	function previous(): PlaylistEntry | null {
		const newTrack = advance(-1);
		if (newTrack) {
			interruptedKey.value = null;
			currentTrack.value = newTrack;
			elapsedSeconds.value = 0;
		}
		savePlaybackState();
		return newTrack;
	}

	function clear() {
		playlist.value = [];
		name.value = "";
		savePlaylist();
	}

	function reorder(movedTracks: PlaylistEntry[], newPosition: number) {
		const oldPlaylist = playlist.value;
		let newPlaylist: PlaylistEntry[] = [];
		let movedSet = new Set(movedTracks);
		let insertLocation = oldPlaylist.length - movedTracks.length;

		for (let i = 0; i < oldPlaylist.length; i++) {
			if (newPlaylist.length == newPosition) {
				insertLocation = newPlaylist.length;
			}
			if (!movedSet.has(oldPlaylist[i])) {
				newPlaylist.push(oldPlaylist[i]);
			}
		}

		newPlaylist.splice(insertLocation, 0, ...movedTracks);

		playlist.value = newPlaylist;
		savePlaylist();
	}

	function removeTracks(entriesToRemove: PlaylistEntry[]) {
		let removeKeys = new Set(entriesToRemove.map(e => e.key));
		playlist.value = playlist.value.filter(e => !removeKeys.has(e.key));
		savePlaylist();
	}

	function enqueue(tracks: string[], index: number) {
		const playbackStarted = !!currentTrack.value;
		const playbackFinished = !!currentTrack.value && elapsedSeconds.value >= duration.value && advance(1) == null;
		let newPlaylist = [...playlist.value];
		newPlaylist.splice(index, 0, ...tracks.map(s => { return { key: make_key(), path: s } }));
		playlist.value = newPlaylist;
		if (playbackFinished || !playbackStarted) {
			next();
		}
	}

	function queueTracks(tracks: string[], index?: number) {
		enqueue(tracks, index != undefined ? index : playlist.value.length);
		savePlaylist();
	}

	// Replaces the playlist, but not the current song
	function openPlaylist(newName: string, tracks: string[]) {
		interruptedKey.value = null;
		playlist.value = tracks.map(path => { return { key: make_key(), path } });
		name.value = newName;
		songs.request(tracks);
		savePlaylist();
	}

	function reset() {
		name.value = "";
		playbackOrder.value = "default";
		currentTrack.value = null;
		interruptedKey.value = null;
		playlist.value = [];
		nextLibraryTrack.value = null;
		elapsedSeconds.value = 0;
	}

	function loadFromDisk() {
		const paths: string[] = loadUserValue("playlist", []);
		const outsidePath = loadUserValue("songOutsidePlaylist", "");
		songs.request(outsidePath ? [outsidePath, ...paths] : paths);

		playlist.value = paths.map(p => { return { key: make_key(), path: p } });
		playbackOrder.value = loadUserValue("playbackOrder", "default");
		currentTrack.value = playlist.value[loadUserValue("currentTrackIndex", 0)] || null;
		interruptedKey.value = null;
		if (outsidePath) {
			interruptedKey.value = currentTrack.value?.key ?? null;
			currentTrack.value = { key: make_key(), path: outsidePath };
		}
		elapsedSeconds.value = loadUserValue("elapsedSeconds", 0);
		name.value = loadUserValue("playlistName", "");

		const savedVolume = loadUserValue("volume", 1.0);
		volume.value = isNaN(savedVolume) ? 1 : savedVolume;
	}

	function savePlaybackState() {
		let currentTrackIndex = playlist.value.findIndex(t => t.key == currentTrack.value?.key);
		const isAlone = !!currentTrack.value && currentTrackIndex < 0;
		if (isAlone) {
			currentTrackIndex = playlist.value.findIndex(t => t.key == interruptedKey.value);
		}
		saveUserValue("currentTrackIndex", currentTrackIndex);
		saveUserValue("playbackOrder", playbackOrder.value);
		saveUserValue("songOutsidePlaylist", isAlone ? currentTrack.value!.path : "");
		saveUserValue("elapsedSeconds", elapsedSeconds.value);
		saveUserValue("volume", volume.value);
	}

	function savePlaylist() {
		if (saveUserValue("playlist", playlist.value.map(e => e.path))) {
			saveUserValue("playlistName", name.value);
			savePlaybackState();
		}
	}

	// Remembers when music last played, unless it was stopped on purpose
	function setPlaying(isPlaying: boolean) {
		saveUserValue("playingAt", isPlaying ? Date.now() : 0);
	}

	// True after the page closed, reloaded or crashed in the middle of a song
	function wasInterrupted(): boolean {
		return !!currentTrack.value && Date.now() - loadUserValue("playingAt", 0) < RESUME_LIMIT;
	}

	function setDuration(seconds: number) {
		duration.value = seconds;
	}

	function setElapsedSeconds(seconds: number) {
		elapsedSeconds.value = seconds;
		savePlaybackState();
	}

	function setName(newName: string) {
		name.value = newName;
		savePlaylist();
	}

	function setPlaybackOrder(order: PlaybackOrder) {
		playbackOrder.value = order;
		savePlaybackState();
	}

	function setVolume(newVolume: number) {
		volume.value = newVolume;
		savePlaybackState();
	}

	function shuffle() {
		let shuffled = [...playlist.value];
		for (let i = shuffled.length - 1; i > 0; i--) {
			let j = Math.floor(Math.random() * (i + 1));
			[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
		}
		playlist.value = shuffled;
		savePlaylist();
	}

	return {
		currentSong,
		currentTrack,
		duration,
		elapsedSeconds,
		name,
		playbackOrder,
		playlist,
		volume,

		clear,
		hasPrevious,
		hasNext,
		next,
		nextWhenReady,
		openPlaylist,
		peekNext,
		play,
		playAlone,
		playSelection,
		previous,
		queueTracks,
		removeTracks,
		reorder,
		setDuration,
		setElapsedSeconds,
		setPlaybackOrder,
		setPlaying,
		setName,
		setVolume,
		shuffle,
		stop,
		wasInterrupted,
	};
});

if (import.meta.hot) {
	import.meta.hot.accept(acceptHMRUpdate(usePlaybackStore, import.meta.hot));
}
