import { useId } from 'react';

/** A text field that suggests the names already in use. */
export default function SuggestInput({ label, placeholder, value, options, maxLength, disabled, onChange }: {
    label: string;
    placeholder: string;
    value: string;
    options: string[];
    maxLength: number;
    disabled?: boolean;
    onChange: (value: string) => void;
}) {
    const listId = useId();
    return (
        <>
            <input type='text' className='admin__suggest' list={listId} maxLength={maxLength} autoComplete='off' aria-label={label}
                placeholder={placeholder} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
            <datalist id={listId}>{options.map((option) => <option key={option} value={option} />)}</datalist>
        </>
    );
}
