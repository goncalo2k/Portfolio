// The photo story in the Photos section, in the order it is told.
// photoId is an image-gallery id, as returned by /api/photos.
//
// Example entry:
// {
//     id: 'first-roll',
//     photoId: '3f6c1a2e-0000-0000-0000-000000000000',
//     title: 'First roll',
//     text: 'A sentence or two about this moment.',
//     when: 'Summer 2021',
// }

export type StoryMoment = {
    id: string;
    photoId: string;
    title: string;
    text: string;
    when?: string;
};

export const story: StoryMoment[] = [];
