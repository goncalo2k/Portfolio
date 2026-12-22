import { useEffect, useState } from 'react';

type Update = { fetchedAt: number } & (
    | { status: 'offline' | 'idle' }
    | {
        status: 'playing' | 'paused';
        /** Nothing is open on Spotify any more, and this is the last song it had. */
        lastPlayed?: boolean;
        track: string;
        artists: string[];
        album?: string;
        artUrl?: string;
        url?: string;
        progressMs: number;
        durationMs: number;
    }
);

export type NowPlaying = { status: 'loading' } | Update;

const TICK_MS = 30_000;
const MAX_LIVE_FAILURES = 3;

// Changes are pushed over a WebSocket as they happen. The page only
// fetches the state when it opens, and polls while the socket is down.
export default function useNowPlaying(): NowPlaying {
    const [state, setState] = useState<NowPlaying>({ status: 'loading' });

    useEffect(() => {
        let controller: AbortController | undefined;
        let socket: WebSocket | undefined;
        let failures = 0;
        let awaitingPong = false;

        // These responses are cached for a few seconds, so one can be older than the last push.
        const apply = (next: Update) =>
            setState((prev) => (prev.status !== 'loading' && next.fetchedAt < prev.fetchedAt ? prev : next));

        const load = () => {
            controller?.abort();
            controller = new AbortController();
            fetch('/api/spotify/now-playing', { signal: controller.signal })
                .then((res) => (res.ok ? res.json() : { status: 'offline', fetchedAt: Date.now() }))
                .then(apply)
                .catch((error) => {
                    if (!(error instanceof DOMException && error.name === 'AbortError')) {
                        setState({ status: 'offline', fetchedAt: 0 });
                    }
                });
        };

        const disconnect = () => {
            const closing = socket;
            socket = undefined;
            closing?.close();
        };

        const connect = () => {
            if (socket || failures >= MAX_LIVE_FAILURES) return;
            const opened = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/spotify/live`);
            socket = opened;
            opened.onopen = () => {
                failures = 0;
                awaitingPong = false;
            };
            opened.onmessage = ({ data }) => {
                if (socket !== opened) return;
                awaitingPong = false;
                if (data !== 'pong') apply(JSON.parse(data));
            };
            opened.onclose = () => {
                if (socket !== opened) return;
                socket = undefined;
                failures += 1;
            };
        };

        const tick = () => {
            if (document.hidden) return;
            if (socket?.readyState === WebSocket.OPEN && !awaitingPong) {
                awaitingPong = true;
                socket.send('ping');
                return;
            }
            // An unanswered ping means the connection died without closing.
            if (awaitingPong) disconnect();
            awaitingPong = false;
            load();
            connect();
        };

        const onVisibility = () => {
            if (document.hidden) return disconnect();
            failures = 0;
            tick();
        };

        tick();
        const id = window.setInterval(tick, TICK_MS);
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            controller?.abort();
            disconnect();
            window.clearInterval(id);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, []);

    return state;
}
