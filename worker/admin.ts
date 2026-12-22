import { createRemoteJWKSet, jwtVerify } from "jose";
import { fetchService, photoUrl, rotationQuery, type ServiceEnv } from "./services";

export const ADMIN_PATH = "/api/admin/";
const IMAGES_PATH = `${ADMIN_PATH}images`;
const PAGE_SIZE = 100;
const MAX_DESCRIPTION_LENGTH = 1000;
const MAX_STACK_NAME_LENGTH = 60;
// The only galleries local dev may change. The live one is left out on purpose.
const DEV_GALLERIES = new Set(["localhost", "127.0.0.1", "[::1]", "staging.image-gallery.goncalo2k.com"]);

// Set with `wrangler secret put`, so they are missing from the generated Env.
export type AdminEnv = ServiceEnv & {
	ACCESS_AUD?: string;
	ADMIN_EMAIL?: string;
	GALLERY_WRITE_KEY?: string;
};

type GalleryImage = {
	id: string;
	name?: string;
	description?: string;
	contentType?: string;
	createdAt?: string;
	hidden?: boolean;
	stack?: string;
	stackPosition?: number;
	rotation?: number;
	takenOn?: string;
	location?: string;
};

export type AdminImage = {
	id: string;
	src: string;
	name: string;
	description: string;
	createdAt?: string;
	hidden?: boolean;
	stack?: string;
	stackPosition?: number;
	rotation?: number;
	takenOn?: string;
	location?: string;
};

const fail = (status: number, error: string) =>
	Response.json({ error }, { status, headers: { "cache-control": "no-store" } });

const ok = (body: unknown, status = 200) =>
	Response.json(body, { status, headers: { "cache-control": "no-store" } });

let keys: { url: string; get: ReturnType<typeof createRemoteJWKSet> } | undefined;

// Cloudflare Access signs in the visitor before the request gets here. Checking its token again
// keeps the API closed on hostnames Access does not cover, such as workers.dev, and if the
// Access application is ever removed or opened to more people.
async function authorize(request: Request, env: AdminEnv): Promise<Response | undefined> {
	// Replaced with `false` in every production build. Local dev has no Access in front of it.
	if (import.meta.env.DEV) return undefined;

	if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || !env.ADMIN_EMAIL) {
		return fail(503, "The backoffice is not set up yet");
	}
	const token = request.headers.get("cf-access-jwt-assertion");
	if (!token) return fail(401, "Sign in required");

	const url = `${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`;
	if (keys?.url !== url) keys = { url, get: createRemoteJWKSet(new URL(url)) };
	try {
		const { payload } = await jwtVerify(token, keys.get, {
			issuer: env.ACCESS_TEAM_DOMAIN,
			audience: env.ACCESS_AUD,
			algorithms: ["RS256"],
		});
		const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
		if (email !== env.ADMIN_EMAIL.trim().toLowerCase()) return fail(403, "This account cannot manage photos");
	} catch (error) {
		console.warn(`[admin] rejected token: ${error instanceof Error ? error.message : String(error)}`);
		return fail(401, "Sign in required");
	}
	return undefined;
}

const toAdminImage = (env: AdminEnv, base: string, image: GalleryImage): AdminImage => ({
	id: image.id,
	// The gallery refuses hidden photos to the public, so the backoffice loads those through this worker.
	src: image.hidden ? `${IMAGES_PATH}/${image.id}/file${rotationQuery(image.rotation)}` : photoUrl(env, base, image.id, image.rotation),
	name: image.name ?? "",
	description: (image.description ?? "").trim(),
	createdAt: image.createdAt,
	hidden: image.hidden ?? false,
	stack: image.stack,
	stackPosition: image.stackPosition,
	rotation: image.rotation ?? 0,
	takenOn: image.takenOn,
	location: image.location,
});

async function listImages(env: AdminEnv, base: string, authorization: string): Promise<Response> {
	const images: AdminImage[] = [];
	for (;;) {
		const upstream = await fetchService(env, `${base}/images?limit=${PAGE_SIZE}&offset=${images.length}`, {
			headers: { accept: "application/json", authorization },
		});
		if (!upstream.ok) return fail(502, `The gallery answered with status ${upstream.status}`);
		const { data = [], total = 0 } = (await upstream.json()) as { data?: GalleryImage[]; total?: number };
		images.push(...data.map((image) => toAdminImage(env, base, image)));
		if (data.length === 0 || images.length >= total) return ok({ images });
	}
}

async function galleryError(upstream: Response, fallback: string): Promise<Response> {
	if (upstream.status === 401 || upstream.status === 403) {
		return fail(502, "The gallery rejected the write key. Check GALLERY_WRITE_KEY.");
	}
	const body = (await upstream.json().catch(() => ({}))) as { errorMessage?: string };
	const status = upstream.status >= 500 ? 502 : upstream.status;
	return fail(status, body.errorMessage ?? fallback);
}

