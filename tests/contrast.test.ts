import { expect, test } from "bun:test";
import { type PaletteToken, palette } from "../src/styles/palette";

function luminance(hex: string) {
	const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((offset) => {
		const channel = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
		return channel <= 0.03928
			? channel / 12.92
			: ((channel + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(foreground: string, background: string) {
	const [lighter = 0, darker = 0] = [
		luminance(foreground),
		luminance(background),
	].sort((left, right) => right - left);
	return (lighter + 0.05) / (darker + 0.05);
}

type Pair = [PaletteToken, PaletteToken, number];

function failures(pairs: Pair[]) {
	return pairs.flatMap(([text, ground, minimum]) => {
		const ratio = contrast(palette[text], palette[ground]);
		return ratio < minimum ? [`${text} on ${ground} ${ratio.toFixed(2)}`] : [];
	});
}

const grounds: PaletteToken[] = ["ground", "panel", "panelRaised"];

test("every colour is a six-digit hex value", () => {
	for (const value of Object.values(palette))
		expect(value).toMatch(/^#[\da-f]{6}$/i);
});

test("every text colour meets AA on every ground", () => {
	const texts: PaletteToken[] = [
		"text",
		"muted",
		"faint",
		"link",
		"cyan",
		"amber",
		"green",
	];
	expect(
		failures(
			texts.flatMap((text) =>
				grounds.map((ground): Pair => [text, ground, 4.5]),
			),
		),
	).toEqual([]);
	// The primary key and the skip link print dark text on amber.
	expect(failures([["ground", "amber", 4.5]])).toEqual([]);
});

test("focus rings and window rules stand out as marks", () => {
	expect(
		failures([
			...grounds.map((ground): Pair => ["focus", ground, 3]),
			["ruleBright", "panel", 3],
			["red", "ground", 3],
		]),
	).toEqual([]);
});
