import { expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = fileURLToPath(new URL("../", import.meta.url));
const musicUrls = [
	"https://www.youtube.com/@tortugaroom",
	"https://www.youtube.com/@yoyakurecordstore",
	"https://www.youtube.com/@EPHIMERATulum",
	"https://www.youtube.com/@REANALOG",
	"https://www.youtube.com/@StilvorTalentTv",
	"https://www.youtube.com/@Twilight441",
	"https://www.youtube.com/@Latelier__de__Musique",
	"https://www.youtube.com/@EuropeanMetalChannelOfficial",
] as const;

function readFile(path: string) {
	return readFileSync(join(repoRoot, path), "utf8");
}

function htmlText(value: string) {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
}

// A capture group that must have matched; a missing one fails loudly.
function group(match: RegExpMatchArray, index: number) {
	const value = match[index];
	if (value === undefined)
		throw new Error(`No group ${index} in ${JSON.stringify(match[0])}`);
	return value;
}

function yamlValues(path: string, key: string) {
	const pattern = new RegExp(`^\\s*${key}:\\s*(?:"([^"]*)"|(.+))$`, "gm");
	return Array.from(readFile(path).matchAll(pattern), (match) =>
		(match[1] ?? group(match, 2)).trim(),
	);
}

function projectEntries() {
	return readdirSync(join(repoRoot, "src/content/projects"))
		.filter((file) => file.endsWith(".md"))
		.map((file) => {
			const source = readFile(`src/content/projects/${file}`);
			const [, frontmatter, description] = source.split("---");
			if (frontmatter === undefined || description === undefined)
				throw new Error(`${file} has no frontmatter`);
			const value = (key: string) => {
				const match = frontmatter.match(new RegExp(`^${key}:\\s*(.+)$`, "m"));
				if (!match) throw new Error(`${file} has no ${key}`);
				return group(match, 1).trim();
			};

			return {
				description: description.trim(),
				name: value("name"),
				order: Number(value("order")),
				url: value("url"),
			};
		})
		.sort((left, right) => left.order - right.order);
}

function matchingTags(page: string, tag: string, attribute: string) {
	return Array.from(
		page.matchAll(
			new RegExp(`<${tag}\\b(?=[^>]*\\b${attribute}\\b)[^>]*>`, "g"),
		),
	);
}

test("the built homepage keeps its public content available without JavaScript", () => {
	const pagePath = join(repoRoot, "dist/index.html");
	if (!existsSync(pagePath)) {
		throw new Error("Run bun run build before this content regression test.");
	}
	const page = readFileSync(pagePath, "utf8");
	const projects = projectEntries();
	const projectRows = Array.from(
		page.matchAll(/<a\b(?=[^>]*\bproject-row\b)[^>]*\bhref="([^"]+)"[^>]*>/g),
		(match) => match[1],
	);

	expect(projectRows).toEqual(projects.map((project) => project.url));
	for (const project of projects) {
		expect(page).toContain(`<h3>${htmlText(project.name)}</h3>`);
		expect(page).toContain(`<p>${htmlText(project.description)}</p>`);
	}

	const stackCategories = yamlValues(
		"src/content/stack/stack.yaml",
		"category",
	);
	const stackItems = Array.from(
		readFile("src/content/stack/stack.yaml").matchAll(/^ {4}- (.+)$/gm),
		(match) => group(match, 1),
	);
	expect(matchingTags(page, "div", "stack-row")).toHaveLength(7);
	expect(stackCategories).toHaveLength(7);
	expect(stackItems).toHaveLength(21);
	for (const category of stackCategories)
		expect(page).toContain(htmlText(category));
	for (const item of stackItems) expect(page).toContain(htmlText(item));
	const stackLinks = Array.from(
		page.matchAll(/<a\b(?=[^>]*\bstack-link\b)[^>]*>([\s\S]*?)<\/a>/g),
	);
	expect(stackLinks).toHaveLength(stackItems.length);
	for (const [link] of stackLinks) {
		expect(link).toMatch(/\bhref="https:\/\/[^"\s]+"/);
		expect(link).not.toContain("target=");
	}
	// Each link reads as its tool, in order: the text before the arrow.
	expect(
		stackLinks.map((match) =>
			group(match, 1)
				.replace(/<[\s\S]*/, "")
				.trim(),
		),
	).toEqual(stackItems.map(htmlText));

	const calendarDays = yamlValues("src/content/calendar/schedule.yaml", "day");
	const calendarFocus = yamlValues(
		"src/content/calendar/schedule.yaml",
		"focus",
	);
	expect(matchingTags(page, "div", "calendar-row")).toHaveLength(7);
	expect(calendarDays).toHaveLength(7);
	expect(calendarFocus).toHaveLength(7);
	for (const day of calendarDays)
		expect(page).toContain(`<dt>${htmlText(day)}</dt>`);
	for (const focus of calendarFocus) expect(page).toContain(htmlText(focus));

	const socialUrls = yamlValues("src/content/socials/links.yaml", "url");
	expect(matchingTags(page, "a", "social-row")).toHaveLength(4);
	expect(socialUrls).toHaveLength(4);
	for (const url of socialUrls) expect(page).toContain(`href="${url}"`);

	const aboutCopy = page
		.match(/<p\b[^>]*\babout-copy\b[^>]*>([\s\S]*?)<\/p>/)?.[1]
		?.replace(/<[^>]*>/g, "")
		.replace(/\s+/g, " ")
		.trim();
	expect(aboutCopy).toBe(
		"Principal Engineer with 15+ years of experience shipping end-to-end. Specializing in high-reliability systems, platform engineering, and monolith-to-microservices migrations.",
	);
	const employerLink = page.match(
		/<a\b(?=[^>]*\bhref="https:\/\/dataciders\.com\/")[^>]*>([\s\S]*?)<\/a>/,
	);
	expect(employerLink?.[1]).toContain("Dataciders GmbH");
	expect(page).toMatch(/icepuma\.dev — \d{4}/);

	const musicLists = Array.from(
		page.matchAll(/<ul\b([^>]*\bmusic-list\b[^>]*)>([\s\S]*?)<\/ul>/g),
	);
	expect(musicLists).toHaveLength(1);
	const [musicList] = musicLists;
	if (!musicList) throw new Error("No music list");
	const musicListAttributes = group(musicList, 1);
	const musicListHtml = group(musicList, 2);
	expect(musicListAttributes).not.toMatch(/\bhidden\b/);
	const renderedMusicUrls = Array.from(
		musicListHtml.matchAll(
			/<a\b(?=[^>]*\bmusic-row\b)[^>]*\bhref="([^"]+)"[^>]*>/g,
		),
		(match) => match[1],
	);
	expect(renderedMusicUrls).toEqual([...musicUrls]);
	expect(musicListHtml).not.toContain("<button");
	expect(page).not.toContain("data-music-");
	expect(page).not.toMatch(/\b(?:menu|nav|row|section)-number\b/);

	const navigation = page.match(
		/<nav\b(?=[^>]*\bsection-nav\b)[^>]*>([\s\S]*?)<\/nav>/,
	);
	expect(navigation).not.toBeNull();
	expect(navigation?.[0]).not.toMatch(/\bhidden\b/);
	expect(page).not.toContain("explore-menu");
	expect(page).not.toContain("circuit-mark");
	const sectionUrls = Array.from(
		navigation?.[1]?.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>/g) ?? [],
		(match) => match[1],
	);
	expect(sectionUrls).toEqual([
		"#projects",
		"#about",
		"#stack",
		"#calendar",
		"#music",
		"#social",
	]);
	const topLinks = Array.from(
		page.matchAll(
			/<a\b(?=[^>]*\bdata-back-to-top\b)[^>]*\bhref="([^"]+)"[^>]*>/g,
		),
		(match) => match[1],
	);
	expect(topLinks).toEqual(["/", "/"]);
	expect(page).not.toMatch(/<header\b[^>]*\bid="top"/);
	const brand = page.match(/<a\b(?=[^>]*\bbrand\b)[^>]*>([\s\S]*?)<\/a>/);
	expect(brand?.[1]).not.toContain("<svg");
});

