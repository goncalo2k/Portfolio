import { useId } from 'react';

/** A name field that suggests the stacks that already exist. */
export default function StackInput({ label, placeholder, value, stacks, disabled, onChange }: {
    label: string;
    placeholder: string;
    value: string;
    stacks: string[];
    disabled?: boolean;
    onChange: (value: string) => void;
}) {
    const listId = useId();
    return (
        <>
            <input type='text' className='admin__stack-input' list={listId} maxLength={60} autoComplete='off' aria-label={label}
                placeholder={placeholder} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
            <datalist id={listId}>{stacks.map((stack) => <option key={stack} value={stack} />)}</datalist>
        </>
    );
}
