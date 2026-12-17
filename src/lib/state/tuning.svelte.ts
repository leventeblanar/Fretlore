/**
 * The guitar's tuning, shared by every page. It travels in the URL (?tuning=B1-E2-A2-D3-G3-B3-E4,
 * left out for standard tuning) so a link shows the same neck, and is remembered in
 * localStorage so the other pages open with it too.
 */
import { STANDARD, formatTuning, parseTuning, sameTuning, type Tuning } from '../theory/tuning.ts';

export const TUNING_STORAGE_KEY = 'fretnoesis-tuning';
export const TUNING_PARAM = 'tuning';

// Prerendered pages show standard tuning; the browser switches in onMount.
let current = $state<Tuning>(STANDARD);

export const tuning = {
	get current(): Tuning {
		return current;
	}
};

export function setTuning(next: Tuning): void {
	current = next;
	try {
		if (sameTuning(next, STANDARD)) localStorage.removeItem(TUNING_STORAGE_KEY);
		else localStorage.setItem(TUNING_STORAGE_KEY, formatTuning(next));
	} catch {
		// Storage blocked: the tuning lasts until the page is left.
	}
}

/** In onMount: the tuning in the URL wins, then the remembered one, then standard. */
export function restoreTuning(params: Pick<URLSearchParams, 'get'>): void {
	const fromUrl = parseTuning(params.get(TUNING_PARAM));
	if (fromUrl) {
		setTuning(fromUrl);
		return;
	}
	let stored: string | null = null;
	try {
		stored = localStorage.getItem(TUNING_STORAGE_KEY);
	} catch {
		// Storage blocked: standard tuning.
	}
	current = parseTuning(stored) ?? STANDARD;
}

/** Adds the tuning to a page's query (nothing for standard tuning). */
export function withTuning(params: URLSearchParams): URLSearchParams {
	if (!sameTuning(current, STANDARD)) params.set(TUNING_PARAM, formatTuning(current));
	return params;
}
