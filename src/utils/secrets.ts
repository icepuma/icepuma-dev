// The site's secrets: what they are, how they are found, and which ones this
// visitor has found. Finds are remembered in this browser only; a private
// window or blocked storage simply starts from zero.
export const SECRETS = [
	{
		id: "monitor",
		name: "Change the channel",
		hint: "The screen on the desk is not a picture.",
		how: "Select the monitor. It switches between an editor, an uptime graph, intar booting nine VMs, and a paw print.",
		trigger: "/?egg=monitor",
	},
	{
		id: "hedi",
		name: "Good girl",
		hint: "Someone is asleep on the rug.",
		how: "Select Hedi, or read all the way to the end of the page. She wakes up either way.",
		trigger: "/?egg=hedi",
	},
	{
		id: "signal",
		name: "Signal on the Havel",
		hint: "The red light on the river is not blinking at random.",
		how: "Select the navigation light in the window. It flashes H-E-D-I in Morse code.",
		trigger: "/?egg=signal",
	},
	{
		id: "incident",
		name: "Blameless",
		hint: "↑ ↑ ↓ ↓ ← → ← →",
		how: "Press the arrow keys in that order anywhere on the page. The rack fails, recovers, and gets a postmortem.",
		trigger: "/?egg=incident",
	},
	{
		id: "night",
		name: "Three in the morning",
		hint: "Come back when Berlin should be asleep.",
		how: "Visit between 03:00 and 03:59 Berlin time. Only the monitor is still on.",
		trigger: "/?hour=3",
	},
	{
		id: "console",
		name: "Developer tools",
		hint: "Some things are only said in the console.",
		how: "Open your browser's developer console and call hedi().",
		trigger: "/?egg=console",
	},
	{
		id: "lost",
		name: "Bad end",
		hint: "Not every page exists.",
		how: "Open any address on this site that does not exist.",
		trigger: "/nothing-here",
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
