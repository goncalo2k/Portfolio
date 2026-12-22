import { ADMIN_PATH, handleAdmin, type AdminEnv } from "./admin";

const PHOTOS_PATH = "/api/photos";
const NOW_PLAYING_PATH = "/api/spotify/now-playing";
const NOW_PLAYING_TTL = 15;
const PAGE_SIZE = 100;
const MAX_PHOTOS = 2000;

type GalleryImage = {
	id?: string;
	name?: string;
	description?: string;
	contentType?: string;
	createdAt?: string;
	stack?: string;
};

type GalleryList = { data?: GalleryImage[]; total?: number };

export type Photo = {
	id: string;
	src: string;
	alt: string;
	takenAt?: string;
	stack?: string;
};

// The gallery API is called from the worker, not the browser: no CORS setup needed,
// and the list response is cached at the edge for a few minutes.
async function listPhotos(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
	const cache = caches.default;
	const cacheKey = new Request(new URL(PHOTOS_PATH, request.url).toString());
	const cached = await cache.match(cacheKey).catch(() => undefined);
	if (cached) return cached;

	const unavailable = (reason: string) => {
		console.warn(`[photos] gallery unavailable: ${reason}`);
		return Response.json({ photos: [] satisfies Photo[], error: "gallery unavailable" }, { status: 502 });
	};

	const base = (env.IMAGE_GALLERY_URL ?? "").replace(/\/$/, "");
	if (!base) return unavailable("IMAGE_GALLERY_URL is not set");

	// The gallery caps each page, so walk the pages to get the whole catalog.
	const images: GalleryImage[] = [];
	try {
		for (let offset = 0; offset < MAX_PHOTOS; offset += PAGE_SIZE) {
			const upstream = await fetch(`${base}/images?limit=${PAGE_SIZE}&offset=${offset}`, {
				headers: { accept: "application/json" },
			});
			if (!upstream.ok) return unavailable(`upstream status ${upstream.status}`);
			const page = (await upstream.json()) as GalleryList;
			const data = page.data ?? [];
			images.push(...data);
			const total = page.total ?? 0;
			if (data.length < PAGE_SIZE || (total && images.length >= total)) break;
		}
	} catch (error) {
		// DNS failures, timeouts and bad JSON land here instead of surfacing as a 500.
		return unavailable(error instanceof Error ? error.message : String(error));
	}

	const photos: Photo[] = images
		.filter((img) => img.id && (img.contentType ?? "image/").startsWith("image/"))
		.map((img) => ({
			id: img.id!,
			src: `${base}/images/${encodeURIComponent(img.id!)}`,
			alt: img.description || img.name || "Analog photograph",
			takenAt: img.createdAt,
			stack: img.stack,
		}));

	const response = Response.json(
		{ photos },
		{ headers: { "cache-control": "public, max-age=300" } },
	);
	ctx.waitUntil(cache.put(cacheKey, response.clone()).catch(() => undefined));
	return response;
}

export type NowPlaying =
	| { status: "offline" }
	| { status: "idle" }
	| {
			status: "playing" | "paused";
			track: string;
			artists: string[];
			album?: string;
			artUrl?: string;
			url?: string;
			progressMs: number;
			durationMs: number;
			fetchedAt: number;
	  };

type SpotifyArtist = { name?: string };
type SpotifyImage = { url?: string; width?: number };
type SpotifyItem = {
	name?: string;
	duration_ms?: number;
	artists?: SpotifyArtist[];
	album?: { name?: string; images?: SpotifyImage[] };
	show?: { name?: string; images?: SpotifyImage[] };
	images?: SpotifyImage[];
	external_urls?: { spotify?: string };
};
type SpotifyCurrentlyPlaying = {
	is_playing?: boolean;
	isPlaying?: boolean;
	progress_ms?: number;
	item?: SpotifyItem | null;
};

// The provider passes Spotify's raw JSON through, except for "nothing playing", which is
// { isPlaying: false }. Normalise both into one small shape for the card.
function toNowPlaying(raw: SpotifyCurrentlyPlaying): NowPlaying {
	const item = raw.item;
	const playing = raw.is_playing ?? raw.isPlaying ?? false;
	if (!item || !item.name) return { status: "idle" };
	const images = item.album?.images ?? item.images ?? item.show?.images ?? [];
	// Spotify lists art largest first; the card shows it at 48px, so take a small one.
	const art = [...images].reverse().find((img) => (img.width ?? 0) >= 64) ?? images[0];
	return {
		status: playing ? "playing" : "paused",
		track: item.name,
		artists: (item.artists ?? []).map((a) => a.name ?? "").filter(Boolean),
		album: item.album?.name ?? item.show?.name,
		artUrl: art?.url,
		url: item.external_urls?.spotify,
		progressMs: raw.progress_ms ?? 0,
		durationMs: item.duration_ms ?? 0,
		fetchedAt: Date.now(),
	};
}

// Proxied through the worker: no CORS dependency on the provider, and a short edge cache
// so visitors don't each trigger a Spotify API call.
async function nowPlaying(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
	const cache = caches.default;
	const cacheKey = new Request(new URL(NOW_PLAYING_PATH, request.url).toString());
	const cached = await cache.match(cacheKey).catch(() => undefined);
	if (cached) return cached;

	let body: NowPlaying = { status: "offline" };
	const base = (env.SPOTIFY_PROVIDER_URL ?? "").replace(/\/$/, "");
	if (base) {
		try {
			const upstream = await fetch(`${base}/spotify/currently-playing`, { headers: { accept: "application/json" } });
			if (upstream.ok) body = toNowPlaying((await upstream.json()) as SpotifyCurrentlyPlaying);
			else console.warn(`[spotify] provider status ${upstream.status}: ${(await upstream.text()).slice(0, 200)}`);
		} catch (error) {
			console.warn(`[spotify] provider unreachable: ${error instanceof Error ? error.message : String(error)}`);
		}
	}

	const response = Response.json(body, { headers: { "cache-control": `public, max-age=${NOW_PLAYING_TTL}` } });
	ctx.waitUntil(cache.put(cacheKey, response.clone()).catch(() => undefined));
	return response;
}

export default {
	async fetch(request, env, ctx) {
		const url = new URL(request.url);

		if (url.pathname === PHOTOS_PATH && request.method === "GET") {
			return listPhotos(request, env, ctx);
		}
		if (url.pathname === NOW_PLAYING_PATH && request.method === "GET") {
			return nowPlaying(request, env, ctx);
		}
		if (url.pathname.startsWith(ADMIN_PATH)) {
			// Drop the cached public list, so a change shows on the site without waiting for it to expire.
			const publicList = new Request(new URL(PHOTOS_PATH, request.url).toString());
			return handleAdmin(request, env, () => caches.default.delete(publicList).catch(() => false));
		}
		if (url.pathname.startsWith("/api/")) {
			return Response.json({ error: "not found" }, { status: 404 });
		}
		return new Response(null, { status: 404 });
	},
} satisfies ExportedHandler<AdminEnv>;
