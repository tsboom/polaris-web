import { listAllSongs } from "@/api/endpoints";
import { useCollectionsStore } from "@/stores/collections";
import { useUserStore } from "@/stores/user";

const MAX_AGE = 60 * 60 * 1000;

let library: { owner: string, requestedAt: number, paths: Promise<string[]> } | undefined;

// The list is kept for a while, as it has every song that the current user can see
function getPaths(): Promise<string[]> {
	const owner = JSON.stringify([useUserStore().name, useCollectionsStore().hidden]);
	if (!library || library.owner != owner || Date.now() - library.requestedAt > MAX_AGE) {
		const request = { owner, requestedAt: Date.now(), paths: listAllSongs().then(list => list.paths) };
		request.paths.catch(() => {
			if (library == request) {
				library = undefined;
			}
		});
		library = request;
	}
	return library.paths;
}

// Resolves to undefined when there is no other song
export async function pickRandomSong(except?: string): Promise<string | undefined> {
	const paths = await getPaths();
	const index = Math.floor(Math.random() * paths.length);
	return paths[index] != except ? paths[index] : paths.find(path => path != except);
}
