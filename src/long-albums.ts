import { AlbumHeader, Song } from "@/api/dto";
import { getAlbums, getLongAlbums, get_songs, listAllSongs } from "@/api/endpoints";

const MIN_SONGS = 5;
const MIN_DURATION = 30 * 60; // Exclusive
const BATCH_SIZE = 2000;
const MIN_REFRESH_INTERVAL = 30 * 1000;
const STORAGE_KEY = "lpSizes";

interface AlbumSize {
	// Songs with different names. Remixes and other versions of a song don't count.
	numSongs: number,
	// The same recording may be there several times, such as in different file types, and counts once
	duration: number,
}

const VERSION = /\b(remix(es|ed)?|rmx|re-?edit|edit|mix|dub|version|instrumental|a ?cap+ell?a|live|remaster(ed)?|rework|bootleg|vip|demo|extended|reprise|flip|refix|remake)\b/;

// "Song (Someone Remix)", "Song [Live]", "Song - Radio Edit" and "Song feat. Someone" are all "song"
function getSongName(title: string) {
	const name = title
		.replace(/\([^()]*\)|\[[^[\]]*\]/g, " ")
		.replace(/\s(feat|ft|featuring)\b.*$/, "")
		.replace(/\s+[-–—]\s+(.*)$/, (all, end) => VERSION.test(end) ? "" : all)
		.replace(/\s+/g, " ")
		.trim();
	return name || title;
}

export function countDifferentSongs(titles: string[]) {
	const names = new Set(titles.map(title => getSongName(title.trim().toLowerCase())));
	// "Song Someone Remix", next to "Song"
	const isVersion = (name: string) => VERSION.test(name)
		&& [...names].some(other => other != name && name.startsWith(other + " ") && VERSION.test(name.slice(other.length)));
	return [...names].filter(name => !isVersion(name)).length;
}

type AlbumSizes = Map<string, AlbumSize>;

// Album listings from the Polaris API don't mention how many songs are in each album, or how long they are.
// Requesting details for each album would be too slow, so work it out from all songs in the collection.
let sizes: Promise<AlbumSizes> | undefined;
let requestedAt = 0;
// Sizes from the last visit, used until the current ones have been received
let savedSizes = loadSizes();

function makeKey(name: string, artists: string[]) {
	return JSON.stringify([name, artists]);
}

async function fetchSizes(): Promise<AlbumSizes> {
	const { paths, first_songs } = await listAllSongs();
	const known = new Set(first_songs.map(s => s.path));
	const remaining = paths.filter(p => !known.has(p));

	const albums = new Map<string, Map<string, number>>();
	const addSongs = (songs: Song[]) => {
		for (const { path, title, album, artists, album_artists, duration } of songs) {
			const mainArtists = album_artists?.length ? album_artists : artists;
			if (!album || !mainArtists?.length) {
				continue;
			}
			const key = makeKey(album, mainArtists);
			const durations = albums.get(key) || new Map<string, number>();
			const titleKey = (title || path).trim().toLowerCase();
			durations.set(titleKey, Math.max(durations.get(titleKey) || 0, duration || 0));
			albums.set(key, durations);
		}
	};

	const batches: Promise<{ songs: Song[] }>[] = [];
	for (let i = 0; i < remaining.length; i += BATCH_SIZE) {
		batches.push(get_songs(remaining.slice(i, i + BATCH_SIZE)));
	}
	addSongs(first_songs);
	(await Promise.all(batches)).forEach(batch => addSongs(batch.songs));

	const sizes: AlbumSizes = new Map([...albums].map(([key, durations]) => [key, {
		numSongs: countDifferentSongs([...durations.keys()]),
		duration: [...durations.values()].reduce((sum, duration) => sum + duration, 0),
	}]));
	saveSizes(sizes);
	return sizes;
}

function saveSizes(sizes: AlbumSizes) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify([...sizes].map(([key, s]) => [key, s.numSongs, s.duration])));
	} catch (e) {
		console.log("Could not write album sizes to local storage");
	}
}

function loadSizes(): AlbumSizes | undefined {
	try {
		const saved: [string, number, number][] = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
		return saved.length ? new Map(saved.map(([key, numSongs, duration]) => [key, { numSongs, duration }])) : undefined;
	} catch (e) {
		return undefined;
	}
}

function getSizes(refresh = false) {
	if (!sizes || (refresh && Date.now() - requestedAt > MIN_REFRESH_INTERVAL)) {
		requestedAt = Date.now();
		const request = fetchSizes();
		request.catch(() => {
			if (sizes == request) {
				sizes = undefined;
			}
		});
		sizes = request;
	}
	return sizes;
}

// Leaves out singles, EPs and other short releases
export async function listLongAlbums(): Promise<AlbumHeader[]> {
	try {
		return await getLongAlbums();
	} catch (e) {
		// Older servers don't have this. Working it out here means downloading details of every song.
		if (e instanceof Response && (e.status == 404 || e.status == 405)) {
			return filterLongAlbums(await getAlbums());
		}
		throw e;
	}
}

async function filterLongAlbums(albums: AlbumHeader[]): Promise<AlbumHeader[]> {
	const getKey = (album: AlbumHeader) => makeKey(album.name, album.main_artists || []);
	const request = getSizes();
	request.then(() => savedSizes = undefined, () => { });
	let known = savedSizes || await request;
	if (savedSizes && albums.some(a => !known.has(getKey(a)))) {
		known = await request;
	}
	if (albums.some(a => !known.has(getKey(a)))) {
		// The collection has changed
		known = await getSizes(true);
	}
	return albums.filter(a => {
		const size = known.get(getKey(a));
		return !!size && size.numSongs >= MIN_SONGS && size.duration > MIN_DURATION;
	});
}
