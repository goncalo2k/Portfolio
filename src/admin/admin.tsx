import { useEffect, useRef, useState } from 'react';
import { FiLayers } from 'react-icons/fi';
import { deleteImage, listImages, messageOf, updateImage } from './api';
import type { AdminImage } from './api';
import StackInput from './stack-input';
import { matchStack } from './stack-names';
import Uploader from './uploader';
import './admin.scss';

const formatDate = (value?: string) => {
    const date = value ? new Date(`${value.replace(' ', 'T')}Z`) : new Date();
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(undefined, { dateStyle: 'medium' });
};

const photos = (count: number) => `${count} ${count === 1 ? 'photo' : 'photos'}`;

function Card({ image, selected, onSelect, onChange }: {
    image: AdminImage;
    selected: boolean;
    onSelect: () => void;
    onChange: (image: AdminImage) => void;
}) {
    const [draft, setDraft] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);

    const toggleHidden = async () => {
        setSaving(true);
        setError('');
        try {
            onChange(await updateImage(image.id, { hidden: !image.hidden }));
        } catch (e) {
            setError(messageOf(e));
        }
        setSaving(false);
    };

    const save = async () => {
        setSaving(true);
        setError('');
        try {
            onChange(await updateImage(image.id, { description: draft ?? '' }));
            setDraft(null);
        } catch (e) {
            setError(messageOf(e));
        }
        setSaving(false);
    };

    const copy = async () => {
        await navigator.clipboard.writeText(new URL(image.src, window.location.href).href);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    return (
        <li className={`card${selected ? ' card--selected' : ''}${image.hidden ? ' card--hidden' : ''}`}>
            <label className='card__photo'>
                <img src={image.src} alt={image.description} loading='lazy' decoding='async' />
                <input type='checkbox' checked={selected} onChange={onSelect} aria-label={`Select ${image.name}`} />
                {image.hidden && <span className='card__badge'>Hidden</span>}
            </label>
            {draft === null ? (
                <p className='card__description'>{image.description || <span className='admin__muted'>No description</span>}</p>
            ) : (
                <textarea rows={4} maxLength={1000} autoFocus aria-label={`Description of ${image.name}`}
                    value={draft} disabled={saving} onChange={(e) => setDraft(e.target.value)} />
            )}
            {error && <span className='admin__error' role='alert'>{error}</span>}
            {image.stack && <p className='card__stack'><FiLayers aria-hidden /> {image.stack}</p>}
            <p className='card__meta'>
                <span title={image.name}>{image.name}</span>
                <span>Added {formatDate(image.createdAt)}</span>
            </p>
            <div className='card__actions'>
                {draft === null ? (
                    <>
                        <button type='button' className='admin__link' onClick={() => setDraft(image.description)}>Edit</button>
                        <button type='button' className='admin__link' disabled={saving} onClick={toggleHidden}>
                            {image.hidden ? 'Show on site' : 'Hide'}
                        </button>
                        {!image.hidden && (
                            <button type='button' className='admin__link' onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
                        )}
                    </>
                ) : (
                    <>
                        <button type='button' className='admin__link' disabled={saving || !draft.trim()} onClick={save}>
                            {saving ? 'Saving' : 'Save'}
                        </button>
                        <button type='button' className='admin__link' disabled={saving}
                            onClick={() => { setDraft(null); setError(''); }}>Cancel</button>
                    </>
                )}
            </div>
        </li>
    );
}

