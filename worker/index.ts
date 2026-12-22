import { ADMIN_PATH, handleAdmin, type AdminEnv } from "./admin";
import { connectLive, LIVE_PATH, receiveWebhook, WEBHOOK_PATH, type LiveEnv } from "./live";
import { fetchNowPlaying } from "./now-playing";

export { NowPlayingHub } from "./live";
import { fetchService, PHOTO_PATH, photoUrl, servePhoto, usesServiceToken, type ServiceEnv } from "./services";

const PHOTOS_PATH = "/api/photos";
const NOW_PLAYING_PATH = "/api/spotify/now-playing";
const NOW_PLAYING_TTL = 15;
const PHOTOS_TTL = 60;
const PAGE_SIZE = 100;
const MAX_PHOTOS = 2000;

type GalleryImage = {
	id?: string;
	name?: string;
	description?: string;
	contentType?: string;
	createdAt?: string;
	stack?: string;
	stackPosition?: number;
	rotation?: number;
	takenOn?: string;
	location?: string;
};

type GalleryList = { data?: GalleryImage[]; total?: number };

export type Photo = {
	id: string;
	src: string;
	alt: string;
	/** As exactly as it is known: 2019, 2019-06 or 2019-06-14. */
	takenOn?: string;
	location?: string;
	stack?: string;
	stackPosition?: number;
};

// The gallery API is called from the worker, not the browser: no CORS setup needed,
// and on the live site the list is cached at the edge for a moment.
async function listPhotos(request: Request, env: ServiceEnv, ctx: ExecutionContext): Promise<Response> {
	// The live site keeps the list for a minute. Every change made in its backoffice drops that copy, but only in the
	// data centre that handled it, so the minute is the longest anyone else can wait. Staging and local dev, which use
	// a closed gallery, keep nothing: they are for checking changes, and the gallery can also change without them.
	const keep = !usesServiceToken(env);
	const cache = caches.default;
	const cacheKey = new Request(new URL(PHOTOS_PATH, request.url).toString());
	const cached = keep && (await cache.match(cacheKey).catch(() => undefined));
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
			const upstream = await fetchService(env, `${base}/images?limit=${PAGE_SIZE}&offset=${offset}`, {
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
			src: photoUrl(env, base, img.id!, img.rotation),
			alt: img.description || img.name || "Analog photograph",
			takenOn: img.takenOn,
			location: img.location,
			stack: img.stack,
			stackPosition: img.stackPosition,
		}));

	const response = Response.json(
		{ photos },
		// Browsers ask every time, so a change in the backoffice shows on the next reload.
		{ headers: { "cache-control": keep ? `public, max-age=0, s-maxage=${PHOTOS_TTL}` : "no-store" } },
	);
	if (keep) ctx.waitUntil(cache.put(cacheKey, response.clone()).catch(() => undefined));
	return response;
}

// Proxied through the worker: no CORS dependency on the provider, and a short edge cache
// so visitors don't each trigger a Spotify API call.
async function nowPlaying(request: Request, env: ServiceEnv, ctx: ExecutionContext): Promise<Response> {
	const cache = caches.default;
	const cacheKey = new Request(new URL(NOW_PLAYING_PATH, request.url).toString());
	const cached = await cache.match(cacheKey).catch(() => undefined);
	if (cached) return cached;

	const body = await fetchNowPlaying(env);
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
		if (url.pathname.startsWith(PHOTO_PATH) && request.method === "GET") {
			return servePhoto(env, (env.IMAGE_GALLERY_URL ?? "").replace(/\/$/, ""), url.pathname.slice(PHOTO_PATH.length));
		}
		if (url.pathname === NOW_PLAYING_PATH && request.method === "GET") {
			return nowPlaying(request, env, ctx);
		}
		if (url.pathname === LIVE_PATH && request.method === "GET") {
			return connectLive(request, env);
		}
		if (url.pathname === WEBHOOK_PATH && request.method === "POST") {
			return receiveWebhook(request, env, ctx);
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
} satisfies ExportedHandler<AdminEnv & LiveEnv & ServiceEnv>;
