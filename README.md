# dubet.fr

This is the source code of my website hosted at [`https://dubet.fr`](https://dubet.fr), built with [Astro](https://astro.build) and [Tailwind CSS](https://tailwindcss.com).

The site is a static, bilingual (French and English) CV. It is hosted on Firebase Hosting, which is a free way to host small static websites.

Before, I was using a Virtual Private Server (VPS) rented from OVH, which cost around 5 euros per month. Firebase is definitely a much more cost-effective solution for my needs.

## Setting up

You need Node (version in `.nvmrc`) and `pnpm`. Enable pnpm with `corepack enable pnpm`, then run `pnpm install`.

## Scripts

| Command        | What it does                                        |
| -------------- | --------------------------------------------------- |
| `pnpm dev`     | Start the dev server                                |
| `pnpm check`   | Type-check the Astro project (`astro check`)        |
| `pnpm lint`    | Run Biome (lint and format check)                   |
| `pnpm build`   | Type-check, then build the static site into `dist/` |
| `pnpm preview` | Serve the built `dist/` locally                     |

## Deployment

Every push to `main` runs `.github/workflows/firebase.yaml`: it installs dependencies from the lockfile, runs `pnpm lint` and `pnpm build`, then deploys `dist/` to the `live` channel of Firebase Hosting. The `/` path redirects to `/fr/` (see `firebase.json`).

## Design

A lot of effort has been made to make this website as lightweight as possible. The pages ship no JavaScript framework: the only script is the small scroll button, which Astro inlines. Pictures use `.webp`, and CSS is hashed and cached for a year.
