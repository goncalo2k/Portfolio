import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { FiChevronLeft, FiChevronRight, FiGrid, FiX } from 'react-icons/fi';
import Card from '../card/card';
import usePhotos from '../../hooks/usePhotos';
import type { Photo } from '../../hooks/usePhotos';
import './photo-gallery.scss';

const CAROUSEL_COUNT = 12;

const frameLabel = (i: number) => `${String(i + 1).padStart(2, '0')}A`;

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
                    <span className='photo-library-title'>Through my lens</span>
                    <span className='frame-label'>{photos.length} frames</span>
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

export default function PhotoGallery() {
    const { status, photos } = usePhotos();
    const [open, setOpen] = useState<number | null>(null);
    const [libraryOpen, setLibraryOpen] = useState(false);
    const [edges, setEdges] = useState({ start: true, end: false });
    const track = useRef<HTMLDivElement>(null);

    const close = useCallback(() => setOpen(null), []);
    const closeLibrary = useCallback(() => setLibraryOpen(false), []);
    const move = useCallback(
        (delta: number) => setOpen((i) => (i === null ? i : (i + delta + photos.length) % photos.length)),
        [photos.length],
    );

    const updateEdges = useCallback(() => {
        const el = track.current;
        if (!el) return;
        setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
    }, []);

    useEffect(() => {
        updateEdges();
        window.addEventListener('resize', updateEdges);
        return () => window.removeEventListener('resize', updateEdges);
    }, [updateEdges, photos.length]);

    const scrollBy = (direction: number) => {
        const el = track.current;
        if (el) el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: 'smooth' });
    };

    // Nothing to show: keep the page clean rather than render an empty card.
    if (status === 'error' || (status === 'ready' && photos.length === 0)) return null;

    const featured = photos.slice(0, CAROUSEL_COUNT);

    return (
        <Card className='photo-gallery'>
            <div className='photo-gallery-header'>
                <div className='photo-gallery-heading'>
                    <Card.Title>Through my lens</Card.Title>
                    <span className='text secondary photo-gallery-subtitle'>From my analog photography catalog.</span>
                </div>
                <div className='photo-gallery-controls'>
                    <button type='button' className='round-button' aria-label='Scroll back'
                        disabled={edges.start} onClick={() => scrollBy(-1)}>
                        <FiChevronLeft />
                    </button>
                    <button type='button' className='round-button' aria-label='Scroll forward'
                        disabled={edges.end} onClick={() => scrollBy(1)}>
                        <FiChevronRight />
                    </button>
                </div>
            </div>

            <div className={`film-strip${edges.start ? '' : ' fade-start'}${edges.end ? '' : ' fade-end'}`}>
                <div className='film-track' ref={track} onScroll={updateEdges}>
                    {status === 'loading'
                        ? Array.from({ length: 5 }, (_, i) => <div key={i} className='frame skeleton' />)
                        : featured.map((photo, i) => (
                            <button key={photo.id} type='button' className='frame' onClick={() => setOpen(i)}
                                aria-label={`Open photo: ${photo.alt}`}>
                                <img src={photo.src} alt={photo.alt} loading='lazy' decoding='async' />
                                <span className='frame-label'>{frameLabel(i)}</span>
                            </button>
                        ))}
                </div>
            </div>

            {status === 'ready' && (
                <button type='button' className='view-library' onClick={() => setLibraryOpen(true)}>
                    <FiGrid /> View the full library · {photos.length} photos
                </button>
            )}

            {/* Portal: the card's backdrop-filter would otherwise trap fixed overlays inside it. */}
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
        </Card>
    );
}
