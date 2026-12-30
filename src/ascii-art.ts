// Art for the terminal themes, drawn with plain ASCII so that it lines up in every monospace font

const RABBIT_WIDTH = 21;
const EAR_ROWS = 5;

/** The insides of the ears and the nose, which have their own color. Nothing else uses these characters. */
export const RABBIT_PINK = /([:Yv])/;

/**
 * One frame of a white rabbit, with ears that sway, a nose that twitches and eyes that blink.
 * @param frame Counts up from 0, which is the rabbit sitting still
 */
export function drawRabbit(frame: number, headOnly: boolean): string {
	const ears = [...Array(EAR_ROWS)].map(() => Array(RABBIT_WIDTH).fill(" "));

	for (const side of [-1, 1]) {
		const position = (row: number) => {
			// 1 at the tip and 0 at the head
			const height = (EAR_ROWS - row) / EAR_ROWS;
			const sway = Math.sin(frame * 0.3 + side * 0.5) * 1.6 * height * height;
			return Math.round((RABBIT_WIDTH - 1) / 2 + side * (3.4 + 1.6 * height) + sway);
		};
		for (let row = 0; row < EAR_ROWS; row++) {
			const x = position(row);
			if (row == 0) {
				[".", "_", "."].forEach((character, i) => ears[row][x - 1 + i] = character);
				continue;
			}
			const slope = position(row + 1) - x;
			const edge = slope > 0 ? "\\" : slope < 0 ? "/" : "|";
			ears[row][x - 2] = edge;
			ears[row][x] = ":";
			ears[row][x + 2] = edge;
		}
	}

	const eye = frame % 24 == 20 ? "-" : "o";
	const nose = frame % 8 < 6 ? "Y" : "v";
	const head = [
		"     /  \\___/  \\     ",
		`    |   ${eye}   ${eye}   |    `,
		`   =|     ${nose}     |=   `,
		"    \\   `-^-'   /    ",
	];
	const body = [
		"     '._______.'     ",
		"    /   .   .   \\_   ",
		"   |    |   |    |_) ",
		"    \\__(_)_(_)__/    ",
	];

	return [...ears.map(row => row.join("")), ...head, ...(headOnly ? ["     '._______.'     "] : body)].join("\n");
}

/** Writes a word with each letter in its own bubble */
export function drawBubbles(text: string): string {
	const letters = [...text];
	return [
		letters.map(() => "  _ ").join(""),
		letters.map(() => " / \\").join(""),
		`( ${letters.join(" | ")} )`,
		letters.map(() => " \\_/").join(""),
	].join("\n");
}

/** Octagons side by side, which leaves diamonds between them */
export function drawOctagons(columns: number, rows: number): string {
	const tile = [
		" /    \\ ",
		"/      \\",
		"|       ",
		"|       ",
		"\\      /",
		" \\____/ ",
	];
	return [...Array(rows)].map((_, i) => tile[i % tile.length].repeat(columns)).join("\n");
}
