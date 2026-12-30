export const SYMBOLS = "#";
export const OTHER_SCRIPTS = "…";
const ALPHABET = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

export interface LetterRow {
	letter: string,
	// Where this letter starts in the list, or undefined when nothing starts with it
	row?: number,
}

// Finds where each letter starts in a list of names sorted alphabetically. By default,
// the row of a name is its position in the list.
export function findLetters(names: string[], rows?: number[]): LetterRow[] {
	const starts = new Map<string, number>();
	let afterAlphabet: number | undefined;

	for (let i = 0; i < names.length; i++) {
		// Accented letters sort next to the plain ones
		const initial = names[i].trimStart().normalize("NFKD").charAt(0).toUpperCase();
		const row = rows ? rows[i] : i;
		let letter = initial;
		if (initial < "A" || initial > "Z") {
			if (/\p{L}/u.test(names[i].trimStart().charAt(0))) {
				// Either sorts next to a letter it resembles (eg. Ø), or after the whole alphabet
				afterAlphabet ??= row;
				continue;
			}
			letter = SYMBOLS;
		} else {
			afterAlphabet = undefined;
		}
		if (!starts.has(letter)) {
			starts.set(letter, row);
		}
	}

	const letters = [SYMBOLS, ...ALPHABET].map(letter => ({ letter, row: starts.get(letter) }));
	if (afterAlphabet != undefined) {
		letters.push({ letter: OTHER_SCRIPTS, row: afterAlphabet });
	}
	return letters;
}

// Letters without any names lead to the next one that has some, or to the last one
export function findNearestLetter(letters: LetterRow[], index: number): LetterRow | undefined {
	return letters.slice(index).find(l => l.row != undefined)
		?? letters.slice(0, index).reverse().find(l => l.row != undefined);
}
