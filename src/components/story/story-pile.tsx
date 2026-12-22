import { useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import { FiChevronDown, FiChevronUp } from 'react-icons/fi';
import type { Photo } from '../../hooks/usePhotos';
import { useVerticalDrag } from './use-vertical-drag';

/** A moment's stack: one photo at a time on top of a pile. Photos slide up and down, moments go sideways. */
export default function StoryPile({ photos, onOpen }: {
    photos: Photo[];
    /** Opens the lightbox on the photo at this index of the stack. */
    onOpen: (index: number) => void;
}) {
    const cover = useRef<HTMLButtonElement>(null);
    const [{ index, jump }, setShown] = useState({ index: 0, jump: false });
    // Set once the cover has loaded, which only happens when the story is near the screen.
    const [near, setNear] = useState(false);
    const count = photos.length;

    // Going round from one end to the other would race through every photo, so it jumps instead.
    const flip = (step: number) => setShown((shown) => {
        const next = (shown.index + step + count) % count;
        return { index: next, jump: Math.abs(next - shown.index) > 1 };
    });
    const canStep = (step: number) => index + step >= 0 && index + step < count;
    useVerticalDrag(cover, canStep, flip);

    const onKey = (e: KeyboardEvent) => {
        const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        // At either end the key goes back to scrolling the page.
        if (!step || !canStep(step)) return;
        e.preventDefault();
        flip(step);
    };

    // The photos that come next stick out underneath.
    const under = [2, 1].filter((step) => step < count).map((step) => photos[(index + step) % count]);

    return (
        <div className='story__pile'>
            {under.map((photo, i) => (
                <img key={under.length - i} className={`story__under story__under--${under.length - i}`} src={photo.src} alt=''
                    loading='lazy' decoding='async' />
            ))}
            <button ref={cover} type='button' className='story__cover' aria-label={`Open photo, ${index + 1} of ${count}: ${photos[index].alt}`} onKeyDown={onKey}
                onClick={(e) => {
                    // After a mouse click, leave no focus ring behind when the enlarged photo closes.
                    if (e.detail > 0) e.currentTarget.blur();
                    onOpen(index);
                }}>
                <span className={`story__strip${jump ? ' story__strip--jump' : ''}`} style={{ '--index': index } as CSSProperties}>
                    {photos.map((photo, i) => (
                        <img key={photo.id} src={photo.src} alt='' decoding='async' onLoad={() => setNear(true)}
                            loading={near && Math.abs(i - index) <= 1 ? 'eager' : 'lazy'} />
                    ))}
                </span>
            </button>
            <div className='story__flipper'>
                <button type='button' aria-label='Previous photo' onClick={() => flip(-1)}><FiChevronUp /></button>
                <span aria-live='polite'>{index + 1} / {count}</span>
                <button type='button' aria-label='Next photo' onClick={() => flip(1)}><FiChevronDown /></button>
            </div>
        </div>
    );
}
