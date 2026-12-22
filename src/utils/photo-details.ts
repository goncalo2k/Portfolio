type Detailed = { takenOn?: string; location?: string };

export const MONTHS = Array.from({ length: 12 }, (_, i) =>
    new Date(Date.UTC(2000, i)).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }));

/** "2019", "June 2019" or "14 June 2019", as exactly as the date is known. */
export function formatTakenOn(takenOn: string): string {
    const [year, month, day] = takenOn.split('-');
    return [day && Number(day), month && MONTHS[Number(month) - 1], year].filter(Boolean).join(' ');
}

/** "Lisbon, June 2019", or whichever of the two is set. Empty when neither is. */
export const formatDetails = ({ takenOn, location }: Detailed) =>
    [location, takenOn && formatTakenOn(takenOn)].filter(Boolean).join(', ');
