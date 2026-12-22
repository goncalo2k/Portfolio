import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import type { Photo } from '../../hooks/usePhotos';
import type { StoryMoment } from '../../data/story';
import { useDragScroll } from './use-drag-scroll';
import './story.scss';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// The moment's cover, followed by the rest of its stack. A missing cover falls back to the stack's newest photo.
function momentPhotos(moment: StoryMoment, photos: Photo[]): Photo[] {
    const cover = photos.filter((p) => p.id === moment.photoId);
    if (!moment.stack) return cover;
    return [...cover, ...photos.filter((p) => p.stack === moment.stack && p.id !== moment.photoId)];
}

// The moment whose left edge is closest to the track's scroll position.
function nearestMoment(list: HTMLElement) {
    const children = Array.from(list.children) as HTMLElement[];
    // At the end of the track the last moments can't reach the left edge, so count the end as the last one.
    const atEnd = list.scrollLeft + list.clientWidth >= list.scrollWidth - 2;
    if (atEnd && list.scrollLeft > 0) return children.length - 1;
    const left = list.scrollLeft + (children[0]?.offsetLeft ?? 0);
    let best = 0;
    children.forEach((child, i) => {
        if (Math.abs(child.offsetLeft - left) < Math.abs(children[best].offsetLeft - left)) best = i;
    });
    return best;
}

export default function Story({ moments, photos, onOpen }: {
    moments: StoryMoment[];
    photos: Photo[];
    /** Opens the lightbox on the photo at this index of the given photos. */
    onOpen: (photos: Photo[], index: number) => void;
}) {
    const scroller = useRef<HTMLOListElement>(null);
    const [current, setCurrent] = useState(0);

    // The counter and buttons follow every kind of scrolling: swipes, drags, keys and buttons.
    useEffect(() => {
        const list = scroller.current;
        if (!list) return;
        const update = () => setCurrent(nearestMoment(list));
        update();
        list.addEventListener('scroll', update, { passive: true });
        return () => list.removeEventListener('scroll', update);
    }, [moments.length]);

    // Scroll the track itself (not the page) so the chosen moment sits at its left edge.
    const go = useCallback((index: number) => {
        const list = scroller.current;
        const children = list ? (Array.from(list.children) as HTMLElement[]) : [];
        const target = children[index];
        if (!list || !target) return;
        list.scrollTo({ left: target.offsetLeft - children[0].offsetLeft, behavior: reducedMotion() ? 'auto' : 'smooth' });
    }, []);

    const settle = useCallback(() => {
        if (scroller.current) go(nearestMoment(scroller.current));
    }, [go]);
    useDragScroll(scroller, settle);

    const onKey = (e: KeyboardEvent<HTMLOListElement>) => {
        if (e.key === 'ArrowRight' && current < moments.length - 1) { e.preventDefault(); go(current + 1); }
        if (e.key === 'ArrowLeft' && current > 0) { e.preventDefault(); go(current - 1); }
    };

    if (moments.length === 0) return null;

    return (
        <div className='story'>
            <ol ref={scroller} className='story__track' tabIndex={0} aria-label='Photo story' onKeyDown={onKey}>
                {moments.map((moment, i) => {
                    const [photo, ...behind] = momentPhotos(moment, photos);
                    // A stack opens on its own photos, a single photo opens among all of them.
                    const open = () => (behind.length > 0 ? onOpen([photo, ...behind], 0) : onOpen(photos, photos.indexOf(photo)));
                    return (
                        <li key={moment.id} className='story__moment' data-index={i}>
                            {photo && behind.length > 0 ? (
                                <button type='button' className='story__pile' onClick={open}
                                    aria-label={`Open ${behind.length + 1} photos, starting with: ${photo.alt}`}>
                                    {behind.slice(0, 2).reverse().map((p) => (
                                        <img key={p.id} src={p.src} alt='' loading='lazy' decoding='async' />
                                    ))}
                                    <img src={photo.src} alt={photo.alt} loading='lazy' decoding='async' />
                                </button>
                            ) : photo ? (
                                <button type='button' className='story__photo' onClick={open}
                                    aria-label={`Open photo: ${photo.alt}`}>
                                    <img src={photo.src} alt={photo.alt} loading='lazy' decoding='async' />
                                </button>
                            ) : (
                                <div className='story__photo story__photo--missing' aria-hidden='true' />
                            )}
                            {moment.when && <p className='story__when'>{moment.when}</p>}
                            <h3 className='story__title'>{moment.title}</h3>
                            <p className='story__text'>{moment.text}</p>
                            {photo && behind.length > 0 && (
                                <button type='button' className='story__more' onClick={open}>
                                    See {behind.length} more {behind.length === 1 ? 'photo' : 'photos'}
                                </button>
                            )}
                        </li>
                    );
                })}
            </ol>
            {moments.length > 1 && (
                <div className='story__nav'>
                    <button type='button' className='round-button' aria-label='Previous moment'
                        disabled={current === 0} onClick={() => go(current - 1)}>
                        <FiChevronLeft />
                    </button>
                    <span className='story__count' aria-live='polite'>{current + 1} of {moments.length}</span>
                    <button type='button' className='round-button' aria-label='Next moment'
                        disabled={current === moments.length - 1} onClick={() => go(current + 1)}>
                        <FiChevronRight />
                    </button>
                </div>
            )}
        </div>
    );
}
