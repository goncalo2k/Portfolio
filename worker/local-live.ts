import { fetchNowPlaying, type NowPlaying } from "./now-playing";
import type { ServiceEnv } from "./services";

const CHECK_MS = 3_000;
// Same allowance as the provider: smaller jumps are only request delays.
const SEEK_TOLERANCE_MS = 3_000;

function hasChanged(previous: NowPlaying | undefined, next: NowPlaying): boolean {
	if (!previous || previous.status !== next.status) return true;
	if (!("track" in previous) || !("track" in next)) return false;
	if (previous.track !== next.track || previous.url !== next.url || previous.lastPlayed !== next.lastPlayed) return true;
	const played = next.status === "playing" ? next.fetchedAt - previous.fetchedAt : 0;
	return Math.abs(next.progressMs - previous.progressMs - played) > SEEK_TOLERANCE_MS;
}

/**
 * Local dev only. The provider cannot send webhooks to a computer, so this stands in for them: it
 * checks the provider while a tab is connected, and pushes the same messages as the hub does.
 */
export function connectLocalLive(env: ServiceEnv): Response {
	const { 0: client, 1: server } = new WebSocketPair();
	let open = true;
	let last: NowPlaying | undefined;

	const check = async () => {
		const state = await fetchNowPlaying(env);
		if (!open) return;
		if (state.status !== "offline") {
			if (hasChanged(last, state)) server.send(JSON.stringify(state));
			last = state;
		}
		setTimeout(check, CHECK_MS);
	};

	server.accept();
	server.addEventListener("message", ({ data }) => {
		if (data === "ping") server.send("pong");
	});
	server.addEventListener("close", () => {
		open = false;
		server.close();
	});
	void check();
	return new Response(null, { status: 101, webSocket: client });
}
