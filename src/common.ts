import enLocale from "@locales/en.json";
import frLocale from "@locales/fr.json";

export const LOCALES = ["en", "fr"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "fr";
export const COPYRIGHT_DATE = 2023;

// The French file must have the same shape as the English one: a missing or
// renamed key becomes a type error here (and in `astro check`).
export type Translation = typeof enLocale;
const fr = frLocale satisfies Translation;

const RESOURCES: Record<Locale, Translation> = { en: enLocale, fr };

export const getTranslation = (locale: Locale): Translation =>
	RESOURCES[locale];

export interface EducationEntry {
	label: string;
	years: string;
	host: string;
	location: string;
}

export interface EmploymentEntry {
	label: string;
	years: string;
	host: string;
	location: string;
	content: string[];
	tags: string[];
}

export const isLocale = (value: string): value is Locale =>
	(LOCALES as readonly string[]).includes(value);

/** Age in whole years, computed on UTC calendar dates to match `birthDate`. */
export const getAge = (birthDate: Date, today: Date = new Date()): number => {
	let age = today.getUTCFullYear() - birthDate.getUTCFullYear();
	const monthDiff = today.getUTCMonth() - birthDate.getUTCMonth();
	if (
		monthDiff < 0 ||
		(monthDiff === 0 && today.getUTCDate() < birthDate.getUTCDate())
	) {
		age--;
	}
	return age;
};

const EN_ORDINAL_SUFFIXES: Partial<Record<Intl.LDMLPluralRule, string>> & {
	other: string;
} = {
	one: "st",
	two: "nd",
	few: "rd",
	other: "th",
};

export const getFormattedDate = (date: Date, locale: Locale): string => {
	const format = (options: Intl.DateTimeFormatOptions) =>
		new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(
			date,
		);

	const day = date.getUTCDate();
	const year = date.getUTCFullYear();
	const weekday = format({ weekday: "long" });
	const month = format({ month: "long" });

	if (locale === "en") {
		const suffix =
			EN_ORDINAL_SUFFIXES[
				new Intl.PluralRules("en", { type: "ordinal" }).select(day)
			];
		return `${weekday}, ${month} ${day}${suffix}, ${year}`;
	}

	const suffix = day === 1 ? "er" : "";
	return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${day}${suffix} ${month} ${year}`;
};

export const getCurrentYear = (): string => String(new Date().getFullYear());
