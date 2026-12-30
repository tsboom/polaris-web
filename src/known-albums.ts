import { AlbumHeader, AlbumKey } from "@/api/dto";

// Albums from lists shown earlier, so that their page has something to show right away
const albums = new Map<string, AlbumHeader>();

export function makeAlbumId(name: string, artists: string[] | undefined) {
	return JSON.stringify([name, artists || []]);
}

export function rememberAlbums<T extends AlbumHeader>(headers: T[]): T[] {
	for (const header of headers) {
		albums.set(makeAlbumId(header.name, header.main_artists), header);
	}
	return headers;
}

export function getKnownAlbum({ name, artists }: AlbumKey): AlbumHeader | undefined {
	return albums.get(makeAlbumId(name, artists));
}
