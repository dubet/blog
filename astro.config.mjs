import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

export default defineConfig({
	site: "https://dubet.fr",
	output: "static",
	trailingSlash: "always",
	compressHTML: true,

	build: {
		inlineStylesheets: "never",
	},

	vite: {
		plugins: [tailwindcss()],
	},
});
