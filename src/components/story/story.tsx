import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import type { Photo } from '../../hooks/usePhotos';
import type { StoryMoment } from '../../data/story';
import { formatDetails } from '../../utils/photo-details';
import { inStackOrder } from '../../utils/stack-order';
import StoryPile from './story-pile';
import { useDragScroll } from './use-drag-scroll';
import './story.scss';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// The moment's stack, in the order set in the backoffice. Until a stack has one, the moment's own photo goes first.
function momentPhotos(moment: StoryMoment, photos: Photo[]): Photo[] {
    const cover = photos.filter((p) => p.id === moment.photoId);
    if (!moment.stack) return cover;
    const stack = photos.filter((p) => p.stack === moment.stack);
    if (stack.some((p) => p.stackPosition !== undefined)) return inStackOrder(stack);
    return [...cover, ...stack.filter((p) => p.id !== moment.photoId)];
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

function Moment({ moment, photos, onOpen }: {
    moment: StoryMoment;
    photos: Photo[];
    onOpen: (photos: Photo[], index: number) => void;
}) {
    const [front, setFront] = useState(0);
    const own = momentPhotos(moment, photos);
    const textFor = (photo?: Photo) => (photo && moment.captions?.[photo.id]) ?? moment.text;
    const shown = textFor(own[front]);
    // Every text the stack can show takes up its space, so flipping never moves the page.
    const texts = Array.from(new Set([shown, ...own.map(textFor)]));
    // The same goes for the dates and places. A photo without either shows none of them.
    const details = own[front] ? formatDetails(own[front]) : '';
    const allDetails = Array.from(new Set(own.map(formatDetails).filter(Boolean)));

    return (
        <li className='story__moment'>
            {/* A stack opens on its own photos, a single photo opens among all of them. */}
            {own.length > 0 ? (
                <StoryPile photos={own} onFront={setFront}
                    onOpen={(at) => (own.length > 1 ? onOpen(own, at) : onOpen(photos, photos.indexOf(own[0])))} />
            ) : (
                <div className='story__pile' aria-hidden='true' />
            )}
            {moment.when && <p className='story__when'>{moment.when}</p>}
            <h3 className='story__title'>{moment.title}</h3>
            <div className='story__texts'>
                {texts.map((text) => <p key={text} className='story__text' data-shown={text === shown}>{text}</p>)}
            </div>
            {allDetails.length > 0 && (
                <div className='story__texts'>
                    {allDetails.map((text) => <p key={text} className='story__details' data-shown={text === details}>{text}</p>)}
                </div>
            )}
        </li>
    );
}

export default function Story({ moments, photos, onOpen }: {
    moments: StoryMoment[];
    photos: Photo[];
    /** Opens the lightbox on the photo at this index of the given photos. */
    onOpen: (photos: Photo[], index: number) => void;
}) {
    const scroller = useRef<HTMLOListElement>(null);
    const [current, setCurrent] = useState(0);

    // The timeline and arrows follow every kind of scrolling: swipes, drags, keys and buttons.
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
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        // Always handled here, so the browser doesn't scroll a stack sideways instead.
        e.preventDefault();
        go(current + (e.key === 'ArrowRight' ? 1 : -1));
    };

    if (moments.length === 0) return null;

    return (
        <div className='story'>
            {moments.length > 1 && (
                <div className='story__nav'>
                    <button type='button' className='story__arrow story__arrow--prev' aria-label='Previous moment'
                        disabled={current === 0} onClick={() => go(current - 1)}>
                        <FiChevronLeft />
                    </button>
                    <div className='story__timeline' aria-hidden='true'>
                        <div style={{ transform: `scaleX(${(current + 1) / moments.length})` }} />
                    </div>
                    <span className='story__position' aria-live='polite'>Moment {current + 1} of {moments.length}</span>
                    <button type='button' className='story__arrow story__arrow--next' aria-label='Next moment'
                        disabled={current === moments.length - 1} onClick={() => go(current + 1)}>
                        <FiChevronRight />
                    </button>
                </div>
            )}
            <ol ref={scroller} className='story__track' tabIndex={0} aria-label='Photo story' onKeyDown={onKey}>
                {moments.map((moment) => <Moment key={moment.id} moment={moment} photos={photos} onOpen={onOpen} />)}
            </ol>
        </div>
    );
}
