import { useEffect, useRef, useState } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import type { Photo } from '../../hooks/usePhotos';

/** A moment's stack: one photo at a time on top of a pile, flipped with the arrows or a swipe. */
export default function StoryPile({ photos, onOpen }: {
    photos: Photo[];
    /** Opens the lightbox on the photo at this index of the stack. */
    onOpen: (index: number) => void;
}) {
    const flip = useRef<HTMLDivElement>(null);
    const [index, setIndex] = useState(0);
    // Set once the cover has loaded, which only happens when the story is near the screen.
    const [near, setNear] = useState(false);
    const count = photos.length;

    // Swiping scrolls the photos sideways, so the position follows the scroll.
    useEffect(() => {
        const el = flip.current;
        if (!el) return;
        const update = () => setIndex(Math.min(count - 1, Math.round(el.scrollLeft / el.clientWidth)));
        el.addEventListener('scroll', update, { passive: true });
        return () => el.removeEventListener('scroll', update);
    }, [count]);

    const show = (to: number) => {
        const el = flip.current;
        if (!el) return;
        const next = (to + count) % count;
        // Going round from one end to the other would race through every photo, so it jumps instead.
        const far = Math.abs(next - index) > 1;
        el.scrollTo({ left: next * el.clientWidth, behavior: far ? 'instant' : 'auto' });
    };

    // The photos that come next stick out underneath.
    const under = [2, 1].filter((step) => step < count).map((step) => photos[(index + step) % count]);

    return (
        <div className='story__pile'>
            {under.map((photo, i) => (
                <img key={under.length - i} className={`story__under story__under--${under.length - i}`} src={photo.src} alt=''
                    loading='lazy' decoding='async' />
            ))}
            <div ref={flip} className='story__flip' data-flip>
                {photos.map((photo, i) => (
                    <button key={photo.id} type='button' className='story__print' aria-label={`Open photo: ${photo.alt}`}
                        tabIndex={i === index ? 0 : -1} aria-hidden={i !== index}
                        onClick={(e) => {
                            // After a mouse click, leave no focus ring behind when the enlarged photo closes.
                            if (e.detail > 0) e.currentTarget.blur();
                            onOpen(i);
                        }}>
                        <img src={photo.src} alt={photo.alt} decoding='async' onLoad={() => setNear(true)}
                            loading={near && Math.abs(i - index) <= 1 ? 'eager' : 'lazy'} />
                    </button>
                ))}
            </div>
            <div className='story__flipper'>
                <button type='button' aria-label='Previous photo' onClick={() => show(index - 1)}><FiChevronLeft /></button>
                <span aria-live='polite'>{index + 1} / {count}</span>
                <button type='button' aria-label='Next photo' onClick={() => show(index + 1)}><FiChevronRight /></button>
            </div>
        </div>
    );
}
