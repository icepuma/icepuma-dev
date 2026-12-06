import { defineConfig, defineRecipe } from "@pandacss/dev";
import { palette } from "./src/styles/palette";

const colors = Object.fromEntries(
	Object.entries(palette).map(([name, value]) => [name, { value }]),
);

// A PC-98 key: a raised plate with a two-pixel rule that lights amber.
const key = defineRecipe({
	className: "key",
	base: {
		display: "inline-flex",
		alignItems: "center",
		gap: "2",
		minHeight: "44px",
		paddingInline: "4",
		bg: "panelRaised",
		color: "text",
		textStyle: "dot",
		textDecoration: "none",
		cursor: "pointer",
		boxShadow: "inset 0 0 0 2px {colors.ruleBright}",
		_hover: { boxShadow: "inset 0 0 0 2px {colors.amber}", color: "text" },
		_pressed: { boxShadow: "inset 0 0 0 2px {colors.amber}" },
		_active: { transform: "translateY(1px)" },
	},
	variants: {
		tone: {
			plain: {},
			// The one key per screen that matters most.
			primary: {
				bg: "amber",
				color: "ground",
				boxShadow: "inset 0 0 0 2px {colors.amber}",
				_hover: {
					bg: "text",
					color: "ground",
					boxShadow: "inset 0 0 0 2px {colors.text}",
				},
			},
		},
	},
	defaultVariants: { tone: "plain" },
});

// A framed box inside a window: save slots, quests, talks, secrets.
const card = defineRecipe({
	className: "card",
	base: {
		display: "block",
		bg: "ground",
		color: "text",
		textDecoration: "none",
		py: "4", px: "5",
		boxShadow: "inset 0 0 0 2px {colors.rule}",
	},
	variants: {
		interactive: {
			true: {
				_hover: { boxShadow: "inset 0 0 0 2px {colors.amber}", color: "text" },
				_focusVisible: { boxShadow: "inset 0 0 0 2px {colors.amber}" },
			},
		},
		found: {
			true: { boxShadow: "inset 0 0 0 2px {colors.green}" },
		},
	},
});

export default defineConfig({
	presets: ["@pandacss/preset-base", "@pandacss/preset-panda"],
	preflight: true,
	include: ["./src/**/*.{astro,ts}"],
	exclude: [],
	outdir: "styled-system",
	conditions: {
		extend: {
			// Everything that moves on its own stops when the visitor pauses.
			paused: ":root[data-paused] &",
		},
	},
	theme: {
		extend: {
			tokens: {
				colors,
				fonts: {
					dot: { value: "var(--font-dot), ui-monospace, monospace" },
					read: { value: "var(--font-read), system-ui, sans-serif" },
				},
				sizes: {
					column: { value: "1254px" },
				},
				shadows: {
					// The double rule of a PC-98 window: a gap, then a bright line.
					window: {
						value: "0 0 0 2px {colors.ground}, 0 0 0 4px {colors.ruleBright}",
					},
				},
			},
			textStyles: {
				// DotGothic16 is drawn on a 16-dot grid, so it is only ever set at
				// 16, 32 or 48 pixels, without smoothing where the platform allows.
				dot: {
					value: {
						fontFamily: "dot",
						fontWeight: "400",
						fontSize: "16px",
						lineHeight: "1.5",
						letterSpacing: "0",
						WebkitFontSmoothing: "none",
					},
				},
				dot32: {
					value: {
						fontFamily: "dot",
						fontWeight: "400",
						fontSize: "32px",
						lineHeight: "1.25",
						WebkitFontSmoothing: "none",
					},
				},
			},
			keyframes: {
				led: {
					"0%, 70%": { opacity: "1" },
					"71%, 100%": { opacity: "0.25" },
				},
				beacon: {
					"0%, 24%": { opacity: "1" },
					"25%, 100%": { opacity: "0" },
				},
				hop: { "50%": { transform: "translateY(-1px)" } },
				snore: {
					"0%": { transform: "translate(0, 0)", opacity: "0" },
					"15%": { opacity: "1" },
					"100%": { transform: "translate(-3px, -10px)", opacity: "0" },
				},
				blink: { "50%": { opacity: "0" } },
			},
			recipes: { key, card },
		},
	},
	globalVars: {
		"--gutter": "clamp(1rem, 4vw, 2.5rem)",
		"--fkeys": "3.5rem",
	},
	globalCss: {
		html: {
			bg: "ground",
			scrollPaddingTop: "6",
			scrollPaddingBottom: "calc(var(--fkeys) + 1rem)",
			// Art pixels per CSS pixel before script measures the column.
			"--k": "1",
			"@media (min-width: 900px)": { "--k": "2" },
			"@media (min-width: 1320px)": { "--k": "3" },
		},
		body: {
			bg: "ground",
			color: "text",
			fontFamily: "read",
			fontSize: "1.125rem",
			lineHeight: "1.6",
			paddingBottom: "var(--fkeys)",
		},
		"::selection": { bg: "amber", color: "ground" },
		a: {
			color: "link",
			textDecoration: "underline",
			textUnderlineOffset: "0.2em",
			textDecorationThickness: "2px",
			_hover: { color: "text" },
		},
		":focus-visible": {
			outline: "3px solid {colors.focus}",
			outlineOffset: "3px",
		},
		"[hidden]": { display: "none !important" },
		"@media (prefers-reduced-motion: reduce)": {
			"*, *::before, *::after": {
				animationDuration: "0.01ms !important",
				animationIterationCount: "1 !important",
				scrollBehavior: "auto !important",
			},
		},
	},
});
