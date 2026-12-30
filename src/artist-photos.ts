// Polaris has no knowledge of artist photos, so they are looked up on Wikidata and served by Wikimedia Commons.

import { AlbumHeader } from "@/api/dto";
import { makeThumbnailURL } from "@/api/endpoints";
import { isFakeArtist } from "@/format";

const ENDPOINT = "https://query.wikidata.org/sparql";
const STORAGE_KEY = "artistPhotos";
const DAY = 24 * 60 * 60 * 1000;
const FOUND_TTL = 90 * DAY;
const MISSING_TTL = 30 * DAY;
const BATCH_DELAY = 100;
const MAX_BATCH_SIZE = 40;
const REQUEST_TIMEOUT = 20 * 1000;
const RETRY_DELAY = 60 * 1000;

interface CacheEntry {
	file: string | null,
	time: number,
}

interface Binding {
	name: { value: string },
	links: { value: string },
	image?: { value: string },
}

type Resolve = (url: string | undefined) => void;

const cache = loadCache();
const pending = new Map<string, Resolve[]>();
let isProcessing = false;
let pausedUntil = 0;

function loadCache(): Map<string, CacheEntry> {
	try {
		return new Map(JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"));
	} catch (e) {
		return new Map();
	}
}

function saveCache() {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify([...cache]));
	} catch (e) {
		console.log("Could not write artist photos to local storage");
	}
}

function makePhotoURL(file: string | null) {
	return file ? `https://commons.wikimedia.org/wiki/Special:FilePath/${file}?width=330` : undefined;
}

// Finds images that can represent an artist, and reports them in order of preference: their photo, then one of their
// album covers. The cover is reported first, because looking up and downloading the photo can take a while.
export async function getArtistImages(
	name: string,
	albums: AlbumHeader[] | Promise<AlbumHeader[]>,
	onImages: (urls: string[]) => void,
) {
	if (isFakeArtist(name)) {
		onImages([]);
		return;
	}
	const photoRequest = getArtistPhoto(name);
	const candidates = (await albums).filter(a => a.artwork);
	const artwork = (candidates.find(a => a.main_artists.includes(name)) || candidates[0])?.artwork;
	const covers = artwork ? [makeThumbnailURL(artwork, "small")] : [];
	if (covers.length) {
		onImages(covers);
	}
	const photo = await photoRequest;
	if (photo && await preload(photo)) {
		onImages([photo, ...covers]);
	} else if (!covers.length) {
		onImages([]);
	}
}

function preload(url: string): Promise<boolean> {
	return new Promise(resolve => {
		const image = new Image();
		image.referrerPolicy = "no-referrer";
		image.onload = () => resolve(true);
		image.onerror = () => resolve(false);
		image.src = url;
	});
}

// Resolves to undefined when there is no known photo, or when it could not be looked up
function getArtistPhoto(name: string): Promise<string | undefined> {
	const cached = cache.get(name);
	if (cached && Date.now() - cached.time < (cached.file ? FOUND_TTL : MISSING_TTL)) {
		return Promise.resolve(makePhotoURL(cached.file));
	}
	if (Date.now() < pausedUntil) {
		return Promise.resolve(undefined);
	}
	return new Promise(resolve => {
		pending.set(name, [...(pending.get(name) || []), resolve]);
		processPending();
	});
}

async function processPending() {
	if (isProcessing) {
		return;
	}
	isProcessing = true;
	while (pending.size) {
		await new Promise(resolve => setTimeout(resolve, BATCH_DELAY));
		const batch = [...pending].slice(0, MAX_BATCH_SIZE);
		batch.forEach(([name]) => pending.delete(name));
		try {
			const files = await fetchPhotos(batch.map(([name]) => name));
			for (const [name, resolves] of batch) {
				const file = files.get(name) || null;
				cache.set(name, { file, time: Date.now() });
				resolves.forEach(resolve => resolve(makePhotoURL(file)));
			}
			saveCache();
		} catch (e) {
			// Offline or rate-limited: leave the service alone for a while
			pausedUntil = Date.now() + RETRY_DELAY;
			const abandoned = [...batch, ...pending];
			pending.clear();
			abandoned.forEach(([_, resolves]) => resolves.forEach(resolve => resolve(undefined)));
		}
	}
	isProcessing = false;
}

function makeLabels(name: string) {
	const languages = ["en", "mul"];
	if (/[^\p{Script=Latin}\p{Script=Common}\p{M}]/u.test(name)) {
		languages.push("ja", "ko", "zh", "ru", "uk", "el", "he", "ar");
	}
	const literal = JSON.stringify(name);
	return languages.map(language => `(${literal} ${literal}@${language})`).join(" ");
}

async function fetchPhotos(names: string[]): Promise<Map<string, string>> {
	// P434 is the MusicBrainz artist ID, which rules out anything that isn't a musical act. P18 is the image.
	// Without the optimizer hint, this query times out.
	const query = `
		SELECT ?name ?links ?image WHERE {
			hint:Query hint:optimizer "None".
			VALUES (?name ?label) { ${names.map(makeLabels).join(" ")} }
			?item rdfs:label ?label.
			?item wdt:P434 ?musicBrainzID.
			?item wikibase:sitelinks ?links.
			OPTIONAL { ?item wdt:P18 ?image }
		}`;

	const response = await fetch(ENDPOINT, {
		method: "POST",
		body: new URLSearchParams({ query }),
		headers: { "Accept": "application/sparql-results+json" },
		referrerPolicy: "no-referrer",
		signal: AbortSignal.timeout(REQUEST_TIMEOUT),
	});
	if (!response.ok) {
		throw response;
	}

	// When several acts share a name, assume the most famous one. If that one has
	// no photo, having none is better than showing somebody else.
	const best = new Map<string, Binding>();
	for (const binding of (await response.json()).results.bindings as Binding[]) {
		const current = best.get(binding.name.value);
		if (!current || +binding.links.value > +current.links.value) {
			best.set(binding.name.value, binding);
		}
	}

	const files = new Map<string, string>();
	for (const [name, { image }] of best) {
		const file = image?.value.split("/").pop();
		if (file) {
			files.set(name, file);
		}
	}
	return files;
}
