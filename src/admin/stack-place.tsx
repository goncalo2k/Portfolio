import { useState } from 'react';
import { FiArrowLeft, FiArrowRight } from 'react-icons/fi';

/** Moves one photo within its stack: a step at a time, to the front, or to a place typed in. */
export default function StackPlace({ name, index, count, onMove }: {
    name: string;
    index: number;
    count: number;
    /** Called with the index the photo should end up at. */
    onMove: (to: number) => void;
}) {
    const [typed, setTyped] = useState<string | null>(null);

    const commit = () => {
        const to = Math.round(Number(typed));
        if (typed?.trim() && Number.isFinite(to)) onMove(Math.min(Math.max(to, 1), count) - 1);
        setTyped(null);
    };

    return (
        <div className='card__place'>
            <button type='button' className='admin__icon' data-move='back' aria-label={`Move ${name} earlier`} disabled={index === 0}
                onClick={() => onMove(index - 1)}><FiArrowLeft /></button>
            <input type='text' inputMode='numeric' aria-label={`Place of ${name} in the stack, of ${count}`}
                value={typed ?? String(index + 1)}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setTyped(e.target.value)}
                onBlur={commit}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') commit();
                    if (e.key === 'Escape') setTyped(null);
                }} />
            <span className='admin__muted'>of {count}</span>
            <button type='button' className='admin__icon' data-move='on' aria-label={`Move ${name} later`} disabled={index === count - 1}
                onClick={() => onMove(index + 1)}><FiArrowRight /></button>
            {index > 0 && (
                <button type='button' className='admin__link' data-move='first' onClick={() => onMove(0)}>Make first</button>
            )}
        </div>
    );
}
