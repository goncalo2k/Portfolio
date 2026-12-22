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
    /**
     * A stack from the backoffice, shown in the order set there. Its first photo is the cover:
     * `photoId` only leads a stack that has not been put in order yet.
     */
    stack?: string;
    /** Text for single photos in the stack, by photo id, shown instead of `text` while that photo is in front. */
    captions?: Record<string, string>;
};

// Written from Gonçalo's own account of the story.
export const story: StoryMoment[] = [
    {
        id: 'pilot',
        photoId: '7602c95b-f31a-4aa8-9bbf-d480719b1f90',
        title: 'Growing up',
        text: 'I was always a curious kid, and an ambitious one.',
        stack: 'Childhood',
    },
    {
        id: 'karting',
        photoId: '2520efde-7b04-4dec-9867-e23b2b402a94',
        title: 'Racing',
        text: 'I was always into competitive sports, and motorsport was one of them.',
    },
    {
        id: 'gaming',
        photoId: 'cb9404cc-68df-4569-9e28-db95033af6c2',
        title: 'Gaming',
        text: 'Esports got me into computers, and computers led me to computer science.',
        stack: 'Gaming',
    },
    {
        id: 'dinner',
        photoId: 'ba375c38-02fb-4f98-a83a-0cdccd12c2c7',
        title: 'College',
        text: 'College, and the board of one of the student clubs I worked in.',
        stack: 'Dinner and friends',
        captions: {
            'ba375c38-02fb-4f98-a83a-0cdccd12c2c7': 'A night out, all dressed up.',
            '44d6445e-ed31-473e-9ec8-5b3ea2d76c54': 'The board of one of the student clubs I worked in during college.',
        },
    },
    {
        id: 'landscapes',
        photoId: '9f170f58-ea2f-42cc-8285-129cd6a55db0',
        title: 'Travel and photography',
        text: 'Then came travel, and a love for photography. These are places I’ve been and the photos I took there.',
        stack: 'Landscapes and trips',
    },
];
