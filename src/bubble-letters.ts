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
 * Draws a name letter by letter, on a new line from each dot on.
 * Returns nothing when there is no drawing for one of the letters.
 */
export function drawPuffyLetters(name: string): string[][] | undefined {
	const lines = name.toLowerCase().split(/(?=\.)/).map(line => [...line]);
	if (lines.flat().some(letter => !letters[letter])) {
		return undefined;
	}
	return lines.map(line => {
		const isUsed = (row: number) => line.some(letter => letters[letter][row]);
		const rows = [...Array(8).keys()].filter(isUsed);
		return line.map(letter => {
			const width = Math.max(...letters[letter].map(row => row.trimEnd().length));
			return rows.map(row => letters[letter][row].trimEnd().padEnd(width)).join("\n");
		});
	});
}
