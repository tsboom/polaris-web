// Finds the tempo of a short piece of music, without knowing anything else about it

const FRAME = 1024;
const HOP = 128;
const NUM_BANDS = 24;
const MIN_BPM = 70;
const MAX_BPM = 180;
// Pieces with a weaker beat than this have no clear tempo
const MIN_CONFIDENCE = 0.3;

// Sample rate that `estimateBPM` is made for. Drums are easy to tell apart with this, and there is little to compute.
export const TEMPO_SAMPLE_RATE = 11025;

export function estimateBPM(samples: Float32Array, sampleRate = TEMPO_SAMPLE_RATE): { bpm: number, confidence: number } | undefined {
	const onsets = findOnsets(samples, sampleRate);
	const rate = sampleRate / HOP;
	// Needs a few bars
	if (onsets.length < 10 * rate) {
		return undefined;
	}
	const similarity = correlateWithItself(onsets, Math.min(Math.ceil(8.2 * 60 / MIN_BPM * rate), onsets.length >> 1));

	let best = { score: -Infinity, bpm: 0, confidence: 0 };
	for (let bpm = MIN_BPM; bpm <= MAX_BPM; bpm += 0.25) {
		const at = (beats: number) => valueAt(similarity, beats * 60 / bpm * rate);
		// A beat repeats after 1, 2, 4 and 8 beats
		const strength = (at(1) + at(2) + 0.5 * at(3) + 1.5 * at(4) + at(8)) / 5;
		// Rhythms can also fit something like 3 beats for every 4, but then more happens between these than on half beats
		const thirds = (at(2 / 3) + at(4 / 3)) / 2;
		// Half and double the tempo fit about as well, so go with the most common one
		const preference = Math.exp(-0.5 * (Math.log2(bpm / 124) / 0.5) ** 2);
		const score = (strength + 0.1 * at(1 / 2) - 0.3 * Math.max(0, thirds)) * preference;
		if (score > best.score) {
			best = { score, bpm, confidence: strength };
		}
	}
	if (best.confidence < MIN_CONFIDENCE) {
		return undefined;
	}
	return { bpm: refine(similarity, best.bpm, rate), confidence: best.confidence };
}

// Longer stretches of the music tell the tempo more precisely
function refine(similarity: Float32Array, bpm: number, rate: number): number {
	let best = { score: -Infinity, bpm };
	for (let candidate = bpm - 1.5; candidate <= bpm + 1.5; candidate += 0.05) {
		const beat = 60 / candidate * rate;
		const score = valueAt(similarity, 4 * beat) + valueAt(similarity, 8 * beat);
		if (score > best.score) {
			best = { score, bpm: candidate };
		}
	}
	return best.bpm;
}

// How much louder each moment is than the one before, over all pitches
function findOnsets(samples: Float32Array, sampleRate: number): Float32Array {
	const numFrames = Math.max(0, Math.floor((samples.length - FRAME) / HOP) + 1);
	const window = Float32Array.from({ length: FRAME }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / FRAME));
	// Bands get wider for higher pitches, like in our ears
	const edges = Array.from({ length: NUM_BANDS + 1 }, (_, i) => {
		const frequency = 30 * (sampleRate / 2 / 30) ** (i / NUM_BANDS);
		return Math.round(frequency / sampleRate * FRAME);
	});
	for (let i = 1; i < edges.length; i++) {
		edges[i] = Math.max(edges[i], edges[i - 1] + 1);
	}

	const re = new Float32Array(FRAME);
	const im = new Float32Array(FRAME);
	const transform = makeFourierTransform(FRAME);
	let previous = new Float32Array(NUM_BANDS);
	let current = new Float32Array(NUM_BANDS);
	const onsets = new Float32Array(numFrames);
	for (let frame = 0; frame < numFrames; frame++) {
		for (let i = 0; i < FRAME; i++) {
			re[i] = samples[frame * HOP + i] * window[i];
		}
		im.fill(0);
		transform(re, im);
		for (let band = 0; band < NUM_BANDS; band++) {
			let energy = 0;
			const last = Math.min(edges[band + 1], FRAME / 2);
			for (let i = edges[band]; i < last; i++) {
				energy += re[i] * re[i] + im[i] * im[i];
			}
			current[band] = Math.log1p(10 * Math.sqrt(energy));
			if (frame > 0) {
				onsets[frame] += Math.max(0, current[band] - previous[band]);
			}
		}
		[previous, current] = [current, previous];
	}
	return removeAverage(onsets, Math.round(sampleRate / HOP / 2));
}

// Only keeps what stands out from the moments around it
function removeAverage(values: Float32Array, radius: number): Float32Array {
	const sums = new Float64Array(values.length + 1);
	values.forEach((value, i) => sums[i + 1] = sums[i] + value);
	return values.map((value, i) => {
		const [first, last] = [Math.max(0, i - radius), Math.min(values.length, i + radius + 1)];
		return value - (sums[last] - sums[first]) / (last - first);
	});
}

// 1 where the music repeats itself exactly after this many frames, and around 0 where it doesn't
function correlateWithItself(values: Float32Array, maxLag: number): Float32Array {
	const energy = values.reduce((sum, v) => sum + v * v, 0) / values.length || 1;
	return Float32Array.from({ length: maxLag + 1 }, (_, lag) => {
		let sum = 0;
		for (let i = lag; i < values.length; i++) {
			sum += values[i] * values[i - lag];
		}
		return sum / (values.length - lag) / energy;
	});
}

function valueAt(values: Float32Array, position: number): number {
	const i = Math.floor(position);
	if (i + 1 >= values.length) {
		return 0;
	}
	return values[i] + (position - i) * (values[i + 1] - values[i]);
}

function makeFourierTransform(size: number) {
	const cos = Float32Array.from({ length: size / 2 }, (_, i) => Math.cos(2 * Math.PI * i / size));
	const sin = Float32Array.from({ length: size / 2 }, (_, i) => Math.sin(2 * Math.PI * i / size));
	const numBits = Math.log2(size);
	const reversed = Uint16Array.from({ length: size }, (_, i) => {
		let result = 0;
		for (let bit = 0; bit < numBits; bit++) {
			result |= ((i >> bit) & 1) << (numBits - 1 - bit);
		}
		return result;
	});
	return (re: Float32Array, im: Float32Array) => {
		for (let i = 0; i < size; i++) {
			const j = reversed[i];
			if (j > i) {
				[re[i], re[j]] = [re[j], re[i]];
				[im[i], im[j]] = [im[j], im[i]];
			}
		}
		for (let half = 1; half < size; half *= 2) {
			const step = size / 2 / half;
			for (let start = 0; start < size; start += 2 * half) {
				for (let k = 0; k < half; k++) {
					const [a, b] = [start + k, start + k + half];
					const [c, s] = [cos[k * step], sin[k * step]];
					const [x, y] = [re[b] * c + im[b] * s, im[b] * c - re[b] * s];
					re[b] = re[a] - x;
					im[b] = im[a] - y;
					re[a] += x;
					im[a] += y;
				}
			}
		}
	};
}
