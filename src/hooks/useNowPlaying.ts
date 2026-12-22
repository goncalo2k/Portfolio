import { useEffect, useState } from 'react';

type Update = { fetchedAt: number } & (
    | { status: 'offline' | 'idle' }
    | {
        status: 'playing' | 'paused';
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

const POLL_MS = 30_000;
const MAX_LIVE_FAILURES = 3;

// Changes are pushed over a WebSocket as they happen. The poll stays on underneath: it loads the
// first state, catches seeks (which send no push), and covers for the socket when it is down.
export default function useNowPlaying(): NowPlaying {
    const [state, setState] = useState<NowPlaying>({ status: 'loading' });

    useEffect(() => {
        let controller: AbortController | undefined;
        let socket: WebSocket | undefined;
        let failures = 0;

        // Poll responses are cached for a few seconds, so one can be older than the last push.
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
            opened.onopen = () => { failures = 0; };
            opened.onmessage = ({ data }) => {
                if (socket === opened && data !== 'pong') apply(JSON.parse(data));
            };
            opened.onclose = () => {
                if (socket !== opened) return;
                socket = undefined;
                failures += 1;
            };
        };

        // Each poll also keeps the socket alive, or reopens it after a drop.
        const tick = () => {
            if (document.hidden) return;
            load();
            if (socket?.readyState === WebSocket.OPEN) socket.send('ping');
            else connect();
        };

        const onVisibility = () => {
            if (document.hidden) return disconnect();
            failures = 0;
            tick();
        };

        tick();
        const id = window.setInterval(tick, POLL_MS);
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
