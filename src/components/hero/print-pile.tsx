import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { story } from '../../data/story';
import type { Photo } from '../../hooks/usePhotos';
import usePhotos from '../../hooks/usePhotos';
import { momentPhotos } from '../story/moment-photos';

const SHOW_MS = 4500;
const MOVE_MS = 1100;
const MAX_PRINTS = 14;

// Where each print lies, from the top one down: sideways and downwards on a table of 560 by 500, and its tilt.
const SPOTS = [[0, 0, -2], [30, 8, 6], [-34, 14, -8], [22, -18, 12], [-18, -20, -14]];
const SHADE = [1, 0.86, 0.76, 0.68, 0.62];

type Size = { w: number; h: number };

/** How far apart the prints lie on a table of this size. */
const spread = (table: Size) => Math.min(table.w / 560, table.h / 500);

/** The tallest a print can be and still have its tilted corners on the table, wherever in the pile it lies. */
function fitHeight(ratio: number, table: Size): number {
    return Math.max(0, Math.min(...SPOTS.flatMap(([x, y, turn]) => {
        const angle = (Math.abs(turn) * Math.PI) / 180;
        const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
        return [
            (table.h - 2 * Math.abs(y) * spread(table)) / (cos + ratio * sin),
            (table.w - 2 * Math.abs(x) * spread(table)) / (ratio * cos + sin),
        ];
    })));
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The covers of the story's moments, newest moment first, then the next photo of every stack, and so on. */
function pickPrints(photos: Photo[]): Photo[] {
    const stacks = [...story].reverse().map((moment) => momentPhotos(moment, photos));
    const deepest = Math.max(0, ...stacks.map((stack) => stack.length));
    const prints: Photo[] = [];
    for (let i = 0; i < deepest && prints.length < MAX_PRINTS; i++) {
        prints.push(...stacks.flatMap((stack) => stack[i] ?? []));
    }
    return prints.slice(0, MAX_PRINTS);
}

/**
 * A loose pile of prints. Every few seconds, or on a click, the top one goes to the back.
 * It waits while someone points at it, touches it or reaches it with the keyboard.
 */
export default function PrintPile() {
    const { status, photos } = usePhotos();
    const prints = pickPrints(photos);
    const count = prints.length;

    const pile = useRef<HTMLDivElement>(null);
    const cards = useRef(new Map<string, HTMLElement>());
    const moving = useRef<Animation | null>(null);
    const [size, setSize] = useState<Size>({ w: 0, h: 0 });
    const [ratios, setRatios] = useState<Record<string, number>>({});
    const [shown, setShown] = useState({ top: 0, moved: false });
    const [held, setHeld] = useState(false);
    const [onScreen, setOnScreen] = useState(true);
    const { top } = shown;

    const next = useCallback(() => setShown((s) => ({ top: (s.top + 1) % Math.max(count, 1), moved: true })), [count]);

    useLayoutEffect(() => {
        const el = pile.current;
        if (!el) return;
        const resize = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
        const seen = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
        resize.observe(el);
        seen.observe(el);
        return () => { resize.disconnect(); seen.disconnect(); };
    }, []);

    // Starts over whenever the top print changes, so a click gives the new one its full time.
    useEffect(() => {
        if (held || !onScreen || count < 2 || reducedMotion()) return;
        const id = window.setInterval(() => { if (!document.hidden) next(); }, SHOW_MS);
        return () => window.clearInterval(id);
    }, [held, onScreen, count, next, top]);

    const rest = (place: number) => {
        const [x, y, turn] = SPOTS[Math.min(place, SPOTS.length - 1)];
        return `translate(${x * spread(size)}px, ${y * spread(size)}px) rotate(${turn}deg)`;
    };
    const old = prints[(top - 1 + count) % Math.max(count, 1)];
    const latest = useRef({ rest, old });
    useLayoutEffect(() => { latest.current = { rest, old }; });

    // The old top print slides clear of the pile, and only then goes under the others.
    useLayoutEffect(() => {
        if (!shown.moved || reducedMotion()) return;
        const { rest, old } = latest.current;
        const card = old && cards.current.get(old.id);
        moving.current?.cancel();
        if (!card || !pile.current) return;
        const clear = `translate(${pile.current.clientWidth * 0.95}px, 30px) rotate(10deg)`;
        moving.current = card.animate([
            { transform: rest(0), zIndex: 20, filter: 'brightness(1)', opacity: 1, easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)' },
            { transform: clear, zIndex: 20, filter: 'brightness(1)', opacity: 1, offset: 0.5 },
            { transform: clear, zIndex: 0, filter: 'brightness(0.62)', opacity: 1, offset: 0.5, easing: 'cubic-bezier(0.2, 0.4, 0.3, 1)' },
            { transform: rest(SPOTS.length - 1), zIndex: 0, filter: 'brightness(0.62)', opacity: 1 },
        ], MOVE_MS);
    }, [shown]);

    if (status === 'error' || (status === 'ready' && count === 0)) return null;

    return (
        <div ref={pile} className='print-pile'>
            {prints.map((photo, i) => {
                const place = (i - top + count) % count;
                // The ones that show, the next to join them, and the one on its way to the back.
                if (place > SPOTS.length && place !== count - 1) return null;
                const ratio = ratios[photo.id] ?? 1.5;
                const h = fitHeight(ratio, size);
                return (
                    <img key={photo.id} ref={(el) => { if (el) cards.current.set(photo.id, el); else cards.current.delete(photo.id); }}
                        src={photo.src} alt={place === 0 ? photo.alt : ''} decoding='async'
                        onLoad={(e) => {
                            const { naturalWidth, naturalHeight } = e.currentTarget;
                            if (naturalHeight) setRatios((r) => ({ ...r, [photo.id]: naturalWidth / naturalHeight }));
                        }}
                        style={{
                            width: h * ratio,
                            height: h,
                            transform: rest(place),
                            zIndex: 10 - place,
                            filter: `brightness(${SHADE[Math.min(place, SHADE.length - 1)]})`,
                            // Waits for the photo, so the pile never shows an empty card in the wrong shape.
                            opacity: place < SPOTS.length && ratios[photo.id] ? 1 : 0,
                        }} />
                );
            })}
            {count > 1 && (
                <button type='button' className='print-pile__next' aria-label='Next photo' onClick={next}
                    onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onPointerCancel={() => setHeld(false)}
                    onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setHeld(true); }} onBlur={() => setHeld(false)} />
            )}
        </div>
    );
}
