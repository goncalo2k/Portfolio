import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, animate, motion, useMotionValue } from 'motion/react';
import type { PanInfo } from 'motion/react';
import { FiChevronLeft, FiChevronRight, FiX } from 'react-icons/fi';
import usePhotos from '../../hooks/usePhotos';
import type { Photo } from '../../hooks/usePhotos';
import Story from '../story/story';
import { useStory } from '../story/use-story';
import { groupStacks } from '../photo-stacks/group-stacks';
import PhotoStacks from '../photo-stacks/photo-stacks';
import './photos.scss';

const frameLabel = (i: number) => `${i + 1}`;

const formatDate = (iso?: string) => {
    if (!iso) return undefined;
    const date = new Date(iso.replace(' ', 'T') + (iso.endsWith('Z') ? '' : 'Z'));
    return Number.isNaN(date.getTime())
        ? undefined
        : date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
};

// Overlays can stack (library, then a photo on top), so count scroll locks instead of toggling.
let scrollLocks = 0;
function useScrollLock() {
    useEffect(() => {
        scrollLocks += 1;
        document.body.style.overflow = 'hidden';
        return () => {
            scrollLocks -= 1;
            if (scrollLocks === 0) document.body.style.overflow = '';
        };
    }, []);
}

// How far a swipe on the enlarged photo has to go to change photo, and how closely the photo follows it.
const SWIPE_DISTANCE = 50;
const SWIPE_FOLLOW = 0.4;

const isSideways = ({ offset }: PanInfo) => Math.abs(offset.x) > Math.abs(offset.y);
// While pinch-zoomed, a sideways drag is for looking around the photo.
const isZoomed = () => (window.visualViewport?.scale ?? 1) > 1.01;

function Lightbox({ photos, index, onClose, onMove }: {
    photos: Photo[];
    index: number;
    onClose: () => void;
    onMove: (delta: number) => void;
}) {
    const photo = photos[index];
    useScrollLock();
    const x = useMotionValue(0);
    const swiped = useRef(false);

    const trackSwipe = (info: PanInfo) => {
        if (Math.hypot(info.offset.x, info.offset.y) > 6) swiped.current = true;
    };
    const onPan = (_: PointerEvent, info: PanInfo) => {
        trackSwipe(info);
        if (photos.length > 1 && !isZoomed()) x.set(isSideways(info) ? info.offset.x * SWIPE_FOLLOW : 0);
    };
    const onPanEnd = (e: PointerEvent, info: PanInfo) => {
        trackSwipe(info);
        const change = e.type !== 'pointercancel' && photos.length > 1 && !isZoomed()
            && isSideways(info) && Math.abs(info.offset.x) > SWIPE_DISTANCE;
        // On a change the photo fades out where it was let go, and the next one starts centred.
        if (change) onMove(info.offset.x < 0 ? 1 : -1);
        else animate(x, 0, { duration: 0.2, ease: 'easeOut' });
    };

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose(); }
            if (e.key === 'ArrowRight') onMove(1);
            if (e.key === 'ArrowLeft') onMove(-1);
        };
        // Capture phase, so Esc closes the photo before the library underneath sees it.
        window.addEventListener('keydown', onKey, true);
        return () => window.removeEventListener('keydown', onKey, true);
    }, [onClose, onMove]);

    return (
        <motion.div
            className='lightbox'
            role='dialog'
            aria-modal='true'
            aria-label={photo.alt}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onPan={onPan}
            onPanEnd={onPanEnd}
            onPointerDownCapture={() => { swiped.current = false; }}
            onClickCapture={(e) => {
                // The click at the end of a swipe must not close the photo. Keyboard clicks have detail 0.
                if (swiped.current && e.detail > 0) e.stopPropagation();
            }}
            onClick={onClose}
        >
            <button type='button' className='round-button close' aria-label='Close' onClick={onClose}>
                <FiX />
            </button>
            {photos.length > 1 && (
                <button type='button' className='round-button prev' aria-label='Previous photo'
                    onClick={(e) => { e.stopPropagation(); onMove(-1); }}>
                    <FiChevronLeft />
                </button>
            )}
            <figure className='lightbox-figure' onClick={(e) => e.stopPropagation()}>
                <AnimatePresence mode='wait' onExitComplete={() => x.set(0)}>
                    <motion.img
                        key={photo.id}
                        src={photo.src}
                        alt={photo.alt}
                        draggable={false}
                        style={{ x }}
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                    />
                </AnimatePresence>
                <figcaption>
                    <span className='frame-label'>{frameLabel(index)}</span>
                    <span className='caption'>{photo.alt}</span>
                    {formatDate(photo.takenAt) && <span className='date'>{formatDate(photo.takenAt)}</span>}
                </figcaption>
            </figure>
            {photos.length > 1 && (
                <button type='button' className='round-button next' aria-label='Next photo'
                    onClick={(e) => { e.stopPropagation(); onMove(1); }}>
                    <FiChevronRight />
                </button>
            )}
        </motion.div>
    );
}

