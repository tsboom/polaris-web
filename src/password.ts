export interface PasswordRule {
	label: string,
	isMet: boolean,
}

const MIN_LENGTH = 10;
const MIN_DISTINCT_CHARACTERS = 5;
const COMMON = ["password", "qwerty", "123456", "letmein"];

// The server checks the same rules. See `is_strong_password` in its code.
export function checkPassword(password: string, username: string): PasswordRule[] {
	const characters = [...password];
	const lowercase = password.toLowerCase();
	const name = username.toLowerCase();
	const isLetter = (c: string) => /\p{Alphabetic}/u.test(c);
	const containsName = [...name].length >= 3 && lowercase.includes(name);
	return [
		{ label: `At least ${MIN_LENGTH} characters`, isMet: characters.length >= MIN_LENGTH },
		{ label: "A letter, and a number, space or symbol", isMet: characters.some(isLetter) && characters.some(c => !isLetter(c)) },
		{
			label: "Not your username, a common password or a few repeated characters",
			isMet: new Set(lowercase).size >= MIN_DISTINCT_CHARACTERS && !containsName && !COMMON.some(c => lowercase.includes(c)),
		},
	];
}
