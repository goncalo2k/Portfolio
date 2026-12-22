import type { Photo } from '../../hooks/usePhotos';
import type { PhotoStack } from './photo-stacks';

/** Photos arrive newest first, so stacks come out ordered by their newest photo. */
export function groupStacks(photos: Photo[]): PhotoStack[] {
    const stacks = new Map<string, Photo[]>();
    for (const photo of photos) {
        if (!photo.stack) continue;
        const pile = stacks.get(photo.stack);
        if (pile) pile.push(photo);
        else stacks.set(photo.stack, [photo]);
    }
    return Array.from(stacks, ([name, pile]) => ({ name, photos: pile }));
}
