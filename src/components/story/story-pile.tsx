import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { FiChevronDown, FiChevronUp } from 'react-icons/fi';
import type { Photo } from '../../hooks/usePhotos';
import { useVerticalDrag } from './use-vertical-drag';

const SWAP_MS = 440;
const FADE_MS = 250;

// Where a photo rests, by how many places it is behind the front one. Anything past the third hides behind it.
function rest(place: number, count: number) {
    if (place === 0) return 'translateY(0px) scale(1)';
    if (count === 2) return 'translateY(calc(2.5% + 24px)) scale(0.95)';
    return place === 1 ? 'translateY(calc(1.75% + 12px)) scale(0.965)' : 'translateY(calc(3.5% + 24px)) scale(0.93)';
}

/**
 * A moment's stack, as a pile of photos. Going to the next one, the front photo drops down and tucks in at the back
 * while the one underneath comes up in front of it. Going back plays the same thing in reverse.
 */
export default function StoryPile({ photos, onOpen, onFront }: {
    photos: Photo[];
    /** Opens the lightbox on the photo at this index of the stack. */
    onOpen: (index: number) => void;
    /** Called with the index of the photo that is now in front. */
    onFront: (index: number) => void;
}) {
    const cover = useRef<HTMLButtonElement>(null);
    const cards = useRef(new Map<number, HTMLElement>());
    const running = useRef<Animation[]>([]);
    const [shown, setShown] = useState({ index: 0, step: 0, from: 0 });
    const count = photos.length;
    const { index } = shown;

    // `from` is how far the front photo had been dragged, in pixels.
    const flip = useCallback((step: number, from = 0) => {
        setShown((s) => ({ index: (s.index + step + count) % count, step, from }));
    }, [count]);
    const onDrag = useCallback((y: number) => {
        cards.current.get(index)?.style.setProperty('translate', y ? `0 ${y}px` : 'none');
    }, [index]);
    useVerticalDrag(cover, onDrag, flip);
    useEffect(() => { onFront(index); }, [index, onFront]);

    useLayoutEffect(() => {
        const { index, step, from } = shown;
        if (!step) return;
        running.current.forEach((a) => a.cancel());
        // The same two photos trade places both ways: one travels below the pile, the other above it.
        const lower = cards.current.get(step > 0 ? (index - 1 + count) % count : index);
        const upper = cards.current.get(step > 0 ? index : (index + 1) % count);
        if (!lower || !upper) return;
        const front = step > 0 ? upper : lower;
        const old = step > 0 ? lower : upper;

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            const still = { transform: rest(0, count), zIndex: 3, opacity: 1 };
            running.current = [
                old.animate([still, still], FADE_MS),
                front.animate([{ zIndex: 4, opacity: 0 }, { zIndex: 4, opacity: 1 }], FADE_MS),
            ];
            return;
        }

        const dragged = `translateY(${from}px) scale(1)`;
        const back = rest(count - 1, count);
        // At the turn the lower photo is clear of the others, which is when it changes order with them. Two photos both
        // make way for each other. In a bigger pile the rest would show through, so there it goes right below the edge.
        const below = count === 2 ? 'translateY(38%) scale(0.72)' : 'translateY(115%) scale(0.93)';
        const above = count === 2 ? 'translateY(-38%) scale(0.72)' : null;
        // In a bigger pile, most of the time goes to the part of the move that can be seen.
        const turn = count === 2 ? 0.5 : step > 0 ? 0.7 : 0.3;
        const move = (start: string, middle: string | null, end: string, z: [number, number]): Keyframe[] => [
            { transform: start, zIndex: z[0], opacity: 1, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' },
            ...(middle ? [
                { transform: middle, zIndex: z[0], opacity: 1, offset: turn },
                { transform: middle, zIndex: z[1], opacity: 1, offset: turn, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
            ] : []),
            { transform: end, zIndex: z[1], opacity: 1 },
        ];
        running.current = step > 0
            ? [
                lower.animate(move(dragged, below, back, [4, 0]), SWAP_MS),
                upper.animate(move(rest(1, count), above, rest(0, count), [3, 3]), SWAP_MS),
            ]
            : [
                lower.animate(move(back, below, rest(0, count), [0, 4]), SWAP_MS),
                upper.animate(move(dragged, above, rest(1, count), [3, 3]), SWAP_MS),
            ];
    }, [shown, count]);

    const onKey = (e: KeyboardEvent) => {
        const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        // At either end the key goes back to scrolling the page.
        if (!step || index + step < 0 || index + step >= count) return;
        e.preventDefault();
        flip(step);
    };

    return (
        <div className='story__pile'>
            {photos.map((photo, i) => {
                const place = (i - index + count) % count;
                // Only the pile itself, the next photo to join it and the one that went to the back.
                if (place > 3 && place !== count - 1) return null;
                return (
                    <img key={photo.id} ref={(el) => { if (el) cards.current.set(i, el); else cards.current.delete(i); }}
                        className='story__card' src={photo.src} alt='' loading='lazy' decoding='async'
                        style={{ transform: rest(place, count), zIndex: Math.max(3 - place, 0), opacity: place < 3 ? 1 : 0 }} />
                );
            })}
            <button ref={cover} type='button' className='story__cover' onKeyDown={onKey}
                aria-label={`Open photo, ${index + 1} of ${count}: ${photos[index].alt}`}
                onClick={(e) => {
                    // After a mouse click, leave no focus ring behind when the enlarged photo closes.
                    if (e.detail > 0) e.currentTarget.blur();
                    onOpen(index);
                }} />
            <div className='story__flipper'>
                <button type='button' aria-label='Previous photo' onClick={() => flip(-1)}><FiChevronUp /></button>
                <span aria-live='polite'>{index + 1} / {count}</span>
                <button type='button' aria-label='Next photo' onClick={() => flip(1)}><FiChevronDown /></button>
            </div>
        </div>
    );
}
