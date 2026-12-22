import { useEffect, useRef, useState } from 'react';
import type { AdminImage, ImageChanges } from './api';
import DateInput from './date-input';
import { matchName } from './match-name';
import SuggestInput from './suggest-input';

/** The value all photos have, or undefined when they differ. */
function shared(images: AdminImage[], key: 'takenOn' | 'location'): string | undefined {
    const values = new Set(images.map((image) => image[key] ?? ''));
    return values.size === 1 ? [...values][0] : undefined;
}

/** Sets the date and place of several photos. A field nobody touches leaves each photo's own value alone. */
export default function DetailsDialog({ images, title, locations, onSave, onClose }: {
    images: AdminImage[];
    title: string;
    locations: string[];
    onSave: (changes: ImageChanges) => void;
    onClose: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [takenOn, setTakenOn] = useState<string | null | undefined>(undefined);
    const [location, setLocation] = useState<string | undefined>(undefined);
    const sharedDate = shared(images, 'takenOn');
    const sharedPlace = shared(images, 'location');

    useEffect(() => { dialog.current?.showModal(); }, []);

    const changed = takenOn !== undefined || location !== undefined;
    const save = () => onSave({
        ...(takenOn !== undefined && { takenOn: takenOn || null }),
        ...(location !== undefined && { location: matchName(location, locations) || null }),
    });

    return (
        <dialog ref={dialog} className='admin__dialog' aria-labelledby='details-title' onClose={onClose}>
            <form onSubmit={(e) => { e.preventDefault(); if (changed && takenOn !== null) save(); }}>
                <h2 id='details-title'>{title}</h2>
                <p>A year is enough if you don’t know the month. Clear a field to remove it from these photos.</p>
                <div className='admin__fields'>
                    <DateInput initial={sharedDate ?? ''} placeholder={sharedDate === undefined ? 'Mixed' : 'Year'} onChange={setTakenOn} />
                    <SuggestInput label='Location' placeholder={sharedPlace === undefined ? 'Different places' : 'Place, such as Lisbon'}
                        value={location ?? sharedPlace ?? ''} options={locations} maxLength={80} onChange={setLocation} />
                </div>
                <div className='admin__dialog-actions'>
                    <button type='button' className='admin__link' onClick={() => dialog.current?.close()}>Cancel</button>
                    <button type='submit' className='pill-button' disabled={!changed || takenOn === null}>Save</button>
                </div>
            </form>
        </dialog>
    );
}
