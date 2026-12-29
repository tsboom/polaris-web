export type SortValue = string | number | undefined;

export interface SortState<K extends string> {
	key: K,
	descending: boolean,
}

// Missing values go last in either direction
export function compareValues(a: SortValue, b: SortValue, descending = false): number {
	const isMissingA = a == undefined || a === "";
	const isMissingB = b == undefined || b === "";
	if (isMissingA || isMissingB) {
		return +isMissingA - +isMissingB;
	}
	const order = typeof a == "number" && typeof b == "number"
		? a - b
		: a.toString().localeCompare(b.toString(), undefined, { numeric: true, sensitivity: "base" });
	return descending ? -order : order;
}

// Sorts by the desired key, or reverses direction when already sorting by it
export function toggleSort<K extends string>(sort: SortState<K>, key: K): SortState<K> {
	return { key, descending: sort.key == key && !sort.descending };
}
