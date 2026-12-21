const PHOTOS_PATH = "/api/photos";
const PHOTOS_LIMIT = 50;

type GalleryImage = {
	id?: string;
	name?: string;
	description?: string;
	contentType?: string;
	createdAt?: string;
};

type GalleryList = { data?: GalleryImage[]; total?: number };

export type Photo = {
	id: string;
	src: string;
	alt: string;
	takenAt?: string;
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

	let body: GalleryList;
	try {
		const upstream = await fetch(`${base}/images?limit=${PHOTOS_LIMIT}&offset=0`, {
			headers: { accept: "application/json" },
		});
		if (!upstream.ok) return unavailable(`upstream status ${upstream.status}`);
		body = (await upstream.json()) as GalleryList;
	} catch (error) {
		// DNS failures, timeouts and bad JSON land here instead of surfacing as a 500.
		return unavailable(error instanceof Error ? error.message : String(error));
	}
	const photos: Photo[] = (body.data ?? [])
		.filter((img) => img.id && (img.contentType ?? "image/").startsWith("image/"))
		.map((img) => ({
			id: img.id!,
			src: `${base}/images/${encodeURIComponent(img.id!)}`,
			alt: img.description || img.name || "Analog photograph",
			takenAt: img.createdAt,
		}));

	const response = Response.json(
		{ photos },
		{ headers: { "cache-control": "public, max-age=300, stale-while-revalidate=3600" } },
	);
	ctx.waitUntil(cache.put(cacheKey, response.clone()).catch(() => undefined));
	return response;
}

export default {
	async fetch(request, env, ctx) {
		const url = new URL(request.url);

		if (url.pathname === PHOTOS_PATH && request.method === "GET") {
			return listPhotos(request, env, ctx);
		}
		if (url.pathname.startsWith("/api/")) {
			return Response.json({ error: "not found" }, { status: 404 });
		}
		return new Response(null, { status: 404 });
	},
} satisfies ExportedHandler<Env>;
