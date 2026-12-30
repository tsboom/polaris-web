// Art for the terminal themes, drawn with plain ASCII so that it lines up in every monospace font

/** The eyes and the mouth, which have their own color. Nothing else uses these characters. */
export const GHOST_FACE = /([@O])/;

const hems = [
	["   |   .-.   .-.   |   ", "    \\_/   \\_/   \\_/    "],
	["   |  .-.   .-.    |   ", "    \\/   \\_/   \\__/    "],
	["   |   .-.   .-.   |   ", "    \\_/   \\_/   \\_/    "],
	["   |    .-.   .-.  |   ", "    \\__/   \\_/   \\/    "],
];

/**
 * One frame of a ghost, with a hem that waves, arms that flap and eyes that blink.
 * @param frame Counts up from 0, which is the ghost at rest
 */
export function drawGhost(frame: number): string {
	const eye = frame % 16 == 13 ? "-" : "@";
	const areArmsUp = frame % 4 >= 2;
	return [
		"       .-\"\"\"\"\"-.       ",
		"     .'         '.     ",
		"    /   _     _   \\    ",
		"   |   / \\   / \\   |   ",
		`   |  ( ${eye} ) ( ${eye} )  |   `,
		"   |   \\_/   \\_/   |   ",
		areArmsUp ? " .-|       _       |-. " : "   |       _       |   ",
		areArmsUp ? "(  |      (O)      |  )" : " .-|      (O)      |-. ",
		areArmsUp ? " '-|               |-' " : "(  |               |  )",
		areArmsUp ? "   |               |   " : " '-|               |-' ",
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