export default function Admin() {
    const [images, setImages] = useState<AdminImage[] | null>(null);
    const [error, setError] = useState('');
    const [query, setQuery] = useState('');
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [progress, setProgress] = useState<{ verb: string; done: number; total: number } | null>(null);
    const [batchError, setBatchError] = useState('');
    const [stackName, setStackName] = useState('');
    const dialog = useRef<HTMLDialogElement>(null);
    const stackDialog = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        listImages().then(setImages).catch((e) => setError(messageOf(e)));
    }, []);

    const needle = query.trim().toLowerCase();
    const shown = (images ?? []).filter((image) =>
        `${image.name} ${image.description} ${image.stack ?? ''}`.toLowerCase().includes(needle));
    const allShownSelected = shown.length > 0 && shown.every((image) => selected.has(image.id));
    const chosen = (images ?? []).filter((image) => selected.has(image.id));

    const toggle = (ids: string[], on: boolean) => setSelected((current) => {
        const next = new Set(current);
        ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
        return next;
    });

    // Searching clears the selection, so a delete never includes photos that are out of sight.
    const search = (value: string) => { setQuery(value); setSelected(new Set()); };

    const replace = (next: AdminImage) =>
        setImages((all) => all && all.map((other) => (other.id === next.id ? next : other)));

    // One request at a time, so a failure leaves exactly the photos that still need the change selected.
    const forEachOf = async (targets: AdminImage[], verb: string, action: (image: AdminImage) => Promise<void>) => {
        setBatchError('');
        let failed = 0;
        let reason = '';
        for (const [i, image] of targets.entries()) {
            setProgress({ verb, done: i, total: targets.length });
            try {
                await action(image);
                toggle([image.id], false);
            } catch (e) {
                failed += 1;
                reason = messageOf(e);
            }
        }
        setProgress(null);
        if (failed) setBatchError(`${photos(failed)} could not be changed. ${reason}`);
    };

    const removeChosen = () => {
        dialog.current?.close();
        void forEachOf(chosen, 'Deleting', async (image) => {
            await deleteImage(image.id);
            setImages((all) => all && all.filter((other) => other.id !== image.id));
        });
    };

    const setChosenHidden = (hidden: boolean) =>
        void forEachOf(chosen, hidden ? 'Hiding' : 'Showing', async (image) => {
            if (image.hidden !== hidden) replace(await updateImage(image.id, { hidden }));
        });

    const stacks = [...new Set((images ?? []).flatMap((image) => image.stack ?? []))].sort((a, b) => a.localeCompare(b));

    const openStackDialog = () => {
        // Photos that already share a stack start from its name, which makes this the way to rename one.
        const names = new Set(chosen.map((image) => image.stack));
        setStackName((names.size === 1 && chosen[0].stack) || '');
        stackDialog.current?.showModal();
    };

    const setChosenStack = (stack: string | null) => {
        stackDialog.current?.close();
        void forEachOf(chosen, stack ? 'Stacking' : 'Unstacking', async (image) => {
            if ((image.stack ?? null) !== stack) replace(await updateImage(image.id, { stack }));
        });
    };

    const hiddenCount = (images ?? []).filter((image) => image.hidden).length;

    return (
        <main className='admin wrap'>
            <title>Manage photos</title>
            <meta name='robots' content='noindex' />
            <header className='admin__header'>
                <h1>Manage photos</h1>
                <a href='/'>View site</a>
            </header>

            {error && <p className='admin__error' role='alert'>{error}</p>}
            {!error && images === null && <p className='admin__muted'>Loading photos</p>}

            {images && (
                <>
                    <Uploader
                        takenNames={images.map((image) => image.name)}
                        stacks={stacks}
                        onUploaded={(image) => setImages((all) => [image, ...(all ?? [])])}
                    />

                    <div className='admin__toolbar'>
                        <input type='search' placeholder='Search by name, description or stack' aria-label='Search photos'
                            value={query} disabled={progress !== null} onChange={(e) => search(e.target.value)} />
                        <label className='admin__all'>
                            <input type='checkbox' checked={allShownSelected} disabled={shown.length === 0 || progress !== null}
                                onChange={(e) => toggle(shown.map((image) => image.id), e.target.checked)} />
                            Select all
                        </label>
                        <span className='admin__muted' aria-live='polite'>
                            {progress
                                ? `${progress.verb} ${progress.done + 1} of ${progress.total}`
                                : chosen.length > 0 ? `${chosen.length} of ${shown.length} selected` : `${photos(shown.length)}${hiddenCount > 0 && !needle ? `, ${hiddenCount} hidden` : ''}`}
                        </span>
                        <button type='button' className='admin__link' disabled={chosen.length === 0 || progress !== null}
                            onClick={openStackDialog}>
                            Stack
                        </button>
                        <button type='button' className='admin__link' disabled={chosen.length === 0 || progress !== null}
                            onClick={() => setChosenHidden(true)}>
                            Hide
                        </button>
                        <button type='button' className='admin__link' disabled={chosen.length === 0 || progress !== null}
                            onClick={() => setChosenHidden(false)}>
                            Show on site
                        </button>
                        <button type='button' className='pill-button admin__delete' disabled={chosen.length === 0 || progress !== null}
                            onClick={() => dialog.current?.showModal()}>
                            Delete
                        </button>
                    </div>
                    {batchError && <p className='admin__error' role='alert'>{batchError}</p>}

                    {shown.length === 0
                        ? <p className='admin__muted'>{needle ? 'No photos match this search.' : 'There are no photos yet.'}</p>
                        : (
                            <ul className='admin__grid'>
                                {shown.map((image) => (
                                    <Card key={image.id} image={image} selected={selected.has(image.id)}
                                        onSelect={() => progress === null && toggle([image.id], !selected.has(image.id))}
                                        onChange={replace} />
                                ))}
                            </ul>
                        )}
                </>
            )}

            <dialog ref={stackDialog} className='admin__dialog' aria-labelledby='stack-title'>
                <form onSubmit={(e) => { e.preventDefault(); if (stackName.trim()) setChosenStack(matchStack(stackName, stacks)); }}>
                    <h2 id='stack-title'>Put {photos(chosen.length)} in a stack</h2>
                    <p>Choose a stack or type a new name. A photo can be in one stack at a time.</p>
                    <StackInput label='Stack name' placeholder='Landscapes and trips' value={stackName} stacks={stacks} onChange={setStackName} />
                    <div className='admin__dialog-actions'>
                        <button type='button' className='admin__link' onClick={() => stackDialog.current?.close()}>Cancel</button>
                        {chosen.some((image) => image.stack) && (
                            <button type='button' className='admin__link' onClick={() => setChosenStack(null)}>Take out of stack</button>
                        )}
                        <button type='submit' className='pill-button' disabled={!stackName.trim()}>Save</button>
                    </div>
                </form>
            </dialog>

            <dialog ref={dialog} className='admin__dialog' aria-labelledby='delete-title'>
                <h2 id='delete-title'>Delete {photos(chosen.length)}?</h2>
                <p>They disappear from the site and cannot be recovered.</p>
                <div className='admin__dialog-actions'>
                    <button type='button' className='admin__link' autoFocus onClick={() => dialog.current?.close()}>Cancel</button>
                    <button type='button' className='pill-button admin__delete' onClick={removeChosen}>Delete {photos(chosen.length)}</button>
                </div>
            </dialog>
        </main>
    );
}
