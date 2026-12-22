import { useEffect } from 'react';
import type { RefObject } from 'react';

const START_AFTER = 6;
const FLIP_AFTER = 50;

const canScroll = (el: HTMLElement, delta: number) =>
    delta < 0 ? el.scrollLeft < el.scrollWidth - el.clientWidth - 1 : el.scrollLeft > 1;

/**
 * Lets a mouse drag a horizontal scroller sideways. Touch and trackpads already scroll it natively.
 * A drag that starts on a stack (`data-flip`) flips its photos, and moves the track once there are none left that way,
 * which is also how the browser hands over a swipe.
 * `onRelease` runs when a drag of the track ends and should scroll to where it settles.
 */
export function useDragScroll(ref: RefObject<HTMLElement | null>, onRelease: () => void) {
    useEffect(() => {
        const track = ref.current;
        if (!track) return;
        let scroller: HTMLElement = track;
        let stack: HTMLElement | null = null;
        let startX = 0;
        let startScroll = 0;
        let pointer: number | null = null;
        let dragged = false;
        let settleTimer = 0;

        // Snapping stays off until the track has settled, otherwise turning it back on makes it jump.
        const settled = () => {
            window.clearTimeout(settleTimer);
            scroller.removeEventListener('scrollend', settled);
            scroller.classList.remove('is-settling');
        };

        const onMove = (e: PointerEvent) => {
            if (e.pointerId !== pointer) return;
            const delta = e.clientX - startX;
            if (!dragged) {
                if (Math.abs(delta) < START_AFTER) return;
                dragged = true;
                settled();
                scroller = stack && canScroll(stack, delta) ? stack : track;
                startScroll = scroller.scrollLeft;
                scroller.classList.add('is-dragging');
                window.getSelection()?.removeAllRanges();
            }
            scroller.scrollLeft = startScroll - delta;
        };

        const stopListening = () => {
            pointer = null;
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onEnd);
            window.removeEventListener('pointercancel', onEnd);
        };

        const onEnd = (e: PointerEvent) => {
            if (e.pointerId !== pointer) return;
            stopListening();
            if (!dragged) return;
            scroller.classList.add('is-settling');
            scroller.classList.remove('is-dragging');
            scroller.addEventListener('scrollend', settled);
            // Covers browsers without scrollend, and drags that end exactly on a moment.
            settleTimer = window.setTimeout(settled, 800);
            if (scroller === track) { onRelease(); return; }
            const moved = startX - e.clientX;
            const step = Math.abs(moved) > FLIP_AFTER ? Math.sign(moved) : 0;
            scroller.scrollTo({ left: (Math.round(startScroll / scroller.clientWidth) + step) * scroller.clientWidth });
        };

        const onDown = (e: PointerEvent) => {
            dragged = false;
            if (e.pointerType !== 'mouse' || e.button !== 0) return;
            pointer = e.pointerId;
            startX = e.clientX;
            stack = (e.target as Element).closest<HTMLElement>('[data-flip]');
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onEnd);
            window.addEventListener('pointercancel', onEnd);
        };

        // The click that follows a drag must not open a photo. Keyboard clicks have detail 0.
        const onClick = (e: MouseEvent) => {
            if (!dragged || e.detail === 0) return;
            dragged = false;
            e.preventDefault();
            e.stopPropagation();
        };

        // The browser's own image dragging would cancel ours.
        const onDragStart = (e: DragEvent) => e.preventDefault();

        track.addEventListener('pointerdown', onDown);
        track.addEventListener('click', onClick, true);
        track.addEventListener('dragstart', onDragStart);
        return () => {
            stopListening();
            settled();
            scroller.classList.remove('is-dragging');
            track.removeEventListener('pointerdown', onDown);
            track.removeEventListener('click', onClick, true);
            track.removeEventListener('dragstart', onDragStart);
        };
    }, [ref, onRelease]);
}
