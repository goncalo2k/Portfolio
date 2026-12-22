type Stacked = { stackPosition?: number };

/**
 * Puts a stack's photos in the order they were given in the backoffice. Photos added since then come after those,
 * and a stack nobody has ordered keeps the order it came in, which is newest first.
 */
export function inStackOrder<T extends Stacked>(photos: T[]): T[] {
    const place = (photo: T) => photo.stackPosition ?? Infinity;
    return [...photos].sort((a, b) => (place(a) === place(b) ? 0 : place(a) - place(b)));
}
