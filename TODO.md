# TODO: Maintainability and optimization

Audit of the project: dead dependencies, dead code, refactoring, and build/deploy.

## 1. Dead dependencies (`package.json`)

The site has no MDX or markdown content, and no Solid component is hydrated.

- [ ] **`@astrojs/mdx`**: no `.mdx` or `.md` file exists. Remove the package, the import, and the `mdx({...})` block in `astro.config.mjs`. This leaves `syntaxHighlight` and `shikiConfig` with nothing to configure.
- [ ] **`@astrojs/markdown-remark`**: only used for `unified` in that MDX block. Remove it.
- [ ] **`unist-util-visit`**: only used by `rehypeFootnotesPlugin`, which processes markdown the site doesn't have. Remove the package and the exported plugin from `astro.config.mjs`. This was a leftover from the removed blog page (commit `5c97577`).
- [ ] **`solid-js` and `@astrojs/solid-js`**: the only Solid use is `solid-icons`, which renders static SVGs inside `.astro` files.
  - Replace `solid-icons` with `astro-icon` plus `@iconify-json/bs`, or inline the 14 SVGs.
  - Then drop `solid-js`, `@astrojs/solid-js`, `solid-icons`, the `vite.resolve.noExternal: "solid-icons"` workaround, and `"jsxImportSource": "solid-js"` in `tsconfig.json`.
  - Expected benefit: no `dist/_astro/client.*.js` bundle, a smaller dependency tree, and faster builds.
  - If you keep Solid, at least run `astro build` and check what `dist/_astro/client.CEHR0527.js` contains. If it's only the Solid runtime, it's dead weight.
- [ ] **`i18next`**: used for about 15 `T()` calls on two JSON files. It's heavy for that job (see §3, item 1). Consider replacing it with a 10-line typed helper.
- [ ] **`firebase-tools` (devDependency)**: deployment goes through `FirebaseExtended/action-hosting-deploy` in CI, which doesn't use it. Remove it unless you run `firebase deploy` locally. It's by far the largest install.
- [ ] **`pnpm-workspace.yaml`**: this file is listed in `.gitignore` and is also tracked. Decide which is intended. `minimumReleaseAgeExclude` pins `astro@7.0.5` and `@astrojs/solid-js@7.0.1`, but the installed versions are 7.5.0 and 7.1.6, so those entries are stale and can be removed.

## 2. Dead code and dead config

- [ ] **`.hero-button-responsive`** in `src/styles/theme.css` is used nowhere. Delete it.
- [ ] **`.fg-2nd`** in `theme.css` is used nowhere. Delete it.
- [ ] **Redundant utility classes in `theme.css`**: `.bg-1st`, `.bg-2nd`, `.bg-4th`, `.bg-5th`, `.bg-black`, `.bg-white` and `.fg-white`.
  - Tailwind v4 already generates `bg-1st`, `text-white` and the rest from the `@theme` colours.
  - Redefining `bg-black` and `bg-white` is confusing, because `--color-black` and `--color-white` are overridden in `@theme` anyway.
  - Delete all of them and replace `fg-white` with `text-white`. Keep `body { ... }`.
- [ ] **`--breakpoint-*`** in `theme.css` redefines Tailwind's defaults. Only `xs` is custom, so keep `--breakpoint-xs: 320px` and delete the other five lines.
- [ ] **Missing/typo'd classes**:
  - `text-md` (`IndexPage.astro:72`) doesn't exist in Tailwind, so it has no effect. Use `text-base` or remove it.
  - `2xl:px-auto` (`IndexPage.astro:59`) isn't valid either. Remove it.
- [ ] **404 page: Russian translation**: `ru` in `src/pages/404.astro` is unreachable, because `LOCALE` can only be `fr` or `en`. Remove it.
- [ ] **404 page: duplicate CSS import**: `import "@styles/theme.css"` appears in `404.astro` and in `Default.astro`. Remove it from the 404 page.
- [ ] **`Footer`**: `IndexPage.astro` passes `locale={locale}` to `<Footer />`, but `Footer` has no `Props` and ignores it. Remove the prop.
- [ ] **`getCurrentYear`** (`common.ts`): `new Date(Date.now()).getFullYear().toString()` can be `String(new Date().getFullYear())`.
- [ ] **`tsconfig.json` path aliases**: `@icons/*` points to a directory that doesn't exist, and `@stylesheets/*` to `src/stylesheets` (the real one is `src/styles`). Remove those two.
  - `@locales/*` and `@/*` overlap with the others.
  - The code mixes `@components/...`, `@/layouts/Default.astro` (`IndexPage.astro`) and `@layouts/Default.astro` (`404.astro`). Pick one.
  - Also review `moduleResolution`/`module: node16` against Astro's recommended base config.
