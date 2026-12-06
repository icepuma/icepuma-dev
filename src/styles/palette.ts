// The night palette, after the 16-colour PC-98 scenes it frames. The site has
// one ground: it is always a little after dark here. panda.config.ts turns
// these into colour tokens, and tests/contrast.test.ts measures them, so keep
// six-digit hex values.
export const palette = {
	ground: "#0e0e1f",
	panel: "#17172e",
	panelRaised: "#20203f",
	text: "#eeeedd",
	muted: "#b8b8c8",
	faint: "#9a9abb",
	rule: "#3a3a66",
	ruleBright: "#6a6aa8",
	link: "#ff7799",
	cyan: "#66ccdd",
	amber: "#ffb45a",
	green: "#77dd99",
	red: "#ff5566",
	focus: "#ffb45a",
	// The scene's own backdrop, behind the art while it loads.
	glass: "#0b0a26",
} as const;

export type PaletteToken = keyof typeof palette;
