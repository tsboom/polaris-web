// Letters made of blocks, for the name of the site. Each has one line above the small letters and one below the
// baseline. Spaces at the end keep the next letter away.
const letters: Record<string, string[]> = {
	a: ["    ", "▄▀▀█", "█▄▄█", "    "],
	b: ["█   ", "█▄▄ ", "█▄█ ", "    "],
	g: ["    ", "▄▀▀▄", "█▄▄█", " ▄▄▀"],
	h: ["█  ", "█▄▄", "█ █", "   "],
	i: ["▄", "▄", "█", " "],
	l: ["█", "█", "█", " "],
	o: ["    ", "▄▀▀▄", "▀▄▄▀", "    "],
	p: ["    ", "█▀▀▄", "█▄▄▀", "█   "],
	r: ["   ", "█▄▀", "█  ", "   "],
	s: ["   ", "▄▀▀", "▄▄▀", "   "],
	u: ["   ", "█ █", "█▄█", "   "],
	".": ["  ", "  ", "▄ ", "  "],
};

/**
 * Lines of blocks that spell a name, which continues below from each dot on if it should be narrow.
 * Returns nothing when there is no drawing for one of the letters.
 */
export function drawBlockLetters(name: string, isNarrow: boolean): string[] | undefined {
	const parts = (isNarrow ? name.toLowerCase().split(/(?=\.)/) : [name.toLowerCase()]).map(part => [...part]);
	if (parts.flat().some(letter => !letters[letter])) {
		return undefined;
	}
	const rows = parts.flatMap(part => [0, 1, 2, 3].map(row => part.map(letter => letters[letter][row]).join(" ").trimEnd()));
	while (rows.length && !rows[rows.length - 1]) {
		rows.pop();
	}
	return rows;
}

// Size of a block, and the space between lines
const WIDTH = 6;
const HEIGHT = 10;
const GAP = 6;

/** Turns lines of blocks into shapes, as the blocks of each font have other sizes */
export function traceBlocks(rows: string[]): { width: number, height: number, path: string } {
	let path = "";
	rows.forEach((row, y) => {
		for (const match of row.matchAll(/█+|▀+|▄+/g)) {
			const isHalf = match[0][0] != "█";
			const top = y * (HEIGHT + GAP) + (match[0][0] == "▄" ? HEIGHT / 2 : 0);
			const width = match[0].length * WIDTH;
			path += `M${match.index * WIDTH} ${top}h${width}v${isHalf ? HEIGHT / 2 : HEIGHT}h${-width}z`;
		}
	});
	return {
		width: Math.max(...rows.map(row => row.length)) * WIDTH,
		height: rows.length * (HEIGHT + GAP) - GAP,
		path,
	};
}
