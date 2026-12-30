// Art for the terminal themes, drawn with plain ASCII so that it lines up in every monospace font

export const OCTOPUS_WIDTH = 25;

const head = [
	"       .-\"\"\"\"\"\"-.       ",
	"     .'          '.     ",
	"    /              \\    ",
	"   |    __    __    |   ",
	"   |   (o )  (o )   |   ",
	"   |      .__.      |   ",
	"    \\              /    ",
];

const NUM_TENTACLES = 6;
const CENTER = (OCTOPUS_WIDTH - 2) / 2;

/**
 * One frame of an octopus with swaying tentacles.
 * @param phase Position within the movement, which repeats every 2π
 * @param tentacleRows Length of the tentacles
 */
export function drawOctopus(phase: number, tentacleRows: number): { head: string[], tentacles: string[] } {
	const rows = [...Array(tentacleRows)].map(() => Array(OCTOPUS_WIDTH).fill(" "));

	for (let t = 0; t < NUM_TENTACLES; t++) {
		// -1 for the leftmost tentacle, 1 for the rightmost one
		const side = t / (NUM_TENTACLES - 1) * 2 - 1;
		const position = (row: number) => {
			const depth = row / Math.max(1, tentacleRows - 1);
			const sway = Math.sin(phase + row * 0.95 + t * 0.7) * 1.3 * depth;
			return CENTER + side * (6.5 + 4.5 * depth) + sway;
		};
		for (let row = 0; row < tentacleRows; row++) {
			const slope = position(row + 0.5) - position(row - 0.5);
			const edge = slope > 0.45 ? "\\" : slope < -0.45 ? "/" : side < 0 ? "(" : ")";
			// Suckers are on the inside. Tentacles end with a single character.
			const isTip = row == tentacleRows - 1;
			const inside = isTip ? " " : (row + t) % 2 ? "o" : edge;
			const x = Math.round(position(row) - 0.5);
			const characters = side < 0 ? [edge, inside] : [inside, edge];
			characters.forEach((character, i) => {
				if (character != " " && x + i >= 0 && x + i < OCTOPUS_WIDTH) {
					rows[row][x + i] = character;
				}
			});
		}
	}

	return { head, tentacles: rows.map(r => r.join("")) };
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
