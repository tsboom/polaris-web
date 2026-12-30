// Puffy letters for the name of the site, after the FIGlet font "Puffy".
// All letters are eight lines high: two above the small letters, and two below the baseline.

const letters: Record<string, string[]> = {
	a: ["", "", "   _ _  ", " /'_` ) ", "( (_| | ", "`\\__,_) ", "", ""],
	b: [" _      ", "( )     ", "| |_    ", "| '_`\\  ", "| |_) ) ", "(_,__/' ", "", ""],
	g: ["", "", "   __   ", " /'_ `\\ ", "( (_) | ", "`\\__  | ", "( )_) | ", " \\___/' "],
	h: [" _      ", "( )     ", "| |__   ", "|  _ `\\ ", "| | | | ", "(_) (_) ", "", ""],
	i: ["", " _  ", "(_) ", "| | ", "| | ", "(_) ", "", ""],
	l: [" _  ", "( ) ", "| | ", "| | ", "| | ", "(_) ", "", ""],
	o: ["", "", "   _    ", " /'_`\\  ", "( (_) ) ", "`\\___/' ", "", ""],
	p: ["", "", " _ _    ", "( '_`\\  ", "| (_) ) ", "| ,__/' ", "| |     ", "(_)     "],
	r: ["", "", " _ __  ", "( '__) ", "| |    ", "(_)    ", "", ""],
	s: ["", "", "  ___  ", "/',__) ", "\\__, \\ ", "(____/ ", "", ""],
	u: ["", "", " _   _  ", "( ) ( ) ", "| (_) | ", "`\\___/' ", "", ""],
	".": ["", "", "", "", " _  ", "(_) ", "", ""],
};

/**
 * Draws a name, on a new line from each dot on if it should be narrow.
 * Returns nothing when there is no drawing for one of the letters.
 */
export function drawBubbleLetters(name: string, isNarrow: boolean): string | undefined {
	const lines = (isNarrow ? name.toLowerCase().split(/(?=\.)/) : [name.toLowerCase()]).map(line => [...line]);
	if (lines.flat().some(letter => !letters[letter])) {
		return undefined;
	}
	return lines.map(line => {
		const isUsed = (row: number) => line.some(letter => letters[letter][row]);
		const rows = [...Array(8).keys()].filter(isUsed);
		const widths = line.map(letter => Math.max(...letters[letter].map(row => row.trimEnd().length)));
		return rows.map(row => line.map((letter, i) => letters[letter][row].trimEnd().padEnd(widths[i])).join(" ")).join("\n");
	}).join("\n");
}
