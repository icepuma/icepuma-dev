import { expect, test } from "bun:test";
import {
	frame,
	nextProgram,
	PALETTE,
	PROGRAMS,
	SCREEN_HEIGHT,
	SCREEN_WIDTH,
} from "../src/utils/monitor";

const all = [...PROGRAMS, "stars", "alarm"] as const;

test("every program draws a full frame in the palette, with the rounded corners left as glass", () => {
	for (const program of all) {
		for (const tick of [0, 1, 17, 400]) {
			const pixels = frame(program, tick, SCREEN_WIDTH, SCREEN_HEIGHT);
			expect(pixels).toHaveLength(SCREEN_WIDTH * SCREEN_HEIGHT);
			expect(Math.max(...pixels)).toBeLessThan(PALETTE.length);
			expect(pixels[0]).toBe(0);
			expect(pixels[SCREEN_WIDTH - 1]).toBe(0);
		}
	}
});

test("frames are pure, and the programs move", () => {
	for (const program of all) {
		expect(frame(program, 5, 28, 26)).toEqual(frame(program, 5, 28, 26));
	}
	expect(frame("code", 0, 28, 26)).not.toEqual(frame("code", 12, 28, 26));
});

test("the channel button cycles through the four programs", () => {
	let program: (typeof all)[number] = "code";
	const seen = [];
	for (let i = 0; i < 4; i += 1) {
		program = nextProgram(program);
		seen.push(program);
	}
	expect(new Set(seen)).toEqual(new Set(PROGRAMS));
	expect<readonly string[]>(PROGRAMS).toContain(nextProgram("alarm"));
});
