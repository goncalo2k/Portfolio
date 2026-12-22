import { useEffect, useState } from 'react';

export type Photo = {
    id: string;
    src: string;
    alt: string;
    takenAt?: string;
    stack?: string;
    stackPosition?: number;
};

type State = { status: 'loading' | 'ready' | 'error'; photos: Photo[] };

export default function usePhotos(): State {
    const [state, setState] = useState<State>({ status: 'loading', photos: [] });

    useEffect(() => {
        const controller = new AbortController();
        fetch('/api/photos', { signal: controller.signal })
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
