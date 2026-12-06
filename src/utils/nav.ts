// Lights the function key for the section on screen, and keeps that key in
// view when the bar scrolls sideways on a phone.
export function initNav() {
	const links = new Map(
		Array.from(
			document.querySelectorAll<HTMLAnchorElement>("[data-fkey]"),
			(link) => [link.dataset.fkey ?? "", link],
		),
	);
	const sections = [...links.keys()]
		.map((id) => document.getElementById(id))
		.filter((section): section is HTMLElement => section !== null);
	if (!sections.length) return;
	let current = "";
	const light = (id: string) => {
		if (id === current) return;
		current = id;
		for (const [key, link] of links) {
			if (key === id) {
				link.setAttribute("aria-current", "location");
				link.scrollIntoView({ block: "nearest", inline: "nearest" });
			} else link.removeAttribute("aria-current");
		}
	};
	const visible = new Set<string>();
	// The last section is too short to reach the middle of the screen, so at
	// the bottom of the page it wins outright.
	const atBottom = () =>
		window.innerHeight + window.scrollY >=
		document.documentElement.scrollHeight - 2;
	const update = () => {
		const last = sections.at(-1);
		if (last && atBottom()) return light(last.id);
		const first = sections.find((section) => visible.has(section.id));
		light(first?.id ?? "");
	};
	// A section counts once it crosses the middle band of the screen.
	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (entry.isIntersecting) visible.add(entry.target.id);
				else visible.delete(entry.target.id);
			}
			update();
		},
		{ rootMargin: "-40% 0px -50% 0px" },
	);
	for (const section of sections) observer.observe(section);
	window.addEventListener("scroll", update, { passive: true });
}
