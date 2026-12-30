import { computed, ref, Ref } from "vue";

import { AlbumGenres, AlbumHeader, ArtistHeader } from "@/api/dto";
import { getAlbumGenres } from "@/api/endpoints";
import { makeAlbumId } from "@/known-albums";
import { useCollectionsStore } from "@/stores/collections";

export interface TagFilters {
	// Several genres can be separated by commas
	genre: string,
	from: string,
	to: string,
}

export interface YearRange {
	from: number,
	to: number,
}

export function makeTagFilters(): TagFilters {
	return { genre: "", from: "", to: "" };
}

export function parseGenres(text: string): string[] {
	return text.toLowerCase().split(",").map(g => g.trim()).filter(g => g);
}

// Undefined when there is nothing to filter, such as while a year is being typed
export function parseYears({ from, to }: TagFilters): YearRange | undefined {
	const parse = (text: string) => /^\s*\d{4}\s*$/.test(text) ? parseInt(text) : undefined;
	const [start, end] = [parse(from), parse(to)];
	return start == undefined && end == undefined ? undefined : { from: start ?? -Infinity, to: end ?? Infinity };
}

export function hasGenre(wanted: string[], genres: string[]) {
	return !wanted.length || genres.some(genre => wanted.some(w => genre.toLowerCase().includes(w)));
}

export function isInYears(range: YearRange | undefined, year: number | undefined) {
	return !range || (year != undefined && year >= range.from && year <= range.to);
}

let albums: Promise<AlbumGenres[]> | undefined;
let requestedAt = 0;
let requestedFor = "";
const MAX_AGE = 5 * 60 * 1000;

function requestAlbums() {
	const hidden = JSON.stringify(useCollectionsStore().hidden);
	if (!albums || requestedFor != hidden || Date.now() - requestedAt > MAX_AGE) {
		requestedAt = Date.now();
		requestedFor = hidden;
		const request = getAlbumGenres();
		request.catch(() => {
			if (albums == request) {
				albums = undefined;
			}
		});
		albums = request;
	}
	return albums;
}

// Filters albums, artists and genres by the genres and years of the albums in the collection
export function useTagFilters(filters: Ref<TagFilters>) {
	const genres = computed(() => parseGenres(filters.value.genre));
	const years = computed(() => parseYears(filters.value));
	const isActive = computed(() => !!genres.value.length || !!years.value);

	const albums = ref<AlbumGenres[]>();
	const failed = ref(false);
	// Only needed once something is typed
	async function load() {
		try {
			failed.value = false;
			albums.value = await requestAlbums();
		} catch (e) {
			failed.value = true;
		}
	}

	const genresByAlbum = computed(() => new Map(albums.value?.map(a => [makeAlbumId(a.name, a.main_artists), a.genres])));
	const albumsInYears = computed(() => albums.value?.filter(a => isInYears(years.value, a.year)) || []);
	const artistsInYears = computed(() => new Set(albumsInYears.value.flatMap(a => a.main_artists || [])));
	const genresInYears = computed(() => new Set(albumsInYears.value.flatMap(a => a.genres)));

	return {
		failed, genres, isActive, load, years,
		matchesAlbum: (album: AlbumHeader) => isInYears(years.value, album.year)
			&& (!genres.value.length || hasGenre(genres.value, genresByAlbum.value.get(makeAlbumId(album.name, album.main_artists)) || [])),
		matchesArtist: (artist: ArtistHeader) => hasGenre(genres.value, Object.keys(artist.num_songs_by_genre))
			&& (!years.value || artistsInYears.value.has(artist.name)),
		matchesGenre: (name: string) => !years.value || genresInYears.value.has(name),
	};
}
