export type AdminImage = {
    id: string;
    src: string;
    name: string;
    description: string;
    createdAt?: string;
    hidden: boolean;
    stack?: string;
    stackPosition?: number;
    rotation: number;
    takenOn?: string;
    location?: string;
};

async function call<T>(path: string, init?: RequestInit): Promise<T> {
    // Access answers an expired session with a redirect to its sign-in page, which fetch cannot follow.
    const res = await fetch(`/api/admin/${path}`, { ...init, redirect: 'manual' });
    if (res.type === 'opaqueredirect') throw new Error('Your session expired. Reload the page to sign in again.');
    const body = await res.json().catch(() => ({})) as T & { error?: string };
    if (!res.ok) throw new Error(body.error ?? `Something went wrong (${res.status})`);
    return body;
}

export const listImages = () => call<{ images: AdminImage[] }>('images').then((body) => body.images);

export function uploadImage(file: Blob, name: string, description: string, hidden: boolean, stack: string) {
    const form = new FormData();
    form.set('file', file, name);
    form.set('name', name);
    if (description.trim()) form.set('description', description.trim());
    if (hidden) form.set('hidden', 'true');
    if (stack) form.set('stack', stack);
    return call<{ image: AdminImage }>('images', { method: 'POST', body: form }).then((body) => body.image);
}

/** What to change on a photo. Null empties a field. */
export type ImageChanges = {
    description?: string;
    hidden?: boolean;
    stack?: string | null;
    rotation?: number;
    takenOn?: string | null;
    location?: string | null;
};

export const updateImage = (id: string, changes: ImageChanges) =>
    call<{ image: AdminImage }>(`images/${id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(changes),
    }).then((body) => body.image);

/** Saves the order of a stack: the ids of its photos, first one first. */
export const orderStack = (stack: string, ids: string[]) =>
    call<object>('images/order', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ stack, ids }),
    });

export const deleteImage = (id: string) => call<{ id: string }>(`images/${id}`, { method: 'DELETE' });

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));
