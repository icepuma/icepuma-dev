// The homepage sections, in page order. The function keys, the window title
// bars and the nav test all read this list, so a new section is one entry
// here plus a <Window id="..."> on the page.
export const sections = [
	{ id: "quests", title: "Quests", jp: "依頼", intro: "You might need me if:" },
	{ id: "projects", title: "Projects", jp: "作品", intro: "Things I build and maintain." },
	{ id: "talks", title: "Talks", jp: "講演", intro: "Talks I've given and content I've made." },
	{ id: "about", title: "About", jp: "人物" },
	{ id: "stack", title: "Stack", jp: "道具", intro: "What I work with." },
	{ id: "social", title: "Social", jp: "連絡", intro: "Where to find me." },
] as const satisfies readonly {
	id: string;
	title: string;
	jp: string;
	intro?: string;
}[];

export type SectionId = (typeof sections)[number]["id"];
