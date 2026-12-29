import { AlbumHeader, Song } from "@/api/dto";
import { get_songs, listAllSongs } from "@/api/endpoints";

const MIN_SONGS = 5;
const MIN_DURATION = 30 * 60; // Exclusive
const BATCH_SIZE = 2000;
const MIN_REFRESH_INTERVAL = 30 * 1000;

interface AlbumSize {
	numSongs: number,
	duration: number,
}

type AlbumSizes = Map<string, AlbumSize>;

// Album listings from the Polaris API don't mention how many songs are in each album, or how long they are.
// Requesting details for each album would be too slow, so work it out from all songs in the collection.
let sizes: Promise<AlbumSizes> | undefined;
let requestedAt = 0;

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

	addSongs(first_songs);
	for (let i = 0; i < remaining.length; i += BATCH_SIZE) {
		addSongs((await get_songs(remaining.slice(i, i + BATCH_SIZE))).songs);
	}
	return sizes;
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
	let known = await getSizes();
	if (albums.some(a => !known.has(getKey(a)))) {
		// The collection has changed
		known = await getSizes(true);
	}
	return albums.filter(a => {
		const size = known.get(getKey(a));
		return !size || size.numSongs >= MIN_SONGS || size.duration > MIN_DURATION;
	});
}
