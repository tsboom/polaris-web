import {
	Account,
	Album,
	AlbumGenres,
	AlbumHeader,
	AlbumKey,
	API_ARRAY_SEPARATOR,
	Artist,
	ArtistHeader,
	Authorization,
	BrowserEntry,
	Genre,
	GenreHeader,
	IndexStatus,
	InitialSetup,
	Listener,
	Mixes,
	MountDir,
	NewSettings,
	NewUser,
	Peaks,
	Play,
	Playlist,
	PlaylistHeader,
	SavePlaylistInput,
	ServerSongTags,
	Settings,
	Song,
	SongList,
	User,
	UserUpdate,
} from "@/api/dto";
import { rememberAlbums } from "@/known-albums";
import { useCollectionsStore } from "@/stores/collections";
import { useSongsStore } from "@/stores/songs";
import { useUserStore } from "@/stores/user";

async function request(endpoint: string, options?: RequestInit): Promise<Response> {
	const user = useUserStore();

	if (!options) {
		options = {};
	}

	options.headers = new Headers(options.headers);
	if (user.isLoggedIn) {
		options.headers.set("Authorization", "Bearer " + getAuthToken());
	}
	options.headers.set("Accept-Version", "8")
	const { hidden } = useCollectionsStore();
	if (user.isLoggedIn && hidden.length) {
		// Headers can't have other characters
		const names = JSON.stringify(hidden).replace(/[^\x20-\x7e]/g, c => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
		options.headers.set("X-Hidden-Collections", names);
	}

	const response = await fetch("api" + endpoint, options);
	if (response.status == 401) {
		user.logout();
	}

	if (!response.ok) {
		throw response;
	}

	return response;
}

function getAuthToken(): string | undefined {
	return useUserStore().authToken;
}

// Basic

export async function initialSetup(): Promise<InitialSetup> {
	return (await request("/initial_setup")).json();
}

export async function login(username: string, password: string): Promise<Authorization> {
	const response = await request("/auth", {
		method: "POST",
		body: JSON.stringify({ username: username, password: password }),
		headers: { "Content-type": "application/json" },
	});
	return response.json();
}

// Config

export async function getSettings(): Promise<Settings> {
	return (await request("/settings")).json();
}

export async function putSettings(settings: NewSettings): Promise<void> {
	await request("/settings", {
		method: "PUT",
		body: JSON.stringify(settings),
		headers: { "Content-Type": "application/json" },
	});
}

// Names of the mount directories, for users who can't see the rest of them
export async function getCollections(): Promise<string[]> {
	return (await request("/collections")).json();
}

export async function getMountDirs(): Promise<MountDir[]> {
	return (await request("/mount_dirs")).json();
}

export async function putMountDirs(mountDirs: MountDir[]): Promise<void> {
	await request("/mount_dirs", {
		method: "PUT",
		body: JSON.stringify(mountDirs),
		headers: { "Content-Type": "application/json" },
	});
}

export async function triggerIndex(): Promise<void> {
	await request("/trigger_index", { method: "POST" });
}

export async function getIndexStatus(): Promise<IndexStatus> {
	return (await request("/index_status")).json();
}

// Users

export async function getUsers(): Promise<User[]> {
	return (await request("/users")).json();
}

export async function createUser(newUser: NewUser): Promise<void> {
	await request("/user", {
		method: "POST",
		body: JSON.stringify(newUser),
		headers: { "Content-Type": "application/json" },
	});
}

export async function updateUser(name: string, userUpdate: UserUpdate): Promise<void> {
	await request("/user/" + name, {
		method: "PUT",
		body: JSON.stringify(userUpdate),
		headers: { "Content-Type": "application/json" },
	});
}

export async function deleteUser(name: string) {
	await request("/user/" + name, { method: "DELETE" });
}

export async function getAccount(): Promise<Account> {
	return (await request("/account")).json();
}

export async function putDisplayName(displayName: string): Promise<void> {
	await request("/account/display_name", {
		method: "PUT",
		body: JSON.stringify({ display_name: displayName }),
		headers: { "Content-Type": "application/json" },
	});
}

// Signs out every other device, and returns what this one needs to stay signed in
export async function putPassword(currentPassword: string, newPassword: string): Promise<Authorization> {
	const response = await request("/account/password", {
		method: "PUT",
		body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
		headers: { "Content-Type": "application/json" },
	});
	return response.json();
}

// What the current user has listened to, most recent first
export async function getHistory(count: number, before?: number): Promise<Play[]> {
	return (await request(`/history?count=${count}${before != undefined ? `&before=${before}` : ""}`)).json();
}

// File browser

export async function browse(path: string): Promise<BrowserEntry[]> {
	const songs = useSongsStore();
	const response = await request("/browse/" + encodeURIComponent(path));
	return await response.json().then((entries: BrowserEntry[]) => {
		songs.request(entries.filter(e => !e.is_directory).map(e => e.path));
		return entries;
	});
}

export async function flatten(path: string): Promise<SongList> {
	const songs = useSongsStore();
	const response = await request("/flatten/" + encodeURIComponent(path));

	const songList = response.json().then((list: SongList) => {
		songs.ingest(list.first_songs);
		songs.request(list.paths);
		return list;
	});

	return await songList;
}

export async function listAllSongs(): Promise<SongList> {
	return (await request("/flatten")).json();
}

// Semantic

export async function getGenres(): Promise<GenreHeader[]> {
	const response = await request("/genres");
	return await response.json();
}

export async function getGenre(name: string): Promise<Genre> {
	const response = await request(`/genre/${encodeURIComponent(name)}`);
	return await response.json();
}

export async function getGenreAlbums(name: string): Promise<AlbumHeader[]> {
	const response = await request(`/genre/${encodeURIComponent(name)}/albums`);
	return rememberAlbums(await response.json());
}

export async function getGenreArtists(name: string): Promise<ArtistHeader[]> {
	const response = await request(`/genre/${encodeURIComponent(name)}/artists`);
	return await response.json();
}

export async function getGenreSongs(genre: string): Promise<SongList> {
	const songs = useSongsStore();
	const response = await request(`/genre/${encodeURIComponent(genre)}/songs`);
	const songList = response.json().then((list: SongList) => {
		songs.ingest(list.first_songs);
		songs.request(list.paths);
		return list;
	});
	return await songList;
}

export async function getAlbums(): Promise<AlbumHeader[]> {
	const response = await request("/albums");
	return rememberAlbums(await response.json());
}

export async function getNumAlbums(): Promise<number> {
	return (await request("/albums/count")).json();
}

// In no particular order
export async function getAlbumGenres(): Promise<AlbumGenres[]> {
	return (await request("/albums/genres")).json();
}

export async function getLongAlbums(): Promise<AlbumHeader[]> {
	const response = await request("/albums/long");
	return rememberAlbums(await response.json());
}

// Files longer than 30 minutes
export async function getMixes(): Promise<Mixes> {
	const songs = useSongsStore();
	const list: Mixes = await (await request("/mixes")).json();
	songs.ingest(list.first_songs);
	songs.request(list.paths);
	return list;
}

export async function getRandomAlbums(seed: number, offset: number, count: number): Promise<AlbumHeader[]> {
	const response = await request(`/albums/random?seed=${seed}&offset=${offset}&count=${count}`);
	return rememberAlbums(await response.json());
}

export async function getRecentAlbums(offset: number, count: number): Promise<AlbumHeader[]> {
	const response = await request(`/albums/recent?offset=${offset}&count=${count}`);
	return rememberAlbums(await response.json());
}

export async function getArtists(): Promise<ArtistHeader[]> {
	const response = await request("/artists");
	return await response.json();
}

export async function getArtist(name: string): Promise<Artist> {
	const response = await request(`/artist/${encodeURIComponent(name)}`);
	const artist: Artist = await response.json();
	rememberAlbums(artist.albums);
	return artist;
}

export async function getAlbum(albumKey: AlbumKey): Promise<Album> {
	const songs = useSongsStore();
	const response = await request("/album/" + encodeURIComponent(albumKey.name || "") + "/by/" + encodeURIComponent(albumKey.artists.join(API_ARRAY_SEPARATOR)));
	return await response.json().then((album: Album) => {
		songs.ingest(album.songs);
		return album;
	});
}

// Search

export async function search(query: string): Promise<SongList> {
	const songs = useSongsStore();
	const response = await request("/search/" + encodeURIComponent(query));

	const songList = response.json().then((list: SongList) => {
		songs.ingest(list.first_songs);
		songs.request(list.paths);
		return list;
	});

	return await songList;
}

export async function getVersion(): Promise<{ major: number, minor: number }> {
	return (await request("/version")).json();
}

// Playlist management

export async function listPlaylists(): Promise<PlaylistHeader[]> {
	return (await request("/playlists")).json();
}

// Resolves to undefined when the server predates public playlists (API version 8.2)
export async function listPublicPlaylists(): Promise<PlaylistHeader[] | undefined> {
	try {
		return await (await request("/playlists/public")).json();
	} catch (e) {
		if (e instanceof Response && e.status == 404) {
			return undefined;
		}
		throw e;
	}
}

// Specify an owner to retrieve a public playlist, or omit it for playlists from the current user
export async function getPlaylist(name: string, owner?: string): Promise<Playlist> {
	const songs = useSongsStore();
	const endpoint = owner ? `/playlists/public/${encodeURIComponent(owner)}/` : "/playlist/";
	const response = await request(endpoint + encodeURIComponent(name));
	return await response.json().then((playlist: Playlist) => {
		songs.ingest(playlist.songs.first_songs);
		songs.request(playlist.songs.paths);
		return playlist;
	});
}

export async function putPlaylist(name: string, tracks: string[], isPublic?: boolean, description?: string): Promise<void> {
	let playlist: SavePlaylistInput = { tracks: tracks, is_public: isPublic, description };
	await request("/playlist/" + encodeURIComponent(name), {
		method: "PUT",
		body: JSON.stringify(playlist),
		headers: { "Content-Type": "application/json" },
	});
}

export async function putPlaylistVisibility(name: string, isPublic: boolean): Promise<void> {
	await request(`/playlist/${encodeURIComponent(name)}/visibility`, {
		method: "PUT",
		body: JSON.stringify({ is_public: isPublic }),
		headers: { "Content-Type": "application/json" },
	});
}

export async function putPlaylistDescription(name: string, description: string): Promise<void> {
	await request(`/playlist/${encodeURIComponent(name)}/description`, {
		method: "PUT",
		body: JSON.stringify({ description }),
		headers: { "Content-Type": "application/json" },
	});
}

export async function deletePlaylist(name: string): Promise<void> {
	await request("/playlist/" + encodeURIComponent(name), { method: "DELETE" });
}

export async function exportPlaylists(): Promise<{ filename: string, payload: Blob }> {
	const response = await request("/playlists/export");
	const parseFilename = /(filename="?([\w\-\.]+)"?)|(filename\*=UTF-8''([\w\-\.]+))/i;
	const match = response.headers.get("Content-Disposition")?.match(parseFilename);
	let filename = "playlists.zip";
	if (match) {
		filename = match[2] || match[4];
	}
	return { filename, payload: await response.blob() };
}

export async function importPlaylists(files: { filename: string, content: Blob }[]): Promise<void> {
	const formData = new FormData();
	for (let { filename, content } of files) {
		formData.append(filename, content);
	}
	await request("/playlists/import", {
		method: "PUT",
		body: formData,
	});
}

// Media 

export async function get_songs(paths: string[]): Promise<{ songs: Song[], not_found: string[] }> {
	const response = await request("/songs", {
		method: "POST",
		body: JSON.stringify({ paths: [...new Set(paths).values()] }),
		headers: { "Content-Type": "application/json" },
	});
	return await response.json();
}

export async function requestSongTags(paths: string[]): Promise<ServerSongTags[]> {
	const response = await request("/song_tags", {
		method: "POST",
		body: JSON.stringify({ paths }),
		headers: { "Content-Type": "application/json" },
	});
	return response.json();
}

export async function get_peaks(path: string): Promise<Peaks> {
	const response = await request(`/peaks/${encodeURIComponent(path)}`, { method: "GET" });
	return await response.arrayBuffer().then((buffer) => new Uint8Array(buffer));
}

// Tells the server what is being played, and returns everyone who is online
export async function reportListening(clientId: string, song: string | undefined): Promise<Listener[]> {
	const response = await request("/listening", {
		method: "POST",
		body: JSON.stringify({ client_id: clientId, song }),
		headers: { "Content-Type": "application/json" },
	});
	return response.json();
}

export function makeAudioURL(path: string) {
	return "api/audio/" + encodeURIComponent(path) + "?auth_token=" + getAuthToken();
}

// The server converts AIFF files to WAV for playback. This gives the exact content of the file, with all its tags.
export function makeOriginalFileURL(path: string) {
	return makeAudioURL(path) + "&original=true";
}

export function makeThumbnailURL(path: string, size: "tiny" | "small" | "large" | "native") {
	size = size || "small";
	return `api/thumbnail/${encodeURIComponent(path)}?size=${size}&pad=false&auth_token=${getAuthToken()}`;
}
