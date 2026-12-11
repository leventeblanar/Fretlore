import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';

// The home page has no content of its own yet: send visitors to the scales page.
export function load() {
	redirect(307, resolve('/scales'));
}
