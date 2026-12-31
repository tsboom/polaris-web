// Art for the terminal themes, drawn with plain ASCII so that it lines up in every monospace font

/** The eyes and the mouth. Letters are filled in to make dots. Nothing else in the drawing uses these characters. */
export const GHOST_FACE = /([Oo<>])/;

export type GhostEyes = "open" | "closed" | "squeezed";

const eyeShapes: Record<GhostEyes, [string, string]> = { open: ["O", "O"], closed: ["-", "-"], squeezed: [">", "<"] };

const hems = [
	["|  .-.   .-.   .-.  |", " \\/   \\_/   \\_/   \\/ "],
	["| .-.   .-.   .-.   |", " \\/  \\_/   \\_/  \\__/ "],
	["|  .-.   .-.   .-.  |", " \\/   \\_/   \\_/   \\/ "],
	["|   .-.   .-.   .-. |", " \\__/  \\_/   \\_/  \\/ "],
];

/**
 * One frame of a small ghost, with a hem of four scallops that waves.
 * @param frame Counts up from 0, which is the ghost at rest
 */
export function drawGhost(frame: number, eyes: GhostEyes = "open"): string {
	const [left, right] = eyeShapes[eyes];
	return [
		"      .-\"\"\"\"\"-.      ",
		"   .-'         '-.   ",
		"  /               \\  ",
		" /                 \\ ",
		"|                   |",
		`|      ${left}     ${right}      |`,
		"|         o         |",
		"|                   |",
		"|                   |",
		"|                   |",
		...hems[frame % 4],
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