- [ ] **`biome.json`**: the `.astro` override disables `noUnusedVariables` and `noUnusedImports`. That hides real dead code, so Biome can't flag it. Biome's Astro support is partial, though, so test turning the rules back on first. Also, `files.includes` has `"!!**/dist"`, which is harmless but redundant with `useIgnoreFile`.
- [ ] **`.gitignore`**: it contains yarn entries (`.yarn`, `yarn-*-log*`), but the project uses pnpm. Remove them.
- [ ] **`public/robots.txt`**: `Allow: *` is not valid robots syntax (it should be `Allow: /`). There's also no `Sitemap:` line. Fix the first and consider adding `@astrojs/sitemap` for the second.
- [ ] **`ScreenTooSmall.astro`**: it's a `<header>` that is always in the DOM and hidden with `xs:hidden`. `Default.astro` also wraps the slot in `hidden xs:block`, so two elements do the same job. Collapse these into a single mechanism.

## 3. Refactoring and clearer code

- [ ] **i18n pipeline (`common.ts`)**
  - `I18N` is an IIFE that initialises a global singleton, and `initLocale` mutates it with `changeLanguage`. This is stateful and order-dependent, and it works only because the build is sequential.
  - A plain function would do: `const t = (locale) => (key) => resources[locale][key]`.
  - `Default.astro` and `IndexPage.astro` both call `initLocale`. Pass `T` down, or derive it in one place.
- [ ] **Typed translations**
  - `T("index.description", { returnObjects: true }) as string[]` and the `as EducationEntry[]` / `as EmploymentEntry[]` casts bypass type-checking.
  - Import the JSON directly (`import en from "@locales/en.json"`), pick by locale, and type it with `satisfies` against a shared `Translation` type. A typo in a key or a missing key in `fr.json` then fails `astro check`.
- [ ] **`getFormattedDate`**
  - Use `Intl.DateTimeFormat` with `dateStyle: "full"` for both locales, and keep the custom code only for English ordinals (`Intl.PluralRules` with `type: "ordinal"` handles that).
  - The current `default: throw` branch is unreachable, because `Locale` is a closed union.
  - It's also called at build time with `new Date()` and the local time zone. Pass `timeZone: "UTC"` so the output doesn't depend on the CI machine.
