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

/** A quarter turn clockwise from where the photo is now. */
const turned = (image: AdminImage) => (image.rotation + 90) % 360;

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

    const change = async (changes: Parameters<typeof updateImage>[1]) => {
        setSaving(true);
        setError('');
        try {
            onChange(await updateImage(image.id, changes));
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
                        <button type='button' className='admin__link' disabled={saving} onClick={() => change({ hidden: !image.hidden })}>
                            {image.hidden ? 'Show on site' : 'Hide'}
                        </button>
                        <button type='button' className='admin__link' disabled={saving} onClick={() => change({ rotation: turned(image) })}>Rotate</button>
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

type Visibility = 'all' | 'shown' | 'hidden';
const VISIBILITY_CHOICES: [Visibility, string][] = [['all', 'All'], ['shown', 'Shown'], ['hidden', 'Hidden']];

// Stack names are free text, so a filter on one is stored as "=name" and cannot clash with these two.
const ANY_STACK = 'any';
const NO_STACK = 'none';
const STACK_CHOICES: Record<string, string> = { [ANY_STACK]: 'All', [NO_STACK]: 'No stack' };

export default function Admin() {
    const [images, setImages] = useState<AdminImage[] | null>(null);
    const [error, setError] = useState('');
    const [query, setQuery] = useState('');
    const [visibility, setVisibility] = useState<Visibility>('all');
    const [chosenStack, setChosenStackFilter] = useState(ANY_STACK);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [progress, setProgress] = useState<{ verb: string; done: number; total: number } | null>(null);
    const [batchError, setBatchError] = useState('');
    const [stackName, setStackName] = useState('');
    const dialog = useRef<HTMLDialogElement>(null);
    const stackDialog = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        listImages().then(setImages).catch((e) => setError(messageOf(e)));
    }, []);

    const stacks = [...new Set((images ?? []).flatMap((image) => image.stack ?? []))].sort((a, b) => a.localeCompare(b));
    // A stack goes away with its last photo, and a filter on it would then hide everything.
    const stackFilter = chosenStack in STACK_CHOICES || stacks.includes(chosenStack.slice(1)) ? chosenStack : ANY_STACK;

    const needle = query.trim().toLowerCase();
    const found = (images ?? []).filter((image) =>
        `${image.name} ${image.description} ${image.stack ?? ''}`.toLowerCase().includes(needle));
    const inVisibility = (image: AdminImage, value: Visibility) => value === 'all' || image.hidden === (value === 'hidden');
    const inStack = (image: AdminImage, value: string) =>
        value === ANY_STACK || (value === NO_STACK ? !image.stack : image.stack === value.slice(1));
    const shown = found.filter((image) => inVisibility(image, visibility) && inStack(image, stackFilter));
    const filtered = needle !== '' || visibility !== 'all' || stackFilter !== ANY_STACK;
    // Each count is what choosing that option would show, given the search and the other filter.
    const countVisibility = (value: Visibility) => found.filter((image) => inVisibility(image, value) && inStack(image, stackFilter)).length;
    const countStack = (value: string) => found.filter((image) => inVisibility(image, visibility) && inStack(image, value)).length;

    const allShownSelected = shown.length > 0 && shown.every((image) => selected.has(image.id));
    // Only photos on screen: one can drop out of a filter while it is selected.
    const chosen = shown.filter((image) => selected.has(image.id));

    const toggle = (ids: string[], on: boolean) => setSelected((current) => {
        const next = new Set(current);
        ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
        return next;
    });

    // Changing what is listed clears the selection, so a delete never includes photos that are out of sight.
    const search = (value: string) => { setQuery(value); setSelected(new Set()); };
    const filterVisibility = (value: Visibility) => { setVisibility(value); setSelected(new Set()); };
    const filterStack = (value: string) => { setChosenStackFilter(value); setSelected(new Set()); };
    const clearFilters = () => { search(''); setVisibility('all'); setChosenStackFilter(ANY_STACK); };

    const replace = (next: AdminImage) =>
        setImages((all) => all && all.map((other) => (other.id === next.id ? next : other)));

    // One request at a time, so a failure leaves exactly the photos that still need the change selected.
    const forEachOf = async (targets: AdminImage[], verb: string, action: (image: AdminImage) => Promise<void>, keepSelected = false) => {
        setBatchError('');
        let failed = 0;
        let reason = '';
        for (const [i, image] of targets.entries()) {
            setProgress({ verb, done: i, total: targets.length });
            try {
                await action(image);
                if (!keepSelected) toggle([image.id], false);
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

    // They stay selected, so the same photos can take another turn.
    const rotateChosen = () =>
        void forEachOf(chosen, 'Rotating', async (image) => {
            replace(await updateImage(image.id, { rotation: turned(image) }));
        }, true);

    const setChosenHidden = (hidden: boolean) =>
        void forEachOf(chosen, hidden ? 'Hiding' : 'Showing', async (image) => {
            if (image.hidden !== hidden) replace(await updateImage(image.id, { hidden }));
        });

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

    const hiddenCount = shown.filter((image) => image.hidden).length;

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

                    <div className='admin__filters'>
                        <input type='search' placeholder='Search by name, description or stack' aria-label='Search photos'
                            value={query} disabled={progress !== null} onChange={(e) => search(e.target.value)} />
                        <label>
                            Show
                            <select value={visibility} disabled={progress !== null}
                                onChange={(e) => filterVisibility(e.target.value as Visibility)}>
                                {VISIBILITY_CHOICES.map(([value, label]) => (
                                    <option key={value} value={value}>{label} ({countVisibility(value)})</option>
                                ))}
                            </select>
                        </label>
                        <label>
                            Stack
                            <select value={stackFilter} disabled={progress !== null} onChange={(e) => filterStack(e.target.value)}>
                                {Object.entries(STACK_CHOICES).map(([value, label]) => (
                                    <option key={value} value={value}>{label} ({countStack(value)})</option>
                                ))}
                                {stacks.map((stack) => (
                                    <option key={stack} value={`=${stack}`}>{stack} ({countStack(`=${stack}`)})</option>
                                ))}
                            </select>
                        </label>
                    </div>

                    <div className='admin__toolbar'>
                        <label className='admin__all'>
                            <input type='checkbox' checked={allShownSelected} disabled={shown.length === 0 || progress !== null}
                                onChange={(e) => toggle(shown.map((image) => image.id), e.target.checked)} />
                            Select all
                        </label>
                        <span className='admin__muted' aria-live='polite'>
                            {progress
                                ? `${progress.verb} ${progress.done + 1} of ${progress.total}`
                                : chosen.length > 0 ? `${chosen.length} of ${shown.length} selected` : `${photos(shown.length)}${hiddenCount > 0 && visibility === 'all' ? `, ${hiddenCount} hidden` : ''}`}
                        </span>
                        <button type='button' className='admin__link' disabled={chosen.length === 0 || progress !== null}
                            onClick={openStackDialog}>
                            Stack
                        </button>
                        <button type='button' className='admin__link' disabled={chosen.length === 0 || progress !== null}
                            onClick={rotateChosen}>
                            Rotate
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
                        ? (
                            <p className='admin__muted'>
                                {filtered ? 'No photos match these filters. ' : 'There are no photos yet.'}
                                {filtered && <button type='button' className='admin__link' onClick={clearFilters}>Clear filters</button>}
                            </p>
                        )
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
