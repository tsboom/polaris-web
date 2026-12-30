// Art for the terminal themes, drawn with plain ASCII so that it lines up in every monospace font

/** The eyes and the mouth, which are filled in to make dots. Nothing else uses these letters. */
export const GHOST_FACE = /([Oo])/;

const hems = [
	["|  .-.   .-.   .-.  |", " \\/   \\_/   \\_/   \\/ "],
	["| .-.   .-.   .-.   |", " \\/  \\_/   \\_/  \\__/ "],
	["|  .-.   .-.   .-.  |", " \\/   \\_/   \\_/   \\/ "],
	["|   .-.   .-.   .-. |", " \\__/  \\_/   \\_/  \\/ "],
];

/**
 * One frame of a small ghost, with a hem of four scallops that waves and eyes that blink.
 * @param frame Counts up from 0, which is the ghost at rest
 */
export function drawGhost(frame: number): string {
	const eye = frame % 16 == 13 ? "-" : "O";
	return [
		"      .-\"\"\"\"\"-.      ",
		"   .-'         '-.   ",
		"  /               \\  ",
		" /                 \\ ",
		"|                   |",
		`|      ${eye}     ${eye}      |`,
		"|         o         |",
		"|                   |",
		"|                   |",
		"|                   |",
		...hems[frame % 4],
	].join("\n");
}

/** The same ghost with fewer lines, for spaces the size of an icon */
export function drawSmallGhost(): string {
	return [
		"  .--.  ",
		" /o o \\ ",
		"|  o   |",
		"'-'--'-'",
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
