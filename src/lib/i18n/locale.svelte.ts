import { DEFAULT_LOCALE, MESSAGES, isLocale, type Locale, type Messages } from './messages.ts';

/** Where the chosen language is remembered; src/app.html reads it too. */
export const LOCALE_STORAGE_KEY = 'fretnoesis-locale';

// The prerendered pages are in the default language; the browser switches after hydration.
let current = $state<Locale>(DEFAULT_LOCALE);

export const locale = {
	get current(): Locale {
		return current;
	}
};

/** The UI text in the current language. Reading it in a template or $derived keeps it in step. */
export function t(): Messages {
	return MESSAGES[current];
}

export function setLocale(next: Locale, remember = true): void {
	current = next;
	document.documentElement.lang = next;
	if (!remember) return;
	try {
		localStorage.setItem(LOCALE_STORAGE_KEY, next);
	} catch {
		// Storage blocked: the choice lasts until the page is left.
	}
}

/**
 * Switch to the remembered language, in the browser after hydration. src/app.html hides
 * the page meanwhile (html[data-locale-pending]) when that is not the default.
 */
export function restoreLocale(): void {
	let stored: string | null = null;
	try {
		stored = localStorage.getItem(LOCALE_STORAGE_KEY);
	} catch {
		// Storage blocked: stay with the default.
	}
	if (isLocale(stored)) setLocale(stored, false);
	delete document.documentElement.dataset.localePending;
}