const columnCount = () => (window.innerWidth < 640 ? 2 : window.innerWidth < 1100 ? 3 : 4);

// Deal photos into columns left to right, so the masonry reads in row order like a contact sheet.
function useColumns(photos: Photo[]) {
    const [count, setCount] = useState(columnCount);
    useEffect(() => {
        const onResize = () => setCount(columnCount());
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);
    const columns: { photo: Photo; index: number }[][] = Array.from({ length: count }, () => []);
    photos.forEach((photo, index) => columns[index % count].push({ photo, index }));
    return columns;
}

function Library({ title, photos, onClose, onOpen }: {
    title: string;
    photos: Photo[];
    onClose: () => void;
    onOpen: (index: number) => void;
}) {
    useScrollLock();
    const columns = useColumns(photos);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    return (
        <motion.div
            className='photo-library'
            role='dialog'
            aria-modal='true'
            aria-label={title}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
        >
            <header className='photo-library-header'>
                <div>
                    <span className='photo-library-title'>{title}</span>
                    <span className='frame-label'>{photos.length} {photos.length === 1 ? 'photo' : 'photos'}</span>
                </div>
                <button type='button' className='round-button' aria-label='Close library' onClick={onClose}>
                    <FiX />
                </button>
            </header>
            <div className='photo-library-grid'>
                {columns.map((column, c) => (
                    <div key={c} className='photo-library-column'>
                        {column.map(({ photo, index }) => (
                            <button key={photo.id} type='button' className='library-frame' onClick={() => onOpen(index)}
                                aria-label={`Open photo: ${photo.alt}`}>
                                <img src={photo.src} alt={photo.alt} loading='lazy' decoding='async' />
                                <span className='frame-label'>{frameLabel(index)}</span>
                            </button>
                        ))}
                    </div>
                ))}
            </div>
        </motion.div>
    );
}

export default function Photos() {
    const { status, photos } = usePhotos();
    const [open, setOpen] = useState<number | null>(null);
    const [libraryOpen, setLibraryOpen] = useState(false);
    const [stackName, setStackName] = useState<string | null>(null);

    const stacks = groupStacks(photos);
    // What the library and the enlarged photo page through: the open stack, or everything.
    const browsing = stacks.find((stack) => stack.name === stackName)?.photos ?? photos;

    const close = useCallback(() => setOpen(null), []);
    const closeLibrary = useCallback(() => { setLibraryOpen(false); setStackName(null); }, []);
    const openStack = (name: string) => { setStackName(name); setLibraryOpen(true); };
    const move = useCallback(
        (delta: number) => setOpen((i) => (i === null ? i : (i + delta + browsing.length) % browsing.length)),
        [browsing.length],
    );

    const moments = useStory(photos);

    // Nothing to show: leave the section out rather than render an empty block.
    if (status === 'error' || (status === 'ready' && photos.length === 0)) return null;

    return (
        <section id='photos' className='section photos'>
            <div className='wrap'>
                <div className='section-head'>
                    <h2>Photos</h2>
                    <p>{moments.length > 0 ? 'A few moments that shaped me.' : 'From my film photography.'}</p>
                </div>
                {status === 'loading'
                    ? <div className='photos__loading' aria-hidden='true' />
                    : <Story moments={moments} photos={photos} onOpen={setOpen} />}
                <PhotoStacks stacks={stacks} onOpen={openStack} />
                {status === 'ready' && (
                    <button type='button' className='pill-button photos__all' onClick={() => setLibraryOpen(true)}>
                        Show all {photos.length} photos
                    </button>
                )}
            </div>

            {createPortal(
                <>
                    <AnimatePresence>
                        {libraryOpen && <Library title={stackName ?? 'Photos'} photos={browsing} onClose={closeLibrary} onOpen={setOpen} />}
                    </AnimatePresence>
                    <AnimatePresence>
                        {open !== null && browsing[open] && (
                            <Lightbox photos={browsing} index={open} onClose={close} onMove={move} />
                        )}
                    </AnimatePresence>
                </>,
                document.body,
            )}
        </section>
    );
}
