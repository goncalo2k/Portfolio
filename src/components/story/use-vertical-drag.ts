import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

const START_AFTER = 6;
const FLIP_AFTER = 50;

/**
 * Lets a mouse drag the front photo of a stack: down for the next one, up for the previous one.
 * Sideways drags are left to the story's track, and touch is left alone, so a finger on the photo always scrolls the page.
 * `onDrag` gets the distance while the mouse moves and 0 at the end, `onStep` the direction and how far it was dragged.
 */
export function useVerticalDrag(
    ref: RefObject<HTMLElement | null>,
    onDrag: (y: number) => void,
    onStep: (step: number, from: number) => void,
) {
    const latest = useRef({ onDrag, onStep });
    useEffect(() => { latest.current = { onDrag, onStep }; });

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        let start = { x: 0, y: 0 };
        let pointer: number | null = null;
        let dragged = false;

        const reset = () => {
            el.classList.remove('is-dragging');
            latest.current.onDrag(0);
        };
        const stop = () => {
            pointer = null;
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onEnd);
            window.removeEventListener('pointercancel', onEnd);
        };
        const onMove = (e: PointerEvent) => {
            if (e.pointerId !== pointer) return;
            const x = e.clientX - start.x;
            const y = e.clientY - start.y;
            if (!dragged) {
                if (Math.max(Math.abs(x), Math.abs(y)) < START_AFTER) return;
                if (Math.abs(x) > Math.abs(y)) { stop(); return; }
                dragged = true;
                el.classList.add('is-dragging');
            }
            latest.current.onDrag(y);
        };
        const onEnd = (e: PointerEvent) => {
            if (e.pointerId !== pointer) return;
            stop();
            if (!dragged) return;
            reset();
            const y = e.clientY - start.y;
            if (e.type === 'pointerup' && Math.abs(y) > FLIP_AFTER) latest.current.onStep(y > 0 ? 1 : -1, y);
        };
        const onDown = (e: PointerEvent) => {
            dragged = false;
            if (e.pointerType !== 'mouse' || e.button !== 0) return;
            pointer = e.pointerId;
            start = { x: e.clientX, y: e.clientY };
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onEnd);
            window.addEventListener('pointercancel', onEnd);
        };
        // The click that ends a drag must not open the photo. Keyboard clicks have detail 0.
        const onClick = (e: MouseEvent) => {
            if (!dragged || e.detail === 0) return;
            dragged = false;
            e.preventDefault();
            e.stopPropagation();
        };

        el.addEventListener('pointerdown', onDown);
        el.addEventListener('click', onClick, true);
        return () => {
            stop();
            reset();
            el.removeEventListener('pointerdown', onDown);
            el.removeEventListener('click', onClick, true);
        };
    }, [ref]);
}
