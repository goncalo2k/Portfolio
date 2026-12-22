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
//     stack: 'Landscapes and trips',
// }

export type StoryMoment = {
    id: string;
    photoId: string;
    title: string;
    text: string;
    when?: string;
    /** A stack from the backoffice. Its photos sit behind this one and open with it. */
    stack?: string;
};

// Draft wording, to be replaced with Gonçalo's own.
export const story: StoryMoment[] = [
    {
        id: 'pilot',
        photoId: '7602c95b-f31a-4aa8-9bbf-d480719b1f90',
        title: 'Growing up',
        text: 'Me as a kid, in a pilot’s uniform and by the Christmas tree.',
        stack: 'Childhood',
    },
    {
        id: 'karting',
        photoId: '2520efde-7b04-4dec-9867-e23b2b402a94',
        title: 'Karting',
        text: 'Lined up in the karts, waiting for our turn on the track.',
    },
    {
        id: 'gaming',
        photoId: 'cb9404cc-68df-4569-9e28-db95033af6c2',
        title: 'Gaming',
        text: 'Two photos from a gaming event I was at.',
        stack: 'Gaming',
    },
    {
        id: 'dinner',
        photoId: 'ba375c38-02fb-4f98-a83a-0cdccd12c2c7',
        title: 'Friends',
        text: 'Dressed up for dinner with my friends, and a group photo in the garden.',
        stack: 'Dinner and friends',
    },
    {
        id: 'landscapes',
        photoId: '9f170f58-ea2f-42cc-8285-129cd6a55db0',
        title: 'Landscapes and trips',
        text: 'Places I’ve been, and views I stopped to photograph.',
        stack: 'Landscapes and trips',
    },
];
