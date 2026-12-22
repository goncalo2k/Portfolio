import { useEffect, useRef, useState } from 'react';
import { FiUpload, FiX } from 'react-icons/fi';
import { messageOf, uploadImage } from './api';
import type { AdminImage } from './api';
import { matchName } from './match-name';
import SuggestInput from './suggest-input';
import { preparePhoto, uniqueName } from './prepare-photo';

type Item = {
    key: string;
    fileName: string;
    description: string;
    status: 'preparing' | 'ready' | 'uploading' | 'unreadable';
    blob?: Blob;
    preview?: string;
    error?: string;
};

export default function Uploader({ takenNames, stacks, onUploaded }: {
    takenNames: string[];
    stacks: string[];
    onUploaded: (image: AdminImage) => void;
}) {
    const [items, setItems] = useState<Item[]>([]);
    const [dragging, setDragging] = useState(false);
    const [busy, setBusy] = useState(false);
    const [hidden, setHidden] = useState(false);
    const [stack, setStack] = useState('');
    const previews = useRef(new Set<string>());

    useEffect(() => {
        const urls = previews.current;
        return () => urls.forEach((url) => URL.revokeObjectURL(url));
    }, []);

    // Leaving mid-upload, or with photos still waiting, would lose them.
    const pending = items.length > 0;
    useEffect(() => {
        if (!pending) return;
        const warn = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [pending]);

    const patch = (key: string, change: Partial<Item>) =>
        setItems((all) => all.map((item) => (item.key === key ? { ...item, ...change } : item)));

    const remove = (item: Item) => {
        if (item.preview) {
            URL.revokeObjectURL(item.preview);
            previews.current.delete(item.preview);
        }
        setItems((all) => all.filter((other) => other.key !== item.key));
    };

    const add = async (files: File[]) => {
        const added = files.map((file) => ({ file, key: crypto.randomUUID() }));
        setItems((all) => [
            ...all,
            ...added.map(({ file, key }): Item => ({ key, fileName: file.name, description: '', status: 'preparing' })),
        ]);
        // One at a time: decoding many full-size photos at once can exhaust a phone's memory.
        for (const { file, key } of added) {
            try {
                const blob = await preparePhoto(file);
                const preview = URL.createObjectURL(blob);
                previews.current.add(preview);
                patch(key, { status: 'ready', blob, preview });
            } catch (error) {
                patch(key, { status: 'unreadable', error: messageOf(error) });
            }
        }
    };

    const ready = items.filter((item) => item.status === 'ready');
    const preparing = items.some((item) => item.status === 'preparing');

    const upload = async () => {
        setBusy(true);
        const taken = new Set(takenNames);
        for (const item of ready) {
            const name = uniqueName(item.fileName, taken);
            taken.add(name);
            patch(item.key, { status: 'uploading', error: undefined });
            try {
                onUploaded(await uploadImage(item.blob!, name, item.description, hidden, matchName(stack, stacks)));
                remove(item);
            } catch (error) {
                patch(item.key, { status: 'ready', error: messageOf(error) });
            }
        }
        setBusy(false);
    };

    return (
        <section className='uploader' aria-label='Upload photos'>
            <label
                className={`uploader__drop${dragging ? ' uploader__drop--over' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); void add([...e.dataTransfer.files]); }}
            >
                <FiUpload aria-hidden />
                <strong>Drop photos here, or choose them</strong>
                <span>Photos are resized and their location data is removed before they upload.</span>
                <input
                    type='file'
                    accept='image/*,.heic,.heif'
                    multiple
                    onChange={(e) => { void add([...(e.target.files ?? [])]); e.target.value = ''; }}
                />
            </label>

            {items.length > 0 && (
                <>
                    <ul className='uploader__queue'>
                        {items.map((item) => (
                            <li key={item.key}>
                                <div className='uploader__preview'>
                                    {item.preview && <img src={item.preview} alt='' />}
                                </div>
                                <div className='uploader__fields'>
                                    <span className='uploader__name'>{item.fileName}</span>
                                    {item.status !== 'unreadable' && (
                                        <textarea
                                            rows={2}
                                            maxLength={1000}
                                            aria-label={`Description of ${item.fileName}`}
                                            placeholder='Describe the photo. Leave empty to have one written for you.'
                                            value={item.description}
                                            disabled={item.status === 'uploading'}
                                            onChange={(e) => patch(item.key, { description: e.target.value })}
                                        />
                                    )}
                                    {item.status === 'preparing' && <span className='admin__muted'>Preparing</span>}
                                    {item.status === 'uploading' && <span className='admin__muted'>Uploading</span>}
                                    {item.error && <span className='admin__error' role='alert'>{item.error}</span>}
                                </div>
                                <button type='button' className='admin__icon' aria-label={`Remove ${item.fileName}`}
                                    disabled={item.status === 'uploading' || item.status === 'preparing'} onClick={() => remove(item)}>
                                    <FiX />
                                </button>
                            </li>
                        ))}
                    </ul>
                    {(busy || preparing || ready.length > 0) && (
                        <div className='uploader__submit'>
                            <button type='button' className='pill-button' disabled={busy || preparing} onClick={upload}>
                                {busy ? 'Uploading' : preparing ? 'Preparing' : `Upload ${ready.length} ${ready.length === 1 ? 'photo' : 'photos'}`}
                            </button>
                            <label className='admin__all'>
                                <input type='checkbox' checked={hidden} disabled={busy} onChange={(e) => setHidden(e.target.checked)} />
                                Keep hidden from the site
                            </label>
                            <SuggestInput label='Stack for these photos' placeholder='Stack (optional)' value={stack} options={stacks} maxLength={60} disabled={busy} onChange={setStack} />
                        </div>
                    )}
                </>
            )}
        </section>
    );
}