test("the receiver ships no live data and keeps its instruments out of the accessibility tree", () => {
	const pagePath = join(repoRoot, "dist/index.html");
	if (!existsSync(pagePath)) {
		throw new Error("Run bun run build before this content regression test.");
	}
	const page = readFileSync(pagePath, "utf8");

	expect(page).toContain("viewport-fit=cover");
	expect(page).not.toMatch(/<canvas\b/);
	expect(page).not.toContain("data-hud-");
	expect(page).not.toContain("data-lit");

	// The clock, today's focus, and the needle are filled in by the browser,
	// in Berlin time, so nothing live is baked into the build.
	expect(page).toMatch(
		/<dl\b(?=[^>]*\bdata-live-readout\b)(?=[^>]*\bdata-pending\b)[^>]*>/,
	);
	expect(page).toMatch(/<time\b[^>]*\bdata-live-clock\b[^>]*><\/time>/);
	expect(page).toMatch(/<dd\b[^>]*\bdata-live-today\b[^>]*><\/dd>/);
	expect(page).toMatch(/<span\b[^>]*\bdata-live-zone\b[^>]*><\/span>/);

	const schedule = "src/content/calendar/schedule.yaml";
	const days = yamlValues(schedule, "day");
	const focus = yamlValues(schedule, "focus");
	const rows = Array.from(
		page.matchAll(/<div\b(?=[^>]*\bcalendar-row\b)[^>]*>/g),
		([tag]) => [
			tag.match(/\bdata-day="([^"]*)"/)?.[1],
			tag.match(/\bdata-focus="([^"]*)"/)?.[1],
		],
	);
	expect(rows).toEqual(days.map((day, index) => [day, focus[index]]));

	// The tuning scale: the week's days in order, and one station for each
	// run of days on the same focus. It is drawing, not content.
	const scale = page.match(
		/<div\b(?=[^>]*\bdata-scale\b)[^>]*>([\s\S]*?)<span class="scale-ghost"/,
	);
	expect(scale?.[0]).toContain('aria-hidden="true"');
	const scaleDays = Array.from(
		scale?.[1]?.matchAll(
			/<span\b[^>]*\bdata-scale-day\b[^>]*\bdata-day="([^"]+)"[^>]*>([^<]*)<\/span>/g,
		) ?? [],
		(match) => [match[1], match[2]],
	);
	expect(scaleDays).toEqual(days.map((day) => [day, day]));
	const stations = Array.from(
		scale?.[1]?.matchAll(
			/<span\b(?=[^>]*\bscale-station\b)[^>]*\bdata-days="([^"]+)"[^>]*>([^<]*)<\/span>/g,
		) ?? [],
		(match) => [match[1], match[2]],
	);
	expect(stations).toEqual([
		["Mon Tue", "intar.dev"],
		["Wed Thu", "Rawkode Academy"],
		["Fri", "Waddle"],
		["Sat Sun", "Off"],
	]);
	expect(scale?.[1]).not.toMatch(/>[^<]*\d[^<]*</);

	// The display is four seven-segment digits, all unlit until script reads
	// the clock.
	const display = page.match(
		/<svg\b(?=[^>]*\bdata-lcd\b)[^>]*>([\s\S]*?)<\/svg>/,
	);
	expect(display?.[0]).toContain('aria-hidden="true"');
	expect(display?.[1]?.match(/\bdata-digit\b/g)).toHaveLength(4);
	expect(display?.[1]?.match(/\bdata-segment="[a-g]"/g)).toHaveLength(28);

	// The knob is three radios in a named group; the drawn knob is hidden.
	const selector = page.match(
		/<fieldset\b(?=[^>]*\bdata-theme-knob\b)[^>]*>([\s\S]*?)<\/fieldset>/,
	);
	expect(selector?.[1]).toMatch(/<legend\b[^>]*>Colour theme<\/legend>/);
	const radios = Array.from(
		selector?.[1]?.matchAll(/<input\b[^>]*>/g) ?? [],
		([input]) => [
			input.match(/\btype="([^"]+)"/)?.[1],
			input.match(/\bname="([^"]+)"/)?.[1],
			input.match(/\bvalue="([^"]+)"/)?.[1],
		],
	);
	expect(radios).toEqual([
		["radio", "theme", "light"],
		["radio", "theme", "system"],
		["radio", "theme", "dark"],
	]);
	const labels = Array.from(
		selector?.[1]?.matchAll(
			/<span class="selector-label"[^>]*>([^<]*)<\/span>/g,
		) ?? [],
		(match) => match[1],
	);
	expect(labels).toEqual(["Light", "Auto", "Dark"]);
	expect(selector?.[1]).toMatch(
		/<div\b(?=[^>]*\bdata-knob\b)(?=[^>]*aria-hidden="true")[^>]*>/,
	);

	const subLabels = Array.from(
		page.matchAll(/<span\b(?=[^>]*\bsection-sub\b)[^>]*>([^<]*)<\/span>/g),
	);
	expect(subLabels.map((match) => match[1])).toEqual([
		"Projekte",
		"Profil",
		"Technische Daten",
		"Wochenplan",
		"Musik",
		"Kontakt",
	]);
	for (const [tag] of subLabels) {
		expect(tag).toContain('lang="de"');
		expect(tag).toContain('aria-hidden="true"');
	}
});
