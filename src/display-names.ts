// Reads names like "alice=Alice Smith, bob=Bobby"
export function parseDisplayNames(text: string): Map<string, string> {
	const names = new Map<string, string>();
	for (const pair of text.split(",")) {
		const separator = pair.indexOf("=");
		const username = pair.slice(0, separator).trim();
		const displayName = pair.slice(separator + 1).trim();
		if (separator > 0 && username && displayName) {
			names.set(username, displayName);
		}
	}
	return names;
}
