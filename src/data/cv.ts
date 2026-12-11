export const CV = {
	name: "Cyril Dubet",
	city: "Paris, France",
	email: "cyril@dubet.fr",
	github: "https://github.com/dubet",
	birthDate: new Date("1996-12-24"),
	programming: [
		{ label: "C++", level: 90 },
		{ label: "Python", level: 90 },
		{ label: "Bash", level: 90 },
		{ label: "TypeScript", level: 70 },
		{ label: "Rust", level: 60 },
	],
	languages: [
		{ key: "french", level: 100 },
		{ key: "english", level: 80 },
	] as const,
};
