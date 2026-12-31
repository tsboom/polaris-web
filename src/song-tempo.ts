import { shallowReactive } from "vue";

import { makeAudioURL } from "@/api/endpoints";
import { readExcerpt } from "@/song-excerpt";
import { TEMPO_SAMPLE_RATE } from "@/tempo";
// Part of the page, so that it is always there
import TempoWorker from "@/tempo-worker?worker&inline";

const SECONDS = 20;
// Where to listen, in turn, until there is a clear beat
const POSITIONS = [0.5, 0.25];
const RETRY_DELAY = 30_000;
const STORAGE_KEY = "detectedTempos";
const MAX_STORED = 3000;

// In BPM, or 0 for songs without a clear beat. Remembered by the browser, so that each song is only looked at once.
const tempos = shallowReactive(new Map<string, number>(load()));
const inProgress = new Set<string>();

function load(): [string, number][] {
	try {
		return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
	} catch (e) {
		return [];
	}
}

function save() {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify([...tempos].slice(-MAX_STORED)));
	} catch (e) {
		// Out of space
	}
}

export function getDetectedBPM(path: string): number | undefined {
	return tempos.get(path) || undefined;
}

/** Listens to a part of a song to find its tempo */
export async function detectBPM(path: string) {
	if (tempos.has(path) || inProgress.has(path)) {
		return;
	}
	inProgress.add(path);
	try {
		let bpm: number | undefined;
		for (const position of POSITIONS) {
			const samples = await readExcerpt(makeAudioURL(path), position, SECONDS, TEMPO_SAMPLE_RATE);
			bpm = samples && await estimate(samples);
			if (bpm || !samples) {
				break;
			}
		}
		tempos.set(path, Math.round(bpm || 0));
		save();
	} catch (e) {
		// Not remembered, in case it works another time
		console.log(`Could not find the tempo of '${path}'`, e);
		await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
	}
	inProgress.delete(path);
}

function estimate(samples: Float32Array): Promise<number | undefined> {
	return new Promise((resolve, reject) => {
		const worker = new TempoWorker();
		const finish = (action: () => void) => {
			worker.terminate();
			action();
		};
		worker.onmessage = ({ data }) => finish(() => resolve(data));
		worker.onerror = e => finish(() => reject(e.message || "worker failed"));
		worker.postMessage(samples, [samples.buffer]);
	});
}
