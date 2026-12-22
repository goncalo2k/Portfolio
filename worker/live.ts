import { DurableObject } from "cloudflare:workers";
import { fetchNowPlaying, providerUrl } from "./now-playing";

export const LIVE_PATH = "/api/spotify/live";
export const WEBHOOK_PATH = "/api/spotify/webhook";

// The provider's lease lasts 150 seconds, so one missed renewal does not let it lapse.
const RENEW_MS = 60_000;
const SIGNATURE_HEADER = "x-webhook-signature";
const SIGNATURE_PREFIX = "sha256=";

// Set with `wrangler secret put`, so it is missing from the generated Env.
export type LiveEnv = Env & { SPOTIFY_WEBHOOK_SECRET?: string };

const encoder = new TextEncoder();
const importKey = (secret: string, usage: "sign" | "verify") =>
	crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [usage]);

async function sign(secret: string, body: string): Promise<string> {
	const signature = await crypto.subtle.sign("HMAC", await importKey(secret, "sign"), encoder.encode(body));
	return SIGNATURE_PREFIX + [...new Uint8Array(signature)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function isSigned(secret: string, body: string, header: string | null): Promise<boolean> {
	const hex = header?.startsWith(SIGNATURE_PREFIX) ? header.slice(SIGNATURE_PREFIX.length) : "";
	if (!/^[0-9a-f]{64}$/.test(hex)) return false;
	const signature = Uint8Array.from(hex.match(/../g)!, (byte) => parseInt(byte, 16));
	return crypto.subtle.verify("HMAC", await importKey(secret, "verify"), signature, encoder.encode(body));
}

/** Holds the sockets of every open tab, and passes the provider's webhooks on to them. */
export class NowPlayingHub extends DurableObject<LiveEnv> {
	constructor(ctx: DurableObjectState, env: LiveEnv) {
		super(ctx, env);
		// Answered without waking the object, so idle tabs cost nothing.
		ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
	}

	async fetch(): Promise<Response> {
		const { 0: client, 1: server } = new WebSocketPair();
		this.ctx.acceptWebSocket(server);
		if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now());
		return new Response(null, { status: 101, webSocket: client });
	}

	// The webhook only says that something changed: it has no cover art or link, so read the full state.
	async refresh(): Promise<void> {
		if (!this.ctx.getWebSockets().length) return;
		const state = await fetchNowPlaying(this.env);
		if (state.status === "offline") return;
		const message = JSON.stringify(state);
		for (const socket of this.ctx.getWebSockets()) {
			try {
				socket.send(message);
			} catch {
				// Already closing.
			}
		}
	}

	// Keeps the provider checking Spotify every few seconds for as long as a tab is open.
	async alarm(): Promise<void> {
		if (!this.ctx.getWebSockets().length) return;
		await this.requestWatch();
		await this.ctx.storage.setAlarm(Date.now() + RENEW_MS);
	}

	webSocketClose(socket: WebSocket, code: number): void {
		// 1005 and 1006 report a missing close frame and cannot be sent back.
		if (code !== 1006) socket.close(code === 1005 ? 1000 : code);
	}

	private async requestWatch(): Promise<void> {
		const secret = this.env.SPOTIFY_WEBHOOK_SECRET;
		if (!secret) return;
		const body = JSON.stringify({ requestedAt: Date.now() });
		try {
			const response = await fetch(`${providerUrl(this.env)}/spotify/watch`, {
				method: "POST",
				headers: { "content-type": "application/json", [SIGNATURE_HEADER]: await sign(secret, body) },
				body,
			});
			if (!response.ok) console.warn(`[spotify] watch refused: ${response.status}`);
			await response.body?.cancel();
		} catch (error) {
			console.warn(`[spotify] watch failed: ${error instanceof Error ? error.message : String(error)}`);
		}
	}
}

const hub = (env: LiveEnv) => env.NOW_PLAYING_HUB.getByName("main");

export function connectLive(request: Request, env: LiveEnv): Response | Promise<Response> {
	// Without the secret no webhook can arrive, so let the page rely on polling.
	if (!env.SPOTIFY_WEBHOOK_SECRET) return Response.json({ error: "live updates are not set up" }, { status: 503 });
	if (request.headers.get("upgrade")?.toLowerCase() !== "websocket") {
		return Response.json({ error: "expected a websocket" }, { status: 426 });
	}
	return hub(env).fetch(request);
}

export async function receiveWebhook(request: Request, env: LiveEnv, ctx: ExecutionContext): Promise<Response> {
	const secret = env.SPOTIFY_WEBHOOK_SECRET;
	if (!secret) return Response.json({ error: "webhooks are not set up" }, { status: 503 });
	if (!(await isSigned(secret, await request.text(), request.headers.get(SIGNATURE_HEADER)))) {
		return Response.json({ error: "bad signature" }, { status: 401 });
	}
	ctx.waitUntil(hub(env).refresh());
	return new Response(null, { status: 202 });
}
