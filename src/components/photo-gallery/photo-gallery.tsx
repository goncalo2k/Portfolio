import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { FiChevronLeft, FiChevronRight, FiX } from 'react-icons/fi';
import Card from '../card/card';
import usePhotos from '../../hooks/usePhotos';
import type { Photo } from '../../hooks/usePhotos';
import './photo-gallery.scss';

const frameLabel = (i: number) => `${String(i + 1).padStart(2, '0')}A`;

const formatDate = (iso?: string) => {
    if (!iso) return undefined;
    const date = new Date(iso.replace(' ', 'T') + (iso.endsWith('Z') ? '' : 'Z'));
    return Number.isNaN(date.getTime())
        ? undefined
        : date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
};

function Lightbox({ photos, index, onClose, onMove }: {
    photos: Photo[];
    index: number;
    onClose: () => void;
    onMove: (delta: number) => void;
}) {
    const photo = photos[index];

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowRight') onMove(1);
            if (e.key === 'ArrowLeft') onMove(-1);
        };
        window.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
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
            <button type='button' className='lightbox-button close' aria-label='Close' onClick={onClose}>
                <FiX />
            </button>
            {photos.length > 1 && (
                <button type='button' className='lightbox-button prev' aria-label='Previous photo'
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
                <button type='button' className='lightbox-button next' aria-label='Next photo'
                    onClick={(e) => { e.stopPropagation(); onMove(1); }}>
                    <FiChevronRight />
                </button>
            )}
        </motion.div>
    );
}

export default function PhotoGallery() {
    const { status, photos } = usePhotos();
    const [open, setOpen] = useState<number | null>(null);

    const close = useCallback(() => setOpen(null), []);
    const move = useCallback(
        (delta: number) => setOpen((i) => (i === null ? i : (i + delta + photos.length) % photos.length)),
        [photos.length],
    );

    // Nothing to show: keep the page clean rather than render an empty card.
    if (status === 'error' || (status === 'ready' && photos.length === 0)) return null;

    return (
        <Card className='photo-gallery'>
            <Card.Title>Through the lens</Card.Title>
            <span className='text secondary photo-gallery-subtitle'>From my analog photography catalog.</span>
            <div className='contact-sheet'>
                {status === 'loading'
                    ? Array.from({ length: 6 }, (_, i) => <div key={i} className='frame skeleton' />)
                    : photos.map((photo, i) => (
                        <button
                            key={photo.id}
                            type='button'
                            className='frame'
                            onClick={() => setOpen(i)}
                            aria-label={`Open photo: ${photo.alt}`}
                        >
                            <img src={photo.src} alt={photo.alt} loading='lazy' decoding='async' />
                            <span className='frame-label'>{frameLabel(i)}</span>
                        </button>
                    ))}
            </div>
            {/* Portal: the card's backdrop-filter would otherwise trap the fixed overlay inside it. */}
            {createPortal(
                <AnimatePresence>
                    {open !== null && photos[open] && (
                        <Lightbox photos={photos} index={open} onClose={close} onMove={move} />
                    )}
                </AnimatePresence>,
                document.body,
            )}
        </Card>
    );
}
