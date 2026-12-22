import type { StoryMoment } from '../../data/story';
import type { Photo } from '../../hooks/usePhotos';
import { inStackOrder } from '../../utils/stack-order';

/** The moment's stack, in the order set in the backoffice. Until a stack has one, the moment's own photo goes first. */
export function momentPhotos(moment: StoryMoment, photos: Photo[]): Photo[] {
    const cover = photos.filter((p) => p.id === moment.photoId);
    if (!moment.stack) return cover;
    const stack = photos.filter((p) => p.stack === moment.stack);
    if (stack.some((p) => p.stackPosition !== undefined)) return inStackOrder(stack);
    return [...cover, ...stack.filter((p) => p.id !== moment.photoId)];
}
