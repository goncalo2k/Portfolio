// "trips" and "Trips" are the same stack to a person, so an existing spelling wins over a new one.
export function matchStack(value: string, stacks: string[]): string {
    const name = value.replace(/\s+/g, ' ').trim();
    return stacks.find((stack) => stack.toLowerCase() === name.toLowerCase()) ?? name;
}
