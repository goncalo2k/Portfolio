import { useEffect, useState } from 'react';

export type NowPlaying =
    | { status: 'loading' | 'offline' | 'idle' }
    | {
        status: 'playing' | 'paused';
        track: string;
        artists: string[];
        album?: string;
        artUrl?: string;
        url?: string;
        progressMs: number;
        durationMs: number;
        fetchedAt: number;
    };

const POLL_MS = 30_000;

export default function useNowPlaying(): NowPlaying {
    const [state, setState] = useState<NowPlaying>({ status: 'loading' });

    useEffect(() => {
        let controller: AbortController | undefined;
        const load = () => {
            if (document.hidden) return;
            controller?.abort();
            controller = new AbortController();
            fetch('/api/spotify/now-playing', { signal: controller.signal })
                .then((res) => (res.ok ? res.json() : { status: 'offline' }))
                .then((body: NowPlaying) => setState(body))
                .catch((error) => {
                    if (!(error instanceof DOMException && error.name === 'AbortError')) setState({ status: 'offline' });
                });
        };
        load();
        const id = window.setInterval(load, POLL_MS);
        document.addEventListener('visibilitychange', load);
        return () => {
            controller?.abort();
            window.clearInterval(id);
            document.removeEventListener('visibilitychange', load);
        };
    }, []);

    return state;
}
