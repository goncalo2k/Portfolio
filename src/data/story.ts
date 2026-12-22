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
        id: 'uniform',
        photoId: '7602c95b-f31a-4aa8-9bbf-d480719b1f90',
        title: 'A pilot’s uniform',
        text: 'A uniform, worn very seriously, and a long list of places to go.',
    },
    {
        id: 'karts',
        photoId: '2520efde-7b04-4dec-9867-e23b2b402a94',
        title: 'Waiting for the kart',
        text: 'Waiting for a turn behind the wheel.',
    },
    {
        id: 'stage',
        photoId: 'cb9404cc-68df-4569-9e28-db95033af6c2',
        title: 'Games on a big screen',
        text: 'Where playing turned into wanting to know how it all works.',
    },
    {
        id: 'lawn',
        photoId: '44d6445e-ed31-473e-9ec8-5b3ea2d76c54',
        title: 'The group',
        text: 'The people I learned the most with.',
    },
    {
        id: 'contrail',
        photoId: '5933e692-40bd-4d49-b2b7-f5d58a263b1d',
        title: 'Still looking up',
        text: 'Some things don’t change.',
    },
    {
        id: 'bridge',
        photoId: '9f170f58-ea2f-42cc-8285-129cd6a55db0',
        title: 'Going to see things',
        text: 'Trips taken to see places for myself.',
        stack: 'Landscapes and trips',
    },
    {
        id: 'dinner',
        photoId: 'ba375c38-02fb-4f98-a83a-0cdccd12c2c7',
        title: 'Long dinners',
        text: 'Friends around a table, staying long after the plates are empty.',
    },
    {
        id: 'sunset',
        photoId: 'ecda58ff-20f6-4e86-978e-c54f01465c62',
        title: 'End of the day',
        text: 'A quiet moment to close on.',
    },
];
