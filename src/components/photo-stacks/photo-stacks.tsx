import type { Photo } from '../../hooks/usePhotos';
import './photo-stacks.scss';

export type PhotoStack = { name: string; photos: Photo[] };

/** One pile of prints per stack. The newest photo is on top. */
export default function PhotoStacks({ stacks, onOpen }: {
    stacks: PhotoStack[];
    onOpen: (name: string) => void;
}) {
    if (stacks.length === 0) return null;

    return (
        <ul className='photo-stacks'>
            {stacks.map(({ name, photos }) => (
                <li key={name}>
                    <button type='button' className='photo-stacks__open' onClick={() => onOpen(name)}>
                        <span className='photo-stacks__pile'>
                            {photos.slice(0, 3).reverse().map((photo) => (
                                <img key={photo.id} src={photo.src} alt='' loading='lazy' decoding='async' />
                            ))}
                        </span>
                        <span className='photo-stacks__name'>{name}</span>
                        <span className='photo-stacks__count'>{photos.length} {photos.length === 1 ? 'photo' : 'photos'}</span>
                    </button>
                </li>
            ))}
        </ul>
    );
}
