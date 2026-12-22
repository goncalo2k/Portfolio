import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { FiChevronDown, FiChevronUp } from 'react-icons/fi';
import type { Photo } from '../../hooks/usePhotos';
import { useVerticalDrag } from './use-vertical-drag';

const SWAP_MS = 440;
const FADE_MS = 250;

type Size = { w: number; h: number };

// The largest size with a photo's own proportions that fits the stage.
function fit(ratio: number, stage: Size): Size {
    const w = Math.min(stage.w, stage.h * ratio);
    return { w, h: w / ratio };
}

const FRONT = 'translateY(0px) scale(1) rotate(0deg)';

// Where a photo rests, by how many places it is behind the front one. Anything past the third hides behind it.
// Each keeps its own shape and nearly its full size, a little askew, like prints put down on a table: a wide photo
// shows on both sides of an upright one, and any photo shows at least its lower edge.
function rest(place: number, count: number, card: Size, front: Size) {
    if (place === 0) return FRONT;
    const [drop, scale, turn] = count === 2 ? [14, 0.95, 1] : place === 1 ? [8, 0.965, 1] : [14, 0.94, -1];
    return `translateY(${Math.max(0, drop + (front.h - scale * card.h) / 2)}px) scale(${scale}) rotate(${turn}deg)`;
}

/**
 * A moment's photos, each shown whole in its own shape, as a pile when there are several. Going to the next one, the
 * front photo drops down and tucks in at the back while the one underneath comes up in front of it. Going back plays
 * the same thing in reverse.
 */
export default function StoryPile({ photos, onOpen, onFront }: {
    photos: Photo[];
    /** Opens the lightbox on the photo at this index. */
    onOpen: (index: number) => void;
    /** Called with the index of the photo that is now in front. */
    onFront: (index: number) => void;
}) {
    const cover = useRef<HTMLButtonElement>(null);
    const cards = useRef(new Map<number, HTMLElement>());
    const running = useRef<Animation[]>([]);
    const [shown, setShown] = useState({ index: 0, step: 0, from: 0 });
    const stageRef = useRef<HTMLDivElement>(null);
    const [stage, setStage] = useState<Size>({ w: 0, h: 0 });
    // Width divided by height of each photo that has loaded. Until then a photo is taken to be a 3:2 landscape.
    const [ratios, setRatios] = useState<Record<string, number>>({});
    const count = photos.length;
    const { index } = shown;
    const sizeOf = (i: number) => fit(ratios[photos[i].id] ?? 1.5, stage);
    const front = sizeOf(index);
    const ahead = shown.step ? 8 : 3;

    useLayoutEffect(() => {
        const el = stageRef.current;
        if (!el) return;
        const measure = () => setStage({ w: el.clientWidth, h: el.clientHeight });
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    // `from` is how far the front photo had been dragged, in pixels.
    const flip = useCallback((step: number, from = 0) => {
        if (count > 1) setShown((s) => ({ index: (s.index + step + count) % count, step, from }));
    }, [count]);
    const onDrag = useCallback((y: number) => {
        if (count > 1) cards.current.get(index)?.style.setProperty('translate', y ? `0 ${y}px` : 'none');
    }, [index, count]);
    useVerticalDrag(cover, onDrag, flip);
    useEffect(() => { onFront(index); }, [index, onFront]);

    // The animation starts once per flip, with the sizes the photos have at that moment.
    const sizes = useRef(sizeOf);
    useLayoutEffect(() => { sizes.current = sizeOf; });

    useLayoutEffect(() => {
        const { index, step, from } = shown;
        if (!step) return;
        running.current.forEach((a) => a.cancel());
        // The same two photos trade places both ways: one travels below the pile, the other above it.
        const lowerIndex = step > 0 ? (index - 1 + count) % count : index;
        const upperIndex = step > 0 ? index : (index + 1) % count;
        const lower = cards.current.get(lowerIndex);
        const upper = cards.current.get(upperIndex);
        const lowerSize = sizes.current(lowerIndex);
        const upperSize = sizes.current(upperIndex);
        const height = stageRef.current?.clientHeight ?? 0;
        if (!lower || !upper) return;
        const front = step > 0 ? upper : lower;
        const old = step > 0 ? lower : upper;

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            const still = { transform: FRONT, zIndex: 3, opacity: 1 };
            running.current = [
                old.animate([still, still], FADE_MS),
                front.animate([{ zIndex: 4, opacity: 0 }, { zIndex: 4, opacity: 1 }], FADE_MS),
            ];
            return;
        }

        const dragged = `translateY(${from}px) scale(1) rotate(0deg)`;
        const back = rest(count - 1, count, lowerSize, upperSize);
        const next = rest(1, count, upperSize, lowerSize);
        // At the turn the lower photo is clear of the others, which is when it changes order with them. Two photos both
        // make way for each other. In a bigger pile the rest would show through, so there it goes right below the edge.
        const below = `translateY(${height * (count === 2 ? 0.38 : 1.15)}px) scale(${count === 2 ? 0.72 : 0.94}) rotate(0deg)`;
        const above = count === 2 ? `translateY(${height * -0.38}px) scale(0.72) rotate(0deg)` : null;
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
                upper.animate(move(next, above, FRONT, [3, 3]), SWAP_MS),
            ]
            : [
                lower.animate(move(back, below, FRONT, [0, 4]), SWAP_MS),
                upper.animate(move(dragged, above, next, [3, 3]), SWAP_MS),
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
            <div ref={stageRef} className='story__stage'>
                {photos.map((photo, i) => {
                    const place = (i - index + count) % count;
                    // Only the pile itself and the photos about to join it from either side. Once someone starts
                    // flipping, more of them load ahead, so each one's shape is known before it comes up.
                    if (place > ahead && place < count - (ahead > 3 ? 3 : 1)) return null;
                    const size = sizeOf(i);
                    return (
                        <img key={photo.id} ref={(el) => { if (el) cards.current.set(i, el); else cards.current.delete(i); }}
                            className='story__card' data-front={place === 0} src={photo.src} alt='' loading='lazy' decoding='async'
                            onLoad={(e) => {
                                const { naturalWidth, naturalHeight } = e.currentTarget;
                                if (naturalHeight) setRatios((r) => ({ ...r, [photo.id]: naturalWidth / naturalHeight }));
                            }}
                            style={{
                                width: size.w,
                                height: size.h,
                                transform: rest(place, count, size, front),
                                zIndex: Math.max(3 - place, 0),
                                opacity: place < 3 ? 1 : 0,
                            }} />
                    );
                })}
                <button ref={cover} type='button' className='story__cover' onKeyDown={onKey}
                    style={{ width: front.w, height: front.h }}
                    aria-label={`Open photo${count > 1 ? `, ${index + 1} of ${count}` : ''}: ${photos[index].alt}`}
                    onClick={(e) => {
                        // After a mouse click, leave no focus ring behind when the enlarged photo closes.
                        if (e.detail > 0) e.currentTarget.blur();
                        onOpen(index);
                    }} />
            </div>
            {/* Stays in the same corner whatever the photo's shape, so it can be pressed again and again. */}
            {count > 1 && (
                <div className='story__flipper'>
                    <button type='button' aria-label='Previous photo' onClick={() => flip(-1)}><FiChevronUp /></button>
                    <span aria-live='polite'>{index + 1} / {count}</span>
                    <button type='button' aria-label='Next photo' onClick={() => flip(1)}><FiChevronDown /></button>
                </div>
            )}
        </div>
    );
}