export async function handleAdmin(request: Request, env: AdminEnv, onChange: () => Promise<unknown>): Promise<Response> {
	const denied = await authorize(request, env);
	if (denied) return denied;

	const url = new URL(request.url);
	const base = (env.IMAGE_GALLERY_URL ?? "").replace(/\/$/, "");
	if (!base) return fail(503, "IMAGE_GALLERY_URL is not set");

	const isCollection = url.pathname === IMAGES_PATH;
	const isOrder = url.pathname === `${IMAGES_PATH}/order`;
	const [, id, file] = url.pathname.match(/^\/api\/admin\/images\/([0-9a-f-]{36})(\/file)?$/i) ?? [];
	if (!isCollection && !isOrder && !id) return fail(404, "Not found");

	try {
		if (!env.GALLERY_WRITE_KEY) return fail(503, "GALLERY_WRITE_KEY is not set");
		const authorization = `Bearer ${env.GALLERY_WRITE_KEY}`;

		if (request.method === "GET" && isCollection) return await listImages(env, base, authorization);
		if (request.method === "GET" && file) {
			const upstream = await fetchService(env, `${base}/images/${id}`, { headers: { authorization } });
			if (!upstream.ok) return await galleryError(upstream, "The photo could not be loaded");
			return new Response(upstream.body, {
				headers: {
					"content-type": upstream.headers.get("content-type") ?? "application/octet-stream",
					"content-security-policy": "default-src 'none'; sandbox",
					"x-content-type-options": "nosniff",
					"cache-control": "private, no-store",
				},
			});
		}
		if (file) return fail(405, "Method not allowed");

		// The Access cookie travels with requests other sites start, so only accept our own pages.
		if (request.headers.get("origin") !== url.origin) return fail(403, "Cross-site request blocked");

		if (import.meta.env.DEV && !DEV_GALLERIES.has(new URL(base).hostname)) {
			return fail(403, "Local dev is pointed at the live gallery, so changes are off. See the README.");
		}

		if (request.method === "POST" && isCollection) {
			const upstream = await fetchService(env, `${base}/images`, {
				method: "POST",
				headers: { authorization, "content-type": request.headers.get("content-type") ?? "" },
				body: request.body,
			});
			if (!upstream.ok) return await galleryError(upstream, "The upload failed");
			// The gallery answers 200 with the older photo when the name is taken, and drops the new file.
			if (upstream.status === 200) return fail(409, "A photo with this name already exists");
			const { data } = (await upstream.json()) as { data: GalleryImage };
			await onChange();
			return ok({ image: toAdminImage(env, base, data) }, 201);
		}

		if (request.method === "PUT" && isOrder) {
			const upstream = await fetchService(env, `${base}/images/order`, {
				method: "PUT",
				headers: { authorization, "content-type": "application/json" },
				body: await request.text(),
			});
			if (!upstream.ok) return await galleryError(upstream, "The gallery could not save this order");
			await onChange();
			return ok({});
		}

		if (request.method === "PATCH" && id) {
			const body = (await request.json().catch(() => ({}))) as { description?: unknown; hidden?: unknown; stack?: unknown; rotation?: unknown; takenOn?: unknown; location?: unknown };
			const changes: { description?: string; hidden?: boolean; stack?: string | null; rotation?: number; takenOn?: unknown; location?: unknown } = {};
			if (body.description !== undefined) {
				const description = typeof body.description === "string" ? body.description.trim() : "";
				if (!description || description.length > MAX_DESCRIPTION_LENGTH) {
					return fail(400, `Write a description of 1 to ${MAX_DESCRIPTION_LENGTH} characters`);
				}
				changes.description = description;
			}
			if (typeof body.hidden === "boolean") changes.hidden = body.hidden;
			// The gallery checks these two, and its message is passed on.
			if (body.takenOn !== undefined) changes.takenOn = body.takenOn;
			if (body.location !== undefined) changes.location = body.location;
			if (body.rotation !== undefined) {
				if (![0, 90, 180, 270].includes(body.rotation as number)) return fail(400, "A photo can only turn in steps of 90 degrees");
				changes.rotation = body.rotation as number;
			}
			if (body.stack === null) changes.stack = null;
			else if (body.stack !== undefined) {
				const stack = typeof body.stack === "string" ? body.stack.trim() : "";
				if (!stack || stack.length > MAX_STACK_NAME_LENGTH) {
					return fail(400, `Give the stack a name of 1 to ${MAX_STACK_NAME_LENGTH} characters`);
				}
				changes.stack = stack;
			}
			const upstream = await fetchService(env, `${base}/images/${id}`, {
				method: "PATCH",
				headers: { authorization, "content-type": "application/json" },
				body: JSON.stringify(changes),
			});
			if (!upstream.ok) return await galleryError(upstream, "The gallery could not save this change");
			const { data } = (await upstream.json()) as { data: GalleryImage };
			await onChange();
			return ok({ image: toAdminImage(env, base, data) });
		}

		if (request.method === "DELETE" && id) {
			const upstream = await fetchService(env, `${base}/images/${id}`, { method: "DELETE", headers: { authorization } });
			// Already gone counts as deleted, so a retry after a dropped connection still succeeds.
			if (!upstream.ok && upstream.status !== 404) return await galleryError(upstream, "The delete failed");
			await onChange();
			return ok({ id });
		}

		return fail(405, "Method not allowed");
	} catch (error) {
		console.warn(`[admin] gallery unreachable: ${error instanceof Error ? error.message : String(error)}`);
		return fail(502, "The gallery could not be reached");
	}
}
