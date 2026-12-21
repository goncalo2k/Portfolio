import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { FiChevronLeft, FiChevronRight, FiX } from 'react-icons/fi';
import usePhotos from '../../hooks/usePhotos';
import type { Photo } from '../../hooks/usePhotos';
import './photos.scss';

const GRID_COUNT = 9;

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

function Lightbox({ photos, index, onClose, onMove }: {
    photos: Photo[];
    index: number;
    onClose: () => void;
    onMove: (delta: number) => void;
}) {
    const photo = photos[index];
    useScrollLock();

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
                <AnimatePresence mode='wait'>
                    <motion.img
                        key={photo.id}
                        src={photo.src}
                        alt={photo.alt}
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

function Library({ photos, onClose, onOpen }: {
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
            aria-label='Photo library'
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
        >
            <header className='photo-library-header'>
                <div>
                    <span className='photo-library-title'>Photos</span>
                    <span className='frame-label'>{photos.length} photos</span>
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

    const close = useCallback(() => setOpen(null), []);
    const closeLibrary = useCallback(() => setLibraryOpen(false), []);
    const move = useCallback(
        (delta: number) => setOpen((i) => (i === null ? i : (i + delta + photos.length) % photos.length)),
        [photos.length],
    );

    // Nothing to show: leave the section out rather than render an empty grid.
    if (status === 'error' || (status === 'ready' && photos.length === 0)) return null;

    const featured = photos.slice(0, GRID_COUNT);

    return (
        <section id='photos' className='section photos'>
            <div className='wrap'>
                <div className='section-head'>
                    <h2>Photos</h2>
                    <p>I shoot film on a Canon AT-1. A few frames from recent rolls; select one to see it larger.</p>
                </div>
                <div className='photos__grid'>
                    {status === 'loading'
                        ? Array.from({ length: GRID_COUNT }, (_, i) => <div key={i} className='photos__frame photos__frame--skeleton' />)
                        : featured.map((photo, i) => (
                            <button key={photo.id} type='button' className='photos__frame' onClick={() => setOpen(i)}
                                aria-label={`Open photo: ${photo.alt}`}>
                                <img src={photo.src} alt={photo.alt} loading='lazy' decoding='async' />
                            </button>
                        ))}
                </div>
                {status === 'ready' && photos.length > GRID_COUNT && (
                    <button type='button' className='pill-button photos__all' onClick={() => setLibraryOpen(true)}>
                        Show all {photos.length} photos
                    </button>
                )}
            </div>

            {createPortal(
                <>
                    <AnimatePresence>
                        {libraryOpen && <Library photos={photos} onClose={closeLibrary} onOpen={setOpen} />}
                    </AnimatePresence>
                    <AnimatePresence>
                        {open !== null && photos[open] && (
                            <Lightbox photos={photos} index={open} onClose={close} onMove={move} />
                        )}
                    </AnimatePresence>
                </>,
                document.body,
            )}
        </section>
    );
}
