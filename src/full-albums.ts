import { AlbumHeader, Song } from "@/api/dto";
import { get_songs, listAllSongs } from "@/api/endpoints";

const MIN_SONGS = 5;
const MIN_DURATION = 30 * 60; // Exclusive
const BATCH_SIZE = 2000;
const MIN_REFRESH_INTERVAL = 30 * 1000;
const STORAGE_KEY = "albumSizes";

interface AlbumSize {
	numSongs: number,
	duration: number,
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

	const sizes: AlbumSizes = new Map();
	const addSongs = (songs: Song[]) => {
		for (const { album, artists, album_artists, duration } of songs) {
			const mainArtists = album_artists?.length ? album_artists : artists;
			if (!album || !mainArtists?.length) {
				continue;
			}
			const key = makeKey(album, mainArtists);
			const size = sizes.get(key) || { numSongs: 0, duration: 0 };
			size.numSongs += 1;
			size.duration += duration || 0;
			sizes.set(key, size);
		}
	};

	const batches: Promise<{ songs: Song[] }>[] = [];
	for (let i = 0; i < remaining.length; i += BATCH_SIZE) {
		batches.push(get_songs(remaining.slice(i, i + BATCH_SIZE)));
	}
	addSongs(first_songs);
	(await Promise.all(batches)).forEach(batch => addSongs(batch.songs));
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

// Leaves out singles and other short releases
export async function filterFullAlbums(albums: AlbumHeader[]): Promise<AlbumHeader[]> {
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
		return !size || size.numSongs >= MIN_SONGS || size.duration > MIN_DURATION;
	});
}
