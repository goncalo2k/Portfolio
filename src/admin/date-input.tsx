import { useState } from 'react';
import { MONTHS } from '../utils/photo-details';

const isYear = (year: string) => /^[12]\d{3}$/.test(year);
const daysIn = (year: string, month: string) => new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate();

/** A date that may stop at the year or the month: "", "2019", "2019-06" or "2019-06-14". */
export default function DateInput({ initial, placeholder = 'Year', disabled, onChange }: {
    initial: string;
    /** Shown in the empty year field. */
    placeholder?: string;
    disabled?: boolean;
    /** Called with null while the year is only partly typed. */
    onChange: (value: string | null) => void;
}) {
    const [parts, setParts] = useState(() => {
        const [year = '', month = '', day = ''] = initial.split('-');
        return { year, month, day };
    });
    const { year, month, day } = parts;

    const change = (changed: Partial<typeof parts>) => {
        const next = { ...parts, ...changed };
        if (!next.month) next.day = '';
        // 31 January turned into February becomes its last day.
        if (next.day && isYear(next.year)) next.day = String(Math.min(Number(next.day), daysIn(next.year, next.month))).padStart(2, '0');
        setParts(next);
        if (!next.year) onChange('');
        else onChange(isYear(next.year) ? [next.year, next.month, next.day].filter(Boolean).join('-') : null);
    };

    return (
        <div className='date-input' role='group' aria-label='Date taken'>
            <input type='text' inputMode='numeric' maxLength={4} aria-label='Year' placeholder={placeholder} value={year} disabled={disabled}
                onChange={(e) => change({ year: e.target.value.replace(/\D/g, '') })} />
            <select aria-label='Month' value={month} disabled={disabled || !isYear(year)} onChange={(e) => change({ month: e.target.value })}>
                <option value=''>Month</option>
                {MONTHS.map((name, i) => <option key={name} value={String(i + 1).padStart(2, '0')}>{name}</option>)}
            </select>
            <select aria-label='Day' value={day} disabled={disabled || !isYear(year) || !month} onChange={(e) => change({ day: e.target.value })}>
                <option value=''>Day</option>
                {Array.from({ length: month && isYear(year) ? daysIn(year, month) : 31 }, (_, i) => (
                    <option key={i} value={String(i + 1).padStart(2, '0')}>{i + 1}</option>
                ))}
            </select>
        </div>
    );
}
