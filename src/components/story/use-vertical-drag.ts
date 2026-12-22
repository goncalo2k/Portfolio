import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

const START_AFTER = 6;
const FLIP_AFTER = 50;

/**
 * Lets a mouse drag an element's content up or down by one step. Sideways drags are left to the story's track,
 * and touch is left alone, so a finger on the photo always scrolls the page.
 * The distance is written to `--drag` while the mouse moves.
 */
export function useVerticalDrag(ref: RefObject<HTMLElement | null>, canStep: (step: number) => boolean, onStep: (step: number) => void) {
    const latest = useRef({ canStep, onStep });
    useEffect(() => { latest.current = { canStep, onStep }; });

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        let start = { x: 0, y: 0 };
        let pointer: number | null = null;
        let dragged = false;

        const reset = () => {
            el.classList.remove('is-dragging');
            el.style.removeProperty('--drag');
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
            // At either end the photo gives a little, then springs back.
            el.style.setProperty('--drag', `${latest.current.canStep(y < 0 ? 1 : -1) ? y : y * 0.2}px`);
        };
        const onEnd = (e: PointerEvent) => {
            if (e.pointerId !== pointer) return;
            stop();
            if (!dragged) return;
            reset();
            const y = e.clientY - start.y;
            const step = y < 0 ? 1 : -1;
            if (e.type === 'pointerup' && Math.abs(y) > FLIP_AFTER && latest.current.canStep(step)) latest.current.onStep(step);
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
