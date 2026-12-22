// The staging gallery and Spotify provider sit behind Cloudflare Access, so this worker needs a
// service token to call them. The live ones are public: without a token nothing here changes a request.
// Set with `wrangler secret put`, so they are missing from the generated Env.
export type ServiceEnv = Env & {
	ACCESS_CLIENT_ID?: string;
	ACCESS_CLIENT_SECRET?: string;
};

export const usesServiceToken = (env: ServiceEnv) => Boolean(env.ACCESS_CLIENT_ID && env.ACCESS_CLIENT_SECRET);

export function fetchService(env: ServiceEnv, url: string, init: RequestInit = {}): Promise<Response> {
	if (!usesServiceToken(env)) return fetch(url, init);
	const headers = new Headers(init.headers);
	headers.set("cf-access-client-id", env.ACCESS_CLIENT_ID!);
	headers.set("cf-access-client-secret", env.ACCESS_CLIENT_SECRET!);
	// Access answers a refused token with a redirect to its sign-in page. Following it would send
	// the token along and turn the refusal into a page that looks like a success.
	return fetch(url, { ...init, headers, redirect: "manual" });
}

export const PHOTO_PATH = "/api/photos/";

/** Where a browser loads a visible photo from. It has no token, so a closed gallery goes through this worker. */
export function photoUrl(env: ServiceEnv, galleryUrl: string, id: string, rotation = 0): string {
	const path = usesServiceToken(env) ? PHOTO_PATH : `${galleryUrl}/images/`;
	return path + encodeURIComponent(id) + rotationQuery(rotation);
}

/** The gallery turns the photo itself. This only gives each turn its own address, so no old copy is shown. */
export const rotationQuery = (rotation = 0) => (rotation ? `?rotation=${rotation}` : "");

/** Passes on one photo of a closed gallery. It sends no write key, so hidden photos stay hidden. */
export async function servePhoto(env: ServiceEnv, galleryUrl: string, id: string): Promise<Response> {
	const notFound = () => Response.json({ error: "not found" }, { status: 404 });
	if (!usesServiceToken(env) || !/^[0-9a-f-]{36}$/i.test(id)) return notFound();
	const upstream = await fetchService(env, `${galleryUrl}/images/${id}`);
	const type = upstream.headers.get("content-type") ?? "";
	if (!upstream.ok || !type.startsWith("image/")) {
		await upstream.body?.cancel();
		return notFound();
	}
	return new Response(upstream.body, {
		headers: {
			"content-type": type,
			"content-security-policy": "default-src 'none'; sandbox",
			"x-content-type-options": "nosniff",
			"cache-control": "private, max-age=3600",
		},
	});
}
