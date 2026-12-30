import { requestSongTags } from "@/api/endpoints";
import { ServerSongTags } from "@/api/dto";

const BATCH_SIZE = 500;

type Lookup = Promise<ServerSongTags | undefined>;

const lookups = new Map<string, Lookup>();
let batch: { paths: string[], tags: Promise<Map<string, ServerSongTags>> } | undefined;
let isSupported = true;

async function fetchBatch(paths: string[]): Promise<Map<string, ServerSongTags>> {
	// Leaves time for more songs to join this batch
	await new Promise(resolve => setTimeout(resolve, 10));
	if (batch?.paths == paths) {
		batch = undefined;
	}
	try {
		return isSupported ? new Map((await requestSongTags(paths)).map(t => [t.path, t])) : new Map();
	} catch (e) {
		if (e instanceof Response && (e.status == 404 || e.status == 405)) {
			isSupported = false;
		} else {
			paths.forEach(p => lookups.delete(p));
		}
		return new Map();
	}
}

// The server reads files much faster than they can be downloaded, and many at once. Resolves to undefined
// when it can't read the tags of this file, or is too old to have this feature.
export function getServerTags(path: string): Lookup {
	const known = lookups.get(path);
	if (known) {
		return known;
	}
	if (!batch || batch.paths.length >= BATCH_SIZE) {
		const paths: string[] = [];
		batch = { paths, tags: fetchBatch(paths) };
	}
	batch.paths.push(path);
	const lookup = batch.tags.then(tags => tags.get(path));
	lookups.set(path, lookup);
	return lookup;
}
