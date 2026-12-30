import { Song } from "@/api/dto";
import { getFileExtension, stripFileExtension } from "@/format";

const LOSSLESS_TYPES = ["AIFF", "FLAC", "WAV", "APE"];

// Best sound first
const QUALITY_ORDER = [...LOSSLESS_TYPES, "MP3"];
// Fastest to start on a slow connection first
const SPEED_ORDER = ["MP3", "M4A", "OGG", "OPUS", "MPC", "FLAC", "APE", "WAV", "AIFF"];

export function getFileType(path: string): string {
	const extension = getFileExtension(path).toUpperCase();
	return extension == "AIF" ? "AIFF" : extension;
}

// Addresses that only work inside the home network. Visitors who are at home but use the public
// address count as away, because their music still takes the slow way through the internet.
export function isHomeAddress(hostname: string): boolean {
	return hostname == "localhost"
		|| hostname == "[::1]"
		|| !/[.:]/.test(hostname)
		|| /\.(local|lan|localhost|home\.arpa)$/.test(hostname)
		|| /^(127|10|192\.168|172\.(1[6-9]|2\d|3[01]))\.[\d.]+$/.test(hostname);
}

export function getPreferredTypes(isMobile: boolean, isHome: boolean): string[] {
	return isMobile && !isHome ? SPEED_ORDER : QUALITY_ORDER;
}

function rank(type: string, preferredTypes: string[]): number {
	const index = preferredTypes.indexOf(type);
	return index < 0 ? preferredTypes.length : index;
}

export function listFileTypes(songs: Song[], preferredTypes: string[]): string[] {
	const types = [...new Set(songs.map(s => getFileType(s.path)))];
	return types.sort((a, b) => rank(a, preferredTypes) - rank(b, preferredTypes) || a.localeCompare(b));
}

function haveSameLength(a: Song, b: Song): boolean {
	return a.duration == undefined || b.duration == undefined || Math.abs(a.duration - b.duration) <= 2;
}

// Groups the files that contain the same song: files with the same name in the same folder, or with the
// same position, title, artists and length anywhere in the album. The length of AIFF files is unknown.
function groupVersions(songs: Song[]): Song[][] {
	const groups: Song[][] = [];
	const byName = new Map<string, Song[]>();
	const byTags = new Map<string, Song[]>();
	for (const song of songs) {
		const name = stripFileExtension(song.path).toLowerCase();
		const tags = song.title && song.track_number != undefined
			? JSON.stringify([song.disc_number, song.track_number, song.title.toLowerCase(), song.artists])
			: undefined;

		let group = byName.get(name);
		if (!group && tags) {
			const candidate = byTags.get(tags);
			if (candidate?.every(s => haveSameLength(s, song))) {
				group = candidate;
			}
		}
		if (!group) {
			group = [];
			groups.push(group);
		}
		group.push(song);
		byName.set(name, group);
		if (tags && !byTags.has(tags)) {
			byTags.set(tags, group);
		}
	}
	return groups;
}

// Leaves out files when the same song also exists in a better type. Every song remains in the list.
export function filterByFileType(songs: Song[], type: string, preferredTypes: string[]): Song[] {
	const order = [type, ...preferredTypes.filter(t => t != type)];
	const kept = new Set<Song>();
	for (const group of groupVersions(songs)) {
		const bestType = listFileTypes(group, order)[0];
		group.filter(s => getFileType(s.path) == bestType).forEach(s => kept.add(s));
	}
	return songs.filter(s => kept.has(s));
}
