// The site's secrets: what they are, how they are found, and which ones this
// visitor has found. Finds are remembered in this browser only; a private
// window or blocked storage simply starts from zero.
export const SECRETS = [
	{
		id: "monitor",
		name: "Change the channel",
	},
	{
		id: "hedi",
		name: "Good girl",
	},
	{
		id: "signal",
		name: "Signal on the Havel",
	},
	{
		id: "incident",
		name: "Blameless",
	},
	{
		id: "night",
		name: "Three in the morning",
	},
	{
		id: "console",
		name: "Developer tools",
	},
	{
		id: "lost",
		name: "Bad end",
	},
] as const;

export type SecretId = (typeof SECRETS)[number]["id"];
export const SECRET_IDS: readonly SecretId[] = SECRETS.map(({ id }) => id);

const KEY = "icepuma:secrets";

export function isSecret(value: unknown): value is SecretId {
	return SECRET_IDS.some((id) => id === value);
}

export function readFound(storage: Pick<Storage, "getItem"> | null) {
	try {
		const parsed: unknown = JSON.parse(storage?.getItem(KEY) ?? "[]");
		return Array.isArray(parsed) ? parsed.filter(isSecret) : [];
	} catch {
		return [];
	}
}

// Records a find. Returns true only the first time, so a find is announced
// once.
export function markFound(
	storage: Pick<Storage, "getItem" | "setItem"> | null,
	id: SecretId,
) {
	const found = readFound(storage);
	if (found.includes(id)) return false;
	try {
		storage?.setItem(KEY, JSON.stringify([...found, id]));
	} catch {}
	return true;
}

export function safeStorage() {
	try {
		return window.localStorage;
	} catch {
		return null;
	}
}

// Watches keys for a sequence. It returns true on the key that completes it
// and starts over on a wrong key (keeping that key if it starts a new try).
export function sequence(keys: readonly string[]) {
	let recent: string[] = [];
	return (key: string) => {
		recent = [...recent, key].slice(-keys.length);
		if (recent.join() !== keys.join()) return false;
		recent = [];
		return true;
	};
}

// Arrow keys only: no letter keys, so the code never clashes with typing or
// with screen reader shortcuts.
export const ARROW_CODE = [
	"ArrowUp",
	"ArrowUp",
	"ArrowDown",
	"ArrowDown",
	"ArrowLeft",
	"ArrowRight",
	"ArrowLeft",
	"ArrowRight",
] as const;

const MORSE: Record<string, string> = {
	A: ".-",
	D: "-..",
	E: ".",
	H: "....",
	I: "..",
};

// Morse as alternating on and off durations in milliseconds, starting with
// on: a dot is one unit, a dash three, a gap inside a letter one, between
// letters three.
export function morse(word: string, unit = 180) {
	const timings: number[] = [];
	[...word.toUpperCase()].forEach((letter, index) => {
		const code = MORSE[letter];
		if (!code) return;
		if (index > 0 && timings.length) timings[timings.length - 1] = unit * 3;
		for (const mark of code) {
			timings.push(mark === "-" ? unit * 3 : unit, unit);
		}
	});
	timings.pop();
	return timings;
}
