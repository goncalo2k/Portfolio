import { fetchService, type ServiceEnv } from "./services";

export type NowPlaying = { fetchedAt: number } & (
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
	  }
);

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

export const providerUrl = (env: Env) => (env.SPOTIFY_PROVIDER_URL ?? "").replace(/\/$/, "");

// The provider passes Spotify's raw JSON through, except for "nothing playing", which is
// { isPlaying: false }. Normalise both into one small shape for the card.
function toNowPlaying(raw: SpotifyCurrentlyPlaying): NowPlaying {
	const item = raw.item;
	const playing = raw.is_playing ?? raw.isPlaying ?? false;
	const fetchedAt = Date.now();
	if (!item || !item.name) return { status: "idle", fetchedAt };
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
		fetchedAt,
	};
}

export async function fetchNowPlaying(env: ServiceEnv): Promise<NowPlaying> {
	const base = providerUrl(env);
	if (base) {
		try {
			const upstream = await fetchService(env, `${base}/spotify/currently-playing`, { headers: { accept: "application/json" } });
			if (upstream.ok) return toNowPlaying((await upstream.json()) as SpotifyCurrentlyPlaying);
			console.warn(`[spotify] provider status ${upstream.status}: ${(await upstream.text()).slice(0, 200)}`);
		} catch (error) {
			console.warn(`[spotify] provider unreachable: ${error instanceof Error ? error.message : String(error)}`);
		}
	}
	return { status: "offline", fetchedAt: Date.now() };
}
