import type { Photo } from '../../hooks/usePhotos';
import { story } from '../../data/story';
import type { StoryMoment } from '../../data/story';

// In development, an empty story shows placeholders built from the first photos,
// so the layout can be worked on before the real moments are written.
function placeholders(photos: Photo[]): StoryMoment[] {
    return photos.slice(0, 3).map((photo, i) => ({
        id: `placeholder-${i + 1}`,
        photoId: photo.id,
        title: `Moment ${i + 1}`,
        text: "Placeholder: Gonçalo's words go here.",
    }));
}

export function useStory(photos: Photo[]): StoryMoment[] {
    if (story.length > 0) return story;
    return import.meta.env.DEV ? placeholders(photos) : [];
}
