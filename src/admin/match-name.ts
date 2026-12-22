// "trips" and "Trips" are the same stack or place to a person, so an existing spelling wins over a new one.
export function matchName(value: string, existing: string[]): string {
    const name = value.replace(/\s+/g, ' ').trim();
    return existing.find((other) => other.toLowerCase() === name.toLowerCase()) ?? name;
}
