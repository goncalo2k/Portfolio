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

// The opening screen and the Photos section show the same list, so they share one request.
let request: Promise<Photo[]> | undefined;

function loadPhotos(): Promise<Photo[]> {
    // Always asks the server, so a change made in the backoffice shows on the next page load.
    request ??= fetch('/api/photos', { cache: 'no-cache' })
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
        .then((body: { photos?: Photo[] }) => body.photos ?? []);
    return request;
}

export default function usePhotos(): State {
    const [state, setState] = useState<State>({ status: 'loading', photos: [] });

    useEffect(() => {
        let current = true;
        loadPhotos()
            .then((photos) => { if (current) setState({ status: 'ready', photos }); })
            .catch((error) => {
                request = undefined;
                console.warn('[photos] could not load gallery', error);
                if (current) setState({ status: 'error', photos: [] });
            });
        return () => { current = false; };
    }, []);

    return state;
}
