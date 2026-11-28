/** The sessionStorage key that keeps debug mode on in this browser tab. */
export const DEBUG_KEY = 'wunderlost-debug';

/** `?debug` turns debug mode on, and `?debug=off` turns it off. With no parameter, the stored value stays. */
export function readDebug(search: string, stored: boolean): boolean {
	const value = new URLSearchParams(search).get('debug');
	return value === null ? stored : value !== 'off';
}
