import { expect, test } from "bun:test";
import {
	ARROW_CODE,
	markFound,
	morse,
	readFound,
	SECRETS,
	sequence,
} from "../src/utils/secrets";

const memory = () => {
	const data = new Map<string, string>();
	return {
		getItem: (key: string) => data.get(key) ?? null,
		setItem: (key: string, value: string) => void data.set(key, value),
	};
};

test("a find is remembered and only reported the first time", () => {
	const storage = memory();
	expect(readFound(storage)).toEqual([]);
	expect(markFound(storage, "hedi")).toBe(true);
	expect(markFound(storage, "hedi")).toBe(false);
	expect(markFound(storage, "monitor")).toBe(true);
	expect(readFound(storage).sort()).toEqual(["hedi", "monitor"]);
});

test("broken or missing storage starts from zero instead of throwing", () => {
	const storage = memory();
	storage.setItem("icepuma:secrets", "{not json");
	expect(readFound(storage)).toEqual([]);
	expect(readFound(null)).toEqual([]);
});

test("the arrow code fires after its last key, even after a false start", () => {
	const detect = sequence(ARROW_CODE);
	const keys = ["ArrowUp", ...ARROW_CODE];
	expect(keys.map(detect)).toEqual([...keys.map(() => false).slice(1), true]);
	expect(ARROW_CODE.every((key) => key.startsWith("Arrow"))).toBe(true);
});

test("Morse timings spell HEDI with the standard gaps", () => {
	const unit = 100;
	const timings = morse("HEDI", unit);
	// H .... E . D -.. I .. : 10 marks, so 19 alternating on/off steps.
	expect(timings).toHaveLength(19);
	expect(timings.slice(0, 8)).toEqual([100, 100, 100, 100, 100, 100, 100, 300]);
	expect(timings.filter((t) => t === 300)).toHaveLength(4);
});

test("every secret has a hint and a public trigger", () => {
	expect(SECRETS).toHaveLength(7);
	for (const secret of SECRETS) {
		expect(secret.hint.length).toBeGreaterThan(0);
		expect(secret.trigger.startsWith("/")).toBe(true);
	}
});
