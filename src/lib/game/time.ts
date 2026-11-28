const DAY = 86_400_000;

/** Milliseconds from now to the next 00:00 UTC, when the next puzzle starts (spec section 4, rule 1). */
export function msToNextPuzzle(now: Date): number {
	// Unix time has no leap seconds, so each UTC day is exactly DAY milliseconds.
	return DAY - (now.getTime() % DAY);
}

/** "05:03:09": hours, minutes and seconds, rounded up to the next second. */
export function formatCountdown(ms: number): string {
	const total = Math.max(0, Math.ceil(ms / 1000));
	const parts = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
	return parts.map((n) => String(n).padStart(2, '0')).join(':');
}

/** "28 November 2026" for "2026-11-28". */
export function formatDate(iso: string): string {
	return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	});
}
