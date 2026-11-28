/** The most picks for one question: 3, and then the optional 4th (spec section 3.2). */
export const MAX_PICKS = 4;

/** Adds the country to the next free slot. No change when it is already picked or all 4 slots are full. */
export function addPick(picks: readonly string[], code: string): string[] {
	if (picks.includes(code) || picks.length >= MAX_PICKS) return [...picks];
	return [...picks, code];
}

/** Removes the country. The later picks move up one slot. */
export function removePick(picks: readonly string[], code: string): string[] {
	return picks.filter((c) => c !== code);
}

/** A tap on the map: adds the country, or removes it when it is already picked. */
export function togglePick(picks: readonly string[], code: string): string[] {
	return picks.includes(code) ? removePick(picks, code) : addPick(picks, code);
}

/** The number of slots to show: 3, or 4 when slots 1 to 3 are full. */
export function slotCount(picks: readonly string[]): number {
	return picks.length >= 3 ? 4 : 3;
}

/** "Lock in" works when at least 1 slot is full. */
export function canLockIn(picks: readonly string[]): boolean {
	return picks.length >= 1 && picks.length <= MAX_PICKS;
}
