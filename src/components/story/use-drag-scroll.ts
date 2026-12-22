import { useEffect } from 'react';
import type { RefObject } from 'react';

const START_AFTER = 6;

/**
 * Lets a mouse drag a horizontal scroller sideways. Touch and trackpads already scroll it natively.
 * Drags that start out up or down are ignored: on a stack they flip its photos.
 * `onRelease` runs when a drag ends and should scroll to where the track settles.
 */
export function useDragScroll(ref: RefObject<HTMLElement | null>, onRelease: () => void) {
    useEffect(() => {
        const track = ref.current;
        if (!track) return;
        let startX = 0;
        let startY = 0;
        let startScroll = 0;
        let pointer: number | null = null;
        let dragged = false;
        let settleTimer = 0;

        // Snapping stays off until the track has settled, otherwise turning it back on makes it jump.
        const settled = () => {
            window.clearTimeout(settleTimer);
            track.removeEventListener('scrollend', settled);
            track.classList.remove('is-settling');
        };

        const onMove = (e: PointerEvent) => {
            if (e.pointerId !== pointer) return;
            const delta = e.clientX - startX;
            if (!dragged) {
                const vertical = Math.abs(e.clientY - startY);
                if (Math.max(Math.abs(delta), vertical) < START_AFTER) return;
                if (vertical >= Math.abs(delta)) { stopListening(); return; }
                dragged = true;
                settled();
                startScroll = track.scrollLeft;
                track.classList.add('is-dragging');
                window.getSelection()?.removeAllRanges();
            }
            track.scrollLeft = startScroll - delta;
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
            track.classList.add('is-settling');
            track.classList.remove('is-dragging');
            track.addEventListener('scrollend', settled);
            // Covers browsers without scrollend, and drags that end exactly on a moment.
            settleTimer = window.setTimeout(settled, 800);
            onRelease();
        };

        const onDown = (e: PointerEvent) => {
            dragged = false;
            if (e.pointerType !== 'mouse' || e.button !== 0) return;
            pointer = e.pointerId;
            startX = e.clientX;
            startY = e.clientY;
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
            track.classList.remove('is-dragging');
            track.removeEventListener('pointerdown', onDown);
            track.removeEventListener('click', onClick, true);
            track.removeEventListener('dragstart', onDragStart);
        };
    }, [ref, onRelease]);
}
