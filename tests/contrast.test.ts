import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

type Tokens = Record<string, string>;

const tokensSource = readFileSync(
	fileURLToPath(new URL("../src/styles/tokens.css", import.meta.url)),
	"utf8",
);

function tokenBlocks(source: string) {
	const blocks = new Map<string, Tokens>();
	for (const [, name = "", body = ""] of source.matchAll(
		/\/\* tokens:([a-z-]+) \*\/\s*[^{]+\{([^}]*)\}/g,
	)) {
		const tokens: Tokens = {};
		for (const [, key = "", value = ""] of body.matchAll(
			/--([a-z-]+):\s*([^;]+);/g,
		))
			tokens[key] = value.trim();
		blocks.set(name, tokens);
	}
	return blocks;
}

const blocks = tokenBlocks(tokensSource);

function block(name: string) {
	const tokens = blocks.get(name);
	if (!tokens) throw new Error(`Missing the tokens:${name} block.`);
	return tokens;
}

function color(palette: Tokens, token: string) {
	const value = palette[token];
	if (!value || !/^#[\da-f]{6}$/i.test(value))
		throw new Error(`--${token} must be a six-digit hex colour, got ${value}.`);
	return value;
}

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

const night = block("night");

function failures(pairs: [string, string, number][]) {
	return pairs.flatMap(([text, ground, minimum]) => {
		const ratio = contrast(color(night, text), color(night, ground));
		return ratio < minimum ? [`${text} on ${ground} ${ratio.toFixed(2)}`] : [];
	});
}

const grounds = ["ground", "panel", "panel-raised"];

test("every text colour meets AA on every ground", () => {
	const texts = ["text", "muted", "faint", "link", "cyan", "amber", "green"];
	expect(
		failures(
			texts.flatMap((text) =>
				grounds.map((ground): [string, string, number] => [text, ground, 4.5]),
			),
		),
	).toEqual([]);
});

test("focus rings and window rules stand out as marks", () => {
	expect(
		failures([
			...grounds.map((ground): [string, string, number] => [
				"focus",
				ground,
				3,
			]),
			["rule-bright", "panel", 3],
			["red", "ground", 3],
		]),
	).toEqual([]);
});
