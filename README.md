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

The Worker serves two public, read-only endpoints that the page loads its data from, and pushes track changes to open tabs. Both endpoints call upstream services server-side and cache briefly at the edge, so the browser never needs CORS access or tokens.

- `GET /api/photos`: every visible photo from the image-gallery API (`IMAGE_GALLERY_URL`), cached for 5 minutes.
- `GET /api/spotify/now-playing`: the current Spotify track from the provider's public `/spotify/currently-playing` (`SPOTIFY_PROVIDER_URL`), normalised to `{ status: "playing" | "paused" | "idle" | "offline", ... }` and cached for 15 seconds.
- `GET /api/spotify/live`: a WebSocket that sends the same shape whenever the track changes, starts, stops or jumps. The page only polls every 30 seconds while this is down. While a tab is open, the `NowPlayingHub` Durable Object asks the provider to check Spotify every 3 seconds.
- `POST /api/spotify/webhook`: receives the provider's signed webhooks and passes them on to the open tabs.

Live updates need the `SPOTIFY_WEBHOOK_SECRET` secret, with the same value as the provider's `WEBHOOK_SIGNING_SECRET`. The Worker signs itself up for the webhooks at `SITE_URL` when the first tab opens. Without the secret, `/live` answers 503 and the page only polls. In local dev, where webhooks cannot arrive, the local Worker checks the staging provider every 3 seconds while a tab is open and pushes changes over the same connection.

Both URLs are plain `vars` in `wrangler.jsonc`. Never put the provider's admin token in a `VITE_` variable: those are built into the public bundle.

## Backoffice

`/admin` uploads photos, edits their descriptions, hides them from the site, turns them, dates and places them, groups them into stacks, puts each stack in order and deletes them, one or many at a time. A stack is a name that photos share. A story moment in `src/data/story.ts` can name one, and its visible photos then sit behind that moment's cover photo. A hidden photo is only visible in the backoffice: the public list leaves it out and its direct link answers 404. The public site stays a single page and does not link to it. Photos are redrawn in the browser before they upload (2560 px at most, JPEG), which removes their location data.

The page calls `/api/admin/*` on the Worker, which checks the Cloudflare Access sign-in and then calls the image-gallery API with a key that never reaches the browser. Until all of the setup below is done, those endpoints refuse every request.

1. In Cloudflare Zero Trust, create one self-hosted Access application with two destinations, `goncalo2k.com/admin` and `goncalo2k.com/api/admin`, and one Allow policy for your email.
2. In this repo, set the three secrets with `npx wrangler secret put <name>`:
   - `ACCESS_AUD`: the application's Audience (AUD) tag.
   - `ADMIN_EMAIL`: the only email that may manage photos.
   - `GALLERY_WRITE_KEY`: a long random string, such as the output of `openssl rand -hex 32`.
3. In the image-gallery repo, set `WRITE_API_KEY` to the same random string.

The staging site (`staging.goncalo2k.com`) uses the staging gallery, which has its own database, photo storage and key. A separate Access application covers the whole staging site with the same single email, and its Worker, `portfolio-staging`, has its own copy of the three secrets. A second one lets `/api/spotify/webhook` through without a sign-in, because the provider calls it and the Worker checks its signature.

The staging gallery and Spotify provider are closed as well. Each has an Access application that allows the same email and one service token. The staging Worker and local dev send that token when `ACCESS_CLIENT_ID` and `ACCESS_CLIENT_SECRET` are set, and then load photos through `/api/photos/<id>`, because a browser has no token. The live site has neither secret and calls its public services directly.

Local dev uses the staging services too, and refuses to change the live gallery. It has no sign-in. To use the backoffice locally, copy `.dev.vars.example` to `.dev.vars` and fill in the staging gallery's key and the service token.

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
