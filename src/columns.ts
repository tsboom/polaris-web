import { computed, MaybeRefOrGetter, shallowRef, toValue } from "vue";

import { usePreferencesStore } from "@/stores/preferences";

const context = document.createElement("canvas").getContext("2d");

// Text can't be measured accurately until the font it uses is available
const numFontLoads = shallowRef(0);
document.fonts?.addEventListener("loadingdone", () => numFontLoads.value += 1);

// Terminal themes have a font of their own, which is wider
function getFont() {
	const { isTerminal } = usePreferencesStore();
	return isTerminal ? `12px ${getComputedStyle(document.documentElement).fontFamily}` : "12px InterVariable";
}

function measureText(text: string, font: string) {
	if (!context) {
		return 0;
	}
	context.font = font;
	return context.measureText(text).width;
}

function measureLongest(texts: Iterable<string>, font: string) {
	let width = 0;
	for (const text of new Set(texts)) {
		width = Math.max(width, measureText(text, font));
	}
	return Math.ceil(width) + 1;
}

// Text can wrap at spaces, after hyphens, and between Chinese or Japanese characters
const UNBREAKABLE = /[\u3000-\u9fff\uff00-\uffef]|[^\s\-\u3000-\u9fff\uff00-\uffef]*-|[^\s\-\u3000-\u9fff\uff00-\uffef]+|\s+/g;

// Number of lines needed to display text within a column
export function countLines(text: string, width: number, font = getFont()) {
	numFontLoads.value;
	if (width <= 0 || measureText(text, font) <= width) {
		return 1;
	}
	let numLines = 1;
	let line = "";
	for (const part of text.match(UNBREAKABLE) || []) {
		if (measureText((line + part).trimEnd(), font) <= width) {
			line += part;
			continue;
		}
		if (line.trim()) {
			numLines += 1;
		}
		line = part.trimStart();
		// Words longer than a whole line are split
		while (line.length > 1 && measureText(line, font) > width) {
			let end = line.length - 1;
			while (end > 1 && measureText(line.slice(0, end), font) > width) {
				end -= 1;
			}
			line = line.slice(end);
			numLines += 1;
		}
	}
	return numLines;
}

// Distributes space between columns based on what they contain. When there isn't enough space, only the
// widest columns shrink.
export function fitWidths(desired: number[], available: number): number[] {
	const total = desired.reduce((a, b) => a + b, 0);
	if (total > 0 && total <= available) {
		return desired.map(w => w * available / total);
	}

	let remaining = Math.max(0, available);
	const widths = desired.map(() => 0);
	const ascending = desired.map((width, index) => ({ width, index })).sort((a, b) => a.width - b.width);
	ascending.forEach(({ width, index }, i) => {
		widths[index] = Math.min(width, remaining / (ascending.length - i));
		remaining -= widths[index];
	});
	return widths;
}

// Returns the width of each column in pixels
export function useFittedColumns<K extends string>(
	columns: MaybeRefOrGetter<Record<K, string[]>>,
	available: MaybeRefOrGetter<number>,
) {
	const desired = computed(() => {
		numFontLoads.value;
		const font = getFont();
		return Object.entries<string[]>(toValue(columns)).map(([name, texts]) => ({ name, width: measureLongest(texts, font) }));
	});
	return computed(() => {
		const widths = fitWidths(desired.value.map(c => c.width), toValue(available));
		return Object.fromEntries(desired.value.map(({ name }, i) => [name, widths[i]])) as Record<K, number>;
	});
}
