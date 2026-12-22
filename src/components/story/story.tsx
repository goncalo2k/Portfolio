import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import type { Photo } from '../../hooks/usePhotos';
import type { StoryMoment } from '../../data/story';
import './story.scss';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Story({ moments, photos, onOpen }: {
    moments: StoryMoment[];
    photos: Photo[];
    /** Opens the lightbox on the photo at this index of `photos`. */
    onOpen: (index: number) => void;
}) {
    const scroller = useRef<HTMLOListElement>(null);
    const [current, setCurrent] = useState(0);

    // Track which moment is in view, so the counter and buttons follow manual scrolling too.
    useEffect(() => {
        const list = scroller.current;
        if (!list) return;
        const observer = new IntersectionObserver(
            (entries) => entries.forEach((entry) => {
                if (entry.isIntersecting) setCurrent(Number((entry.target as HTMLElement).dataset.index));
            }),
            { root: list, threshold: 0.6 },
        );
        Array.from(list.children).forEach((child) => observer.observe(child));
        return () => observer.disconnect();
    }, [moments.length]);

    const go = useCallback((index: number) => {
        const target = scroller.current?.children[index] as HTMLElement | undefined;
        target?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest', inline: 'start' });
    }, []);

    const onKey = (e: KeyboardEvent<HTMLOListElement>) => {
        if (e.key === 'ArrowRight' && current < moments.length - 1) { e.preventDefault(); go(current + 1); }
        if (e.key === 'ArrowLeft' && current > 0) { e.preventDefault(); go(current - 1); }
    };

    if (moments.length === 0) return null;

    return (
        <div className='story'>
            <ol ref={scroller} className='story__track' tabIndex={0} aria-label='Photo story' onKeyDown={onKey}>
                {moments.map((moment, i) => {
                    const index = photos.findIndex((p) => p.id === moment.photoId);
                    const photo = photos[index];
                    return (
                        <li key={moment.id} className='story__moment' data-index={i}>
                            {photo ? (
                                <button type='button' className='story__photo' onClick={() => onOpen(index)}
                                    aria-label={`Open photo: ${photo.alt}`}>
                                    <img src={photo.src} alt={photo.alt} loading='lazy' decoding='async' />
                                </button>
                            ) : (
                                <div className='story__photo story__photo--missing' aria-hidden='true' />
                            )}
                            {moment.when && <p className='story__when'>{moment.when}</p>}
                            <h3 className='story__title'>{moment.title}</h3>
                            <p className='story__text'>{moment.text}</p>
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
