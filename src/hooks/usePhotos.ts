import { useEffect, useState } from 'react';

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

type State = { status: 'loading' | 'ready' | 'error'; photos: Photo[] };

export default function usePhotos(): State {
    const [state, setState] = useState<State>({ status: 'loading', photos: [] });

    useEffect(() => {
        const controller = new AbortController();
        // Always asks the server, so a change made in the backoffice shows on the next page load.
        fetch('/api/photos', { signal: controller.signal, cache: 'no-cache' })
            .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
            .then((body: { photos?: Photo[] }) => setState({ status: 'ready', photos: body.photos ?? [] }))
            .catch((error) => {
                if (!controller.signal.aborted) {
                    console.warn('[photos] could not load gallery', error);
                    setState({ status: 'error', photos: [] });
                }
            });
        return () => controller.abort();
    }, []);

    return state;
}
