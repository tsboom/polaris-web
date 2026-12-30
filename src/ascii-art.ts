// Art for the terminal themes, drawn with plain ASCII so that it lines up in every monospace font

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
