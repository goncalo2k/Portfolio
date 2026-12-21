# Portfolio (React + Three.js)

A personal storytelling site that opens with a cinematic camera animation built in three.js, then transitions into a set of curated sections (experience, education, projects, extracurriculars, contacts). Everything is driven by typed data sources so you only edit one place to update content.

## Tech Stack

- React 19 with TypeScript and Vite 7 for the app shell
- Three.js + @react-three/fiber/drei for the landing animation
- SCSS modules plus a small design system (`@goncalo2k/g2k-styles`)
- Cloudflare Workers via Wrangler for deployment

## Highlights

- Cinematic intro featuring a 3D camera that drops in, snaps a photo, rotates, and zooms toward the viewer before revealing the main content
- Sticky header with quick navigation between resume-style sections
- Rich cards for projects, experience, and education populated from `/src/data/*`
- Contact grid that surfaces social links, email, and other touchpoints
- Fully responsive layout tuned for desktop and mobile breakpoints

## Getting Started

```bash
pnpm install       # install dependencies
pnpm run dev       # start Vite dev server on http://localhost:5173
```

The project uses pnpm by default. If you prefer npm or yarn, delete the existing lockfile and regenerate it, but pnpm is recommended to stay consistent with the deployment tooling.

## Scripts

- `pnpm run dev` local development
- `pnpm run build` type-check plus production build
- `pnpm run preview` build then preview static output
- `pnpm run lint` lint the repo via eslint
- `pnpm run deploy` production build followed by `wrangler deploy`
- `pnpm run cf-typegen` regenerate worker type definitions

## Worker APIs

The Worker serves two read-only endpoints that the page polls. Both call upstream services server-side and cache briefly at the edge, so the browser never needs CORS access or tokens.

- `GET /api/photos`: every photo from the image-gallery API (`IMAGE_GALLERY_URL`), cached for 5 minutes.
- `GET /api/spotify/now-playing`: the current Spotify track from the provider's public `/spotify/currently-playing` (`SPOTIFY_PROVIDER_URL`), normalised to `{ status: "playing" | "paused" | "idle" | "offline", ... }` and cached for 15 seconds.

Both URLs are plain `vars` in `wrangler.jsonc`. Never put the provider's admin token in a `VITE_` variable: those are built into the public bundle.

## Project Layout

```
src/
  components/       reusable UI atoms (cards, chips, buttons)
  pages/            top-level route sections, including landing animation
  data/             typed data sources for resume sections
  assets/           static media (pfp, textures)
worker/             Cloudflare Worker entry point for deployment
public/             static assets served as-is
```

Update the data files under `src/data/` to refresh resume content. The landing animation lives in `src/pages/landing/landing.tsx`; you can drop in another GLB/GLTF model or adjust keyframes there.

## Deployment Notes

1. Run `pnpm run build` and ensure the bundle succeeds.
2. Configure Wrangler (`wrangler.jsonc`) with your Cloudflare account ID.
3. Execute `pnpm run deploy` to push the worker and assets.

## Credits

In this project, several assets were used. Here are the credits of such assets!

1. "Gaming Setup (low-poly)" (https://skfb.ly/oPvBW) by LagzDesign is licensed under Creative Commons Attribution (http://creativecommons.org/licenses/by/4.0/).

2. "Canon AT-1 Retro Camera" (https://skfb.ly/6ZwNB) by AleixoAlonso is licensed under Creative Commons Attribution (http://creativecommons.org/licenses/by/4.0/).