- [ ] **`getAge`**: the `getUTCFullYear() - 1970` trick is wrong on birthdays (it's off by one for part of the year). Compute it from year/month/day differences instead. Currently the age can display incorrectly around 24 December.
- [ ] **Constants**: `COPYRIGHT_DATE: string = "2023"` can be a number, and the `: string` annotations on `const` literals are redundant. Move `CV` data (birth date, programming levels, name, city, email, GitHub URL) out of `IndexPage.astro` into `common.ts` or a `src/data/cv.ts` file. The hard-coded `"Cyril Dubet"`, `"Paris, France"` and `cyril@dubet.fr` should come from there too.
- [ ] **`IndexPage.astro`**
  - It does everything: data, layout and the 3 `section-title` blocks. Extract a `<SectionTitle icon={...} title={...}>` component.
  - Extract an `<InfoBadge>` component for the three repeated `.info` blocks.
  - `(CV.languages).map(...)` has needless parentheses.
  - `getFormattedDate(...) + " (" + getAge(...) + " " + T(...) + ")"` should be a template literal.
- [ ] **Profile `<img>` in `IndexPage`**: it has `loading="lazy"` but is above the fold, so remove it. Add `width`/`height` to avoid layout shift. Consider Astro's `<Image>` from `src/assets` for automatic sizing, instead of a raw file in `public/`.
- [ ] **`alt` text**: `alt="Photograph of Cyril Dubet"` is English-only even on the French page. Move it to the locale files.
- [ ] **Locale switcher in `HeroHeader.astro`**
  - It uses a hard-coded `["en", "fr"]` and string concatenation `"/" + l + "/"`. Export a `LOCALES` const from `common.ts` and reuse it (`Locale` becomes `(typeof LOCALES)[number]`).
  - It uses loose `==`, and the `l` type is `string` instead of `Locale`.
  - The active-locale button is disabled; consider `<span aria-current="true">` instead.
  - Add `hreflang` alternates and `<link rel="alternate">` in `<head>`.
- [ ] **`404.astro`**: it has its own inline translations, separate from the `locales/*.json` files. Move them into the locale files. Derive the locale with a small helper (also useful for the switcher), and import `Locale` and `LOCALES` instead of repeating the strings. Also note it sets `<header>` as the page root with no `<main>`.
- [ ] **Duplicate pages**: `pages/en/index.astro` and `pages/fr/index.astro` are identical apart from one string. Replace them with `pages/[locale]/index.astro` and `getStaticPaths()` over `LOCALES`.
- [ ] **`Default.astro`**: `locale: string` is cast to `Locale` with `as`. Type it as `Locale`. The `<head>` is missing `og:*` and canonical tags. `<meta charset>`/`viewport` should come first, before `<link>`.
- [ ] **`Card.astro`**: it takes `host` while the data types say `institution`/`company`. Normalise the field names in `EducationEntry` and `EmploymentEntry` (for example both use `host`) so the `IndexPage` mapping isn't needed.
  - `class=" flex ..."` has stray leading spaces (also in Footer, HeroHeader and IndexPage). Biome's formatter doesn't touch Astro class strings, so clean them up by hand or add `prettier-plugin-astro`.
  - The tags have `cursor-pointer` and hover effects but are not interactive. That's misleading UX, so remove `cursor-pointer`.
- [ ] **`ProgressBar.astro`**: add `role="progressbar"`, `aria-valuenow`, `aria-valuemin` and `aria-valuemax` (or use `<progress>`), and use `style={{ width: \`${level}%\` }}` instead of the backtick attribute.
- [ ] **`ScrollButton.astro`**: the script uses `getElementsByTagName('main')[0]` and `getElementById`. `document.querySelector("main")` is clearer. It's the only client-side JS in the project, so it's the only reason the build should output JS once Solid is removed.
- [ ] **Duplicated and leftover styles (`theme.css`)**: `.hero-button` and the unused `.hero-button-responsive` share the same hover and disabled blocks. With the latter deleted, this goes away. `.footnotes` and `[data-footnote-ref]` rules, and `[data-twemoji]`, are also leftovers from the markdown/blog era. Check for any usage and delete them.
- [ ] **Merriweather `@font-face` blocks**: the three copies each carry the same long comment. Remove the comments. Only the 700 weight is preloaded, so consider preloading the regular weight too (or confirm that's intentional). Check whether the italic is used at all and delete it if not.

## 4. Build and deploy

- [ ] **Minification is split from the build.** `astro build` + `pnpm minify` (a separate `html-minifier-terser` pass) is redundant with `compressHTML: true`, which Astro already does. Measure the size difference. If the gain is small, remove `html-minifier-terser`, the config file and the CI step. If you keep it, make `build` call `minify` so there is a single command.
- [ ] **Add a `lint` script** (`biome check`) and run it in CI. Currently Biome is configured and never run automatically.
- [ ] **CI workflow (`firebase.yaml`)**
  - It uses `corepack use pnpm@11.1.3`, which disagrees with `packageManager` (`pnpm@12.5.1`) in `package.json`. `corepack use` also rewrites `package.json`. Drop that line, since `corepack enable` already reads `packageManager`.
  - Use `pnpm install --frozen-lockfile`.
  - Add the pnpm cache option to `setup-node`, and bump `actions/checkout`/`setup-node` to current majors.
  - It deploys on every push to `main` without a lint or typecheck gate beyond `pnpm build`. Add a PR-preview job (`channelId` other than `live`) if you want reviews.
- [ ] **Node version**: `README` and CI both say Node 26 with `check-latest: true`, which makes builds non-reproducible. Add an `.nvmrc` or `engines` field and pin it.
- [ ] **`firebase.json` cache headers**: the Cache-Control `max-age=31536000` applies to `.css`, but the CSS is emitted as an unhashed `assets/style.css` (forced by `assetFileNames` in `astro.config.mjs`). A year-long cache on a non-hashed file means style updates won't reach returning visitors. Either let Astro hash the filename (and drop the `assetFileNames` override), or lower the cache lifetime for the CSS. Long-caching `/assets/fonts/*.woff2` is fine.
- [ ] **Root redirect**: `redirects: { "/": "/fr" }` generates a meta-refresh HTML page. Prefer a Firebase `redirects` rule in `firebase.json` (a real 301), or serve from `Accept-Language`. Also, `HeroHeader` links to `/en/` but the redirect and the 404 link to `/fr` (no trailing slash). Pick one convention and set `trailingSlash` in the Astro config.
- [ ] **`README.md`**: the blog-post sentence is out of date, since the blog page was removed. The README doesn't list the scripts (`dev`, `check`, `build`, `minify`). Add the deploy flow.

## Suggested order

1. Dead dependencies (§1, items 1–3, 6, 7) and dead CSS/config (§2). These are quick and low-risk.
2. Types and i18n (§3, items 1–4 and the duplicate-pages item), which gives the biggest maintainability win.
3. Component extraction (rest of §3).
4. Solid → static icons (§1, `solid-js` item), then re-measure the build output.
5. CI/caching fixes (§4, especially the CI workflow and `firebase.json` items, which are real bugs).

Not yet done: run `astro check` and `biome check` to confirm which of these they already flag. Some dead-code items may show up once the `.astro` override in `biome.json` is relaxed.
