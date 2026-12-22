import { useEffect, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { flushSync } from 'react-dom';
import { FiLayers } from 'react-icons/fi';
import { deleteImage, listImages, messageOf, orderStack, updateImage } from './api';
import type { AdminImage, ImageChanges } from './api';
import { formatDetails } from '../utils/photo-details';
import DateInput from './date-input';
import DetailsDialog from './details-dialog';
import { inStackOrder } from '../utils/stack-order';
import { matchName } from './match-name';
import SuggestInput from './suggest-input';
import StackPlace from './stack-place';
import Uploader from './uploader';
import './admin.scss';

const formatDate = (value?: string) => {
    const date = value ? new Date(`${value.replace(' ', 'T')}Z`) : new Date();
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(undefined, { dateStyle: 'medium' });
};

const photos = (count: number) => `${count} ${count === 1 ? 'photo' : 'photos'}`;

// A type of its own, so files and text dragged over the list are left alone.
const DRAG_TYPE = 'application/x-stack-photo';

/** What is being edited on a card. The date is null while its year is only partly typed. */
type Draft = { description: string; takenOn: string | null; location: string };

function changesIn(draft: Draft, image: AdminImage, locations: string[]): ImageChanges {
    const description = draft.description.trim();
    const location = matchName(draft.location, locations);
    return {
        ...(description && description !== image.description && { description }),
        ...(draft.takenOn !== null && draft.takenOn !== (image.takenOn ?? '') && { takenOn: draft.takenOn || null }),
        ...(location !== (image.location ?? '') && { location: location || null }),
    };
}

/** A quarter turn clockwise from where the photo is now. */
const turned = (image: AdminImage) => (image.rotation + 90) % 360;

function Card({ image, selected, place, locations, onSelect, onChange }: {
    image: AdminImage;
    /** Places already in use, offered while typing. */
    locations: string[];
    selected: boolean;
    /** Set while the list shows a single stack, which is when its order can be changed. */
    place?: { index: number; count: number; isCover: boolean; onMove: (to: number) => void; onDropOn: (draggedId: string, after: boolean) => void };
    onSelect: () => void;
    onChange: (image: AdminImage) => void;
}) {
    const [draft, setDraft] = useState<Draft | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);
    const [dropSide, setDropSide] = useState<'before' | 'after' | null>(null);

    const change = async (changes: ImageChanges) => {
        setSaving(true);
        setError('');
        try {
            onChange(await updateImage(image.id, changes));
            return true;
        } catch (e) {
            setError(messageOf(e));
            return false;
        } finally {
            setSaving(false);
        }
    };

    const edits = draft ? changesIn(draft, image, locations) : {};
    // A description can be left blank only where there was none, because the gallery cannot empty one.
    const canSave = draft !== null && draft.takenOn !== null && (draft.description.trim() !== '' || !image.description);

    const save = async () => {
        if (Object.keys(edits).length === 0 || await change(edits)) setDraft(null);
    };

    const copy = async () => {
        await navigator.clipboard.writeText(new URL(image.src, window.location.href).href);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    const sideOf = (e: DragEvent<HTMLElement>) => {
        const box = e.currentTarget.getBoundingClientRect();
        return e.clientX > box.left + box.width / 2 ? 'after' : 'before';
    };
    const onDragStart = (e: DragEvent<HTMLElement>) => {
        e.dataTransfer.setData(DRAG_TYPE, image.id);
        e.dataTransfer.effectAllowed = 'move';
    };
    const dropping = place && {
        onDragOver: (e: DragEvent<HTMLElement>) => {
            if (!e.dataTransfer.types.includes(DRAG_TYPE)) return;
            e.preventDefault();
            setDropSide(sideOf(e));
        },
        onDragLeave: (e: DragEvent<HTMLElement>) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropSide(null);
        },
        onDrop: (e: DragEvent<HTMLElement>) => {
            const id = e.dataTransfer.getData(DRAG_TYPE);
            setDropSide(null);
            if (!id) return;
            e.preventDefault();
            place.onDropOn(id, sideOf(e) === 'after');
        },
    };

    return (
        <li id={`photo-${image.id}`} {...dropping}
            className={`card${selected ? ' card--selected' : ''}${image.hidden ? ' card--hidden' : ''}${place ? ' card--movable' : ''}${dropSide ? ` card--drop-${dropSide}` : ''}`}>
            <label className='card__photo' draggable={Boolean(place)} onDragStart={onDragStart}>
                <img draggable={false} src={image.src} alt={image.description} loading='lazy' decoding='async' />
                <input type='checkbox' checked={selected} onChange={onSelect} aria-label={`Select ${image.name}`} />
                {image.hidden ? <span className='card__badge'>Hidden</span> : place?.isCover && <span className='card__badge'>Cover</span>}
            </label>
            {place && <StackPlace name={image.name} index={place.index} count={place.count} onMove={place.onMove} />}
            {draft === null ? (
                <p className='card__description'>{image.description || <span className='admin__muted'>No description</span>}</p>
            ) : (
                <textarea rows={4} maxLength={1000} autoFocus aria-label={`Description of ${image.name}`}
                    value={draft.description} disabled={saving} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
            )}
            {draft ? (
                <div className='admin__fields'>
                    <DateInput initial={image.takenOn ?? ''} disabled={saving} onChange={(takenOn) => setDraft({ ...draft, takenOn })} />
                    <SuggestInput label={`Location of ${image.name}`} placeholder='Place, such as Lisbon' value={draft.location}
                        options={locations} maxLength={80} disabled={saving} onChange={(location) => setDraft({ ...draft, location })} />
                </div>
            ) : formatDetails(image) && <p className='card__details'>{formatDetails(image)}</p>}
            {error && <span className='admin__error' role='alert'>{error}</span>}
            {image.stack && <p className='card__stack'><FiLayers aria-hidden /> {image.stack}</p>}
            <p className='card__meta'>
                <span title={image.name}>{image.name}</span>
                <span>Added {formatDate(image.createdAt)}</span>
            </p>
            <div className='card__actions'>
                {draft === null ? (
                    <>
                        <button type='button' className='admin__link' onClick={() => setDraft({ description: image.description, takenOn: image.takenOn ?? '', location: image.location ?? '' })}>Edit</button>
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
                        <button type='button' className='admin__link' disabled={saving || !canSave} onClick={save}>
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
    const [editingDetails, setEditingDetails] = useState(false);
    const [orderState, setOrderState] = useState<'saving' | 'saved' | null>(null);
    const saving = useRef<Promise<void>>(Promise.resolve());
    const dialog = useRef<HTMLDialogElement>(null);
    const stackDialog = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        // A second, slower answer must not undo edits made since the first one.
        let current = true;
        listImages().then((all) => { if (current) setImages(all); }).catch((e) => { if (current) setError(messageOf(e)); });
        return () => { current = false; };
    }, []);

    const stacks = [...new Set((images ?? []).flatMap((image) => image.stack ?? []))].sort((a, b) => a.localeCompare(b));
    // A stack goes away with its last photo, and a filter on it would then hide everything.
    const stackFilter = chosenStack in STACK_CHOICES || stacks.includes(chosenStack.slice(1)) ? chosenStack : ANY_STACK;

    const needle = query.trim().toLowerCase();
    const found = (images ?? []).filter((image) =>
        `${image.name} ${image.description} ${image.stack ?? ''} ${formatDetails(image)}`.toLowerCase().includes(needle));
    const inVisibility = (image: AdminImage, value: Visibility) => value === 'all' || image.hidden === (value === 'hidden');
    const inStack = (image: AdminImage, value: string) =>
        value === ANY_STACK || (value === NO_STACK ? !image.stack : image.stack === value.slice(1));
    const listed = found.filter((image) => inVisibility(image, visibility) && inStack(image, stackFilter));
    const openStack = stackFilter in STACK_CHOICES ? null : stackFilter.slice(1);
    const stackOrder = openStack === null ? [] : inStackOrder((images ?? []).filter((image) => image.stack === openStack));
    const shown = openStack === null ? listed : stackOrder.filter((image) => listed.includes(image));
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
    const filterStack = (value: string) => { setChosenStackFilter(value); setOrderState(null); setSelected(new Set()); };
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

    const locations = [...new Set((images ?? []).flatMap((image) => image.location ?? []))].sort((a, b) => a.localeCompare(b));

    const setChosenDetails = (changes: ImageChanges) => {
        setEditingDetails(false);
        void forEachOf(chosen, 'Saving', async (image) => replace(await updateImage(image.id, changes)), true);
    };

    // Every save carries the whole order and waits for the one before, so quick moves end on the last one made.
    const saveOrder = (stack: string, ids: string[]) => {
        const places = new Map(ids.map((id, i) => [id, i]));
        setImages((all) => all && all.map((image) => (places.has(image.id) ? { ...image, stackPosition: places.get(image.id) } : image)));
        setBatchError('');
        setOrderState('saving');
        const save = saving.current.then(() => orderStack(stack, ids)).then(
            () => { if (saving.current === save) setOrderState('saved'); },
            async (e) => {
                setOrderState(null);
                setBatchError(`The order was not saved. ${messageOf(e)}`);
                await listImages().then(setImages).catch(() => undefined);
            },
        );
        saving.current = save;
        return save;
    };

    const move = (id: string, to: number) => {
        const ids = stackOrder.map((image) => image.id);
        const from = ids.indexOf(id);
        if (openStack === null || from < 0 || from === to) return;
        ids.splice(to, 0, ...ids.splice(from, 1));

        // Moving a card in the page takes the focus off its button, so put it back for the next press.
        const control = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.move : undefined;
        flushSync(() => void saveOrder(openStack, ids));
        const card = document.getElementById(`photo-${id}`);
        const button = card?.querySelector<HTMLButtonElement>(`[data-move='${control}']:not(:disabled)`) ?? null;
        if (control === 'back' || control === 'on') (button ?? card?.querySelector<HTMLElement>('.card__place button:not(:disabled)'))?.focus();
    };

    // Dropping counts from the photo it lands beside, so it also works while hidden ones are filtered out.
    const dropOn = (targetId: string, draggedId: string, after: boolean) => {
        const rest = stackOrder.map((image) => image.id).filter((id) => id !== draggedId);
        if (draggedId !== targetId) move(draggedId, rest.indexOf(targetId) + (after ? 1 : 0));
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
        // A whole stack given a new name keeps its order, which changing stacks would otherwise clear.
        const renamed = stack !== null && openStack !== null && !stacks.includes(stack) && chosen.length === stackOrder.length;
        const ids = chosen.map((image) => image.id);
        void forEachOf(chosen, stack ? 'Stacking' : 'Unstacking', async (image) => {
            if ((image.stack ?? null) !== stack) replace(await updateImage(image.id, { stack }));
        }).then(() => (renamed ? saveOrder(stack, ids) : undefined));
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
                        <input type='search' placeholder='Search by description, stack, place or date' aria-label='Search photos'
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
                            onClick={() => setEditingDetails(true)}>
                            Date and place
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
                    {openStack !== null && shown.length > 1 && (
                        <p className='admin__muted admin__hint'>
                            The first photo is the cover. Drag photos to reorder them, or use the arrows and numbers.
                            <span aria-live='polite'>{orderState === 'saving' ? ' Saving the order.' : orderState === 'saved' ? ' Order saved.' : ''}</span>
                        </p>
                    )}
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
                                    <Card key={image.id} image={image} locations={locations} selected={selected.has(image.id)}
                                        place={openStack === null || progress !== null ? undefined : {
                                            index: stackOrder.indexOf(image),
                                            count: stackOrder.length,
                                            isCover: image === stackOrder.find((other) => !other.hidden),
                                            onMove: (to) => move(image.id, to),
                                            onDropOn: (draggedId, after) => dropOn(image.id, draggedId, after),
                                        }}
                                        onSelect={() => progress === null && toggle([image.id], !selected.has(image.id))}
                                        onChange={replace} />
                                ))}
                            </ul>
                        )}
                </>
            )}

            {editingDetails && (
                <DetailsDialog images={chosen} title={`Date and place of ${photos(chosen.length)}`} locations={locations}
                    onSave={setChosenDetails} onClose={() => setEditingDetails(false)} />
            )}

            <dialog ref={stackDialog} className='admin__dialog' aria-labelledby='stack-title'>
                <form onSubmit={(e) => { e.preventDefault(); if (stackName.trim()) setChosenStack(matchName(stackName, stacks)); }}>
                    <h2 id='stack-title'>Put {photos(chosen.length)} in a stack</h2>
                    <p>Choose a stack or type a new name. A photo can be in one stack at a time.</p>
                    <SuggestInput label='Stack name' placeholder='Landscapes and trips' value={stackName} options={stacks} maxLength={60} onChange={setStackName} />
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
