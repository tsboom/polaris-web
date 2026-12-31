import { computed, ref, Ref, toRaw } from "vue";

import { AlbumGenres, AlbumHeader, ArtistHeader } from "@/api/dto";
import { getAlbumGenres } from "@/api/endpoints";
import type { HistoryValue } from "@/history";
import { makeAlbumId } from "@/known-albums";
import { useCollectionsStore } from "@/stores/collections";

export interface TagFilters {
	// Only music with all of these genres is listed. It may have others too.
	genres: string[],
	// Empty for any year
	from: string,
	to: string,
}

export interface YearRange {
	from: number,
	to: number,
}

export function makeTagFilters(): TagFilters {
	return { genres: [], from: "", to: "" };
}

const FIRST_YEAR = 1994;

// From the first year that can be chosen to the current one
export function getYears(): string[] {
	const numYears = Math.max(1, new Date().getFullYear() - FIRST_YEAR + 1);
	return Array.from({ length: numYears }, (_, i) => String(FIRST_YEAR + i));
}

// The browser may remember filters of an older version of this page
export function saveTagFilters(filters: Ref<TagFilters>): HistoryValue {
	const getYear = (year: unknown) => getYears().find(y => y == year) || "";
	return {
		save: () => toRaw(filters.value),
		restore: saved => filters.value = {
			genres: Array.isArray(saved?.genres) ? saved.genres : [],
			from: getYear(saved?.from),
			to: getYear(saved?.to),
		},
	};
}

// Undefined when there is nothing to filter
export function parseYears({ from, to }: TagFilters): YearRange | undefined {
	return from || to ? { from: from ? parseInt(from) : -Infinity, to: to ? parseInt(to) : Infinity } : undefined;
}

export function hasGenres(wanted: string[], genres: string[]) {
	return wanted.every(genre => genres.includes(genre));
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
	const genres = computed(() => filters.value.genres);
	const years = computed(() => parseYears(filters.value));
	const isActive = computed(() => !!genres.value.length || !!years.value);

	const albums = ref<AlbumGenres[]>();
	const failed = ref(false);
	// Only needed once something is chosen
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
	const artistsInYears = computed(() => new Set(albumsInYears.value.flatMap(a => [...a.main_artists || [], ...a.performers || []])));
	const genresInYears = computed(() => new Set(albumsInYears.value.flatMap(a => a.genres)));

	return {
		failed, genres, isActive, load, years,
		matchesAlbum: (album: AlbumHeader) => isInYears(years.value, album.year)
			&& (!genres.value.length || hasGenres(genres.value, genresByAlbum.value.get(makeAlbumId(album.name, album.main_artists)) || [])),
		matchesArtist: (artist: ArtistHeader) => hasGenres(genres.value, Object.keys(artist.num_songs_by_genre))
			&& (!years.value || artistsInYears.value.has(artist.name)),
		matchesGenre: (name: string) => !years.value || genresInYears.value.has(name),
	};
}
