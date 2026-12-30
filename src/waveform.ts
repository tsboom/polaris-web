import { Peaks } from "@/api/dto";

/**
 * Turns the peaks of a song into bars between 0 and 1 that go up and down with the music.
 *
 * Most music is about as loud from start to end, and its loudest moments are all at full volume. Bars that show those
 * would form a block. These show average loudness instead, spread out between the quiet and the loud parts of the song,
 * and exaggerate how much each bar differs from the ones around it.
 * @param peaks Lowest and highest value of each short stretch of the song, in turn, with silence at 128
 */
export function computeWaveform(peaks: Peaks, numBars: number): number[] {
	const numPeaks = Math.floor(peaks.length / 2);
	if (numPeaks == 0 || numBars <= 0) {
		return [];
	}

	const loudness: number[] = [];
	for (let bar = 0; bar < numBars; bar++) {
		const first = Math.floor(bar / numBars * numPeaks);
		const last = Math.max(first + 1, Math.floor((bar + 1) / numBars * numPeaks));
		let sum = 0;
		for (let i = first; i < last; i++) {
			const amplitude = (peaks[2 * i + 1] - peaks[2 * i]) / 256;
			sum += amplitude * amplitude;
		}
		loudness.push(Math.sqrt(sum / (last - first)));
	}

	const sorted = [...loudness].sort((a, b) => a - b);
	const quiet = sorted[Math.floor(0.05 * (numBars - 1))];
	const loud = sorted[Math.floor(0.98 * (numBars - 1))];
	if (loud < 0.004) {
		return loudness.map(() => 0);
	}

	const radius = Math.max(2, Math.round(numBars / 28));
	const differences = loudness.map((value, bar) => {
		const around = loudness.slice(Math.max(0, bar - radius), bar + radius + 1);
		return value - around.reduce((a, b) => a + b, 0) / around.length;
	});
	// Unlike an average, this isn't affected by a few big drops. The lower limits keep a steady sound from turning into
	// random spikes.
	const typicalDifference = Math.max(
		differences.map(Math.abs).sort((a, b) => a - b)[Math.floor(0.7 * (numBars - 1))],
		0.01 * loud,
	);
	const range = Math.max(loud - quiet, 0.2 * loud);

	return loudness.map((value, bar) => {
		const overall = clamp(1 - (loud - value) / range, 0, 1);
		const local = clamp(differences[bar] / typicalDifference, -2, 2) / 2;
		// Fades to nothing where the song is silent
		const presence = Math.min(1, value / (0.25 * loud));
		return clamp(0.15 + 0.45 * overall + 0.4 * local, 0.08, 1) * presence;
	});
}

function clamp(value: number, min: number, max: number) {
	return Math.max(min, Math.min(value, max));
}
