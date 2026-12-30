// Art for the terminal themes, drawn with plain ASCII so that it lines up in every monospace font

/** The eyes and the mouth, which are filled in to make dots. Nothing else uses these letters. */
export const GHOST_FACE = /([Oo])/;

// How a tentacle swings: straight down, to the right, straight down, to the left. Each has its tip one step to the
// side of where it starts.
const swings = [
	[" | | ", " \\_/ "],
	["  \\ \\", "  \\_)"],
	[" | | ", " \\_/ "],
	["/ /  ", "(_/  "],
];

/**
 * One frame of a small ghost that looks like a baby octopus: it blinks, and has four tentacles with nubs in between.
 * The tentacles swing one after the other.
 * @param frame Counts up from 0, which is the ghost at rest
 */
export function drawGhost(frame: number): string {
	const eye = frame % 16 == 13 ? "-" : "O";
	const tentacles = [0, 3, 6, 9].map(delay => swings[(frame + delay) % 4]);
	return [
		"        .-\"\"\"-.        ",
		"     .-'       '-.     ",
		"   .'             '.   ",
		"  /                 \\  ",
		" |                   | ",
		` |      ${eye}     ${eye}      | `,
		" |         o         | ",
		" |                   | ",
		" | |\\_/| |\\_/| |\\_/| | ",
		...[0, 1].map(row => tentacles.map(t => t[row]).join(" ")),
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
