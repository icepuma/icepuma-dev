import { expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = fileURLToPath(new URL("../", import.meta.url));
const readFile = (path: string) => readFileSync(join(repoRoot, path), "utf8");

function built(path: string) {
	const file = join(repoRoot, "dist", path);
	if (!existsSync(file))
		throw new Error("Run bun run build before this content regression test.");
	return readFileSync(file, "utf8");
}

function htmlText(value: string) {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
}

function yamlValues(path: string, key: string) {
	const pattern = new RegExp(`^\\s*${key}:\\s*(?:"([^"]*)"|(.+))$`, "gm");
	return Array.from(readFile(path).matchAll(pattern), (match) =>
		(match[1] ?? match[2] ?? "").trim(),
	);
}

const hrefs = (page: string, marker: string) =>
	Array.from(
		page.matchAll(
			new RegExp(`<a\\b(?=[^>]*\\b${marker}\\b)[^>]*\\bhref="([^"]+)"`, "g"),
		),
		(match) => match[1],
	);

test("the homepage keeps all its content in the HTML, without JavaScript", () => {
	const page = built("index.html");

	const projects = readdirSync(join(repoRoot, "src/content/projects"))
		.map((file) => readFile(`src/content/projects/${file}`))
		.map((source) => ({
			name: source.match(/^name:\s*(.+)$/m)?.[1]?.trim() ?? "",
			url: source.match(/^url:\s*(.+)$/m)?.[1]?.trim() ?? "",
			order: Number(source.match(/^order:\s*(.+)$/m)?.[1]),
			description: source.split("---")[2]?.trim() ?? "",
		}))
		.sort((a, b) => a.order - b.order);
	expect(projects).toHaveLength(6);
	expect(hrefs(page, "project-row")).toEqual(projects.map((p) => p.url));
	for (const project of projects) {
		expect(page).toContain(`<h3>${htmlText(project.name)}</h3>`);
		expect(page).toContain(`<p>${htmlText(project.description)}</p>`);
	}

	const stackItems = Array.from(
		readFile("src/content/stack/stack.yaml").matchAll(/^ {4}- (.+)$/gm),
		(match) => match[1] ?? "",
	);
	expect(stackItems).toHaveLength(21);
	for (const category of yamlValues("src/content/stack/stack.yaml", "category"))
		expect(page).toContain(`<dt>${htmlText(category)}</dt>`);
	const stackLinks = Array.from(
		page.matchAll(/<a\b(?=[^>]*\bstack-link\b)[^>]*>([^<]*)<\/a>/g),
		(match) => match[1],
	);
	expect(stackLinks).toEqual(stackItems.map(htmlText));

	for (const title of yamlValues("src/content/talks/talks.yaml", "title"))
		expect(page).toContain(htmlText(title));

	const socials = yamlValues("src/content/socials/links.yaml", "url");
	expect(hrefs(page, "social-row")).toEqual(socials);

	expect(page).toContain("Stefan Ruzitschka");
	expect(page).toContain("Principal Software Engineer");
	expect(page).toContain("Dataciders SE");
	expect(page).not.toContain("Dataciders GmbH");
	// The LinkedIn pitch, word for word.
	expect(page).toContain("You might need me if:");
	for (const quest of [
		"AI wrote half your codebase and nobody trusts it.",
		"You want an agentic SDLC, not just a Copilot license.",
		"Your AI agents have more access than your interns.",
		"Your legacy codebase is too big to rewrite and too risky to touch.",
	])
		expect(page).toContain(`<h3>${htmlText(quest)}</h3>`);
	expect(page).not.toMatch(/music-|calendar-row|youtube\.com/);

	// External links open in a new tab.
	for (const a of page.match(/<a\b[^>]*href="https?:[^>]*>/g) ?? [])
		expect(a).toMatch(/target="_blank"[^>]*rel="noopener"|rel="noopener"[^>]*target="_blank"/);
});

test("the function keys reach every section and hide nothing in the nav", () => {
	const page = built("index.html");
	const nav = page.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/)?.[0] ?? "";
	expect(nav).not.toMatch(/\shidden[\s>=]/);
	const targets = Array.from(nav.matchAll(/href="([^"]+)"/g), (m) => m[1]);
	expect(targets).toEqual([
		"/#quests",
		"/#projects",
		"/#talks",
		"/#about",
		"/#stack",
		"/#social",
	]);
	for (const target of targets)
		expect(page).toContain(`id="${target?.slice(2)}"`);
});

test("the scene is drawing, described once in words, and every hotspot is a button", () => {
	const page = built("index.html");
	const stage =
		page.match(/<div\b[^>]*\bdata-stage\b[^-][\s\S]*?<\/div>\s*<\/div>/)?.[0] ??
		"";
	for (const img of stage.match(/<img\b[^>]*>/g) ?? [])
		expect(img).toContain('alt=""');
	const hotspots = Array.from(
		page.matchAll(/<button\b[^>]*\bdata-hotspot="([^"]+)"/g),
		(match) => match[1],
	);
	expect(hotspots).toEqual(["monitor", "hedi", "signal"]);
	expect(page).toContain("Eiswerder");
	expect(page).toMatch(/<button\b[^>]*\bdata-pause\b[^>]*aria-pressed="false"/);
	// The clock is filled in by the browser, in Berlin time.
	expect(page).toMatch(/<time\b[^>]*\bdata-clock\b[^>]*>--:--<\/time>/);
});

test("the 404 page is the bad end", () => {
	expect(built("404.html")).toContain("BAD END");
});
