import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, fontProviders } from "astro/config";

export default defineConfig({
	site: import.meta.env.DEV ? "http://localhost:4321" : "https://icepuma.dev",
	output: "static",
	fonts: [
		{
			// The 16-dot Japanese gothic that PC-98 system text was set in; only
			// used at multiples of 16px so its dots land on whole pixels.
			provider: fontProviders.google(),
			name: "DotGothic16",
			cssVariable: "--font-dot",
			weights: [400],
			styles: ["normal"],
			subsets: ["latin", "japanese"],
			display: "swap",
			fallbacks: ["ui-monospace", "monospace"],
		},
		{
			provider: fontProviders.google(),
			name: "Atkinson Hyperlegible Next",
			cssVariable: "--font-read",
			weights: [400, 600],
			styles: ["normal", "italic"],
			subsets: ["latin", "latin-ext"],
			display: "swap",
			fallbacks: ["system-ui", "sans-serif"],
		},
	],
	integrations: [
		mdx({
			optimize: true,
		}),
		sitemap({
			changefreq: "weekly",
			priority: 0.7,
			filter: (page) => !page.includes("/drafts/"),
		}),
	],
	vite: { plugins: [tailwindcss()] },
	prefetch: {
		prefetchAll: true,
		defaultStrategy: "viewport",
	},
	scopedStyleStrategy: "where",
});
