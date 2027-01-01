/** What the theory lessons share in the browser: the URL, the volume and a small note player. */
import { onDestroy, onMount } from 'svelte';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { play, prepare, stopAll } from '../audio/guitar.ts';
import type { LessonId } from '../lessons.ts';
import { reach } from './theory-progress.svelte.ts';
import { restoreTuning, withTuning } from './tuning.svelte.ts';

/** Call while the page is set up: reads the URL once in the browser, then keeps it in step. */
export function startLesson(
	id: LessonId,
	read: (params: Pick<URLSearchParams, 'get'>) => void,
	write: () => URLSearchParams
): void {
	let ready = $state(false);
	onMount(() => {
		restoreTuning(page.url.searchParams);
		read(page.url.searchParams);
		restoreVolume();
		reach(id, 'explored');
		ready = true;
	});
	$effect(() => {
		const query = withTuning(write()).toString();
		if (!ready) return;
		const search = query ? `?${query}` : '';
		if (search === location.search) return;
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- pathname has the base path
		void goto(`${page.url.pathname}${search}`, { shallow: true, replace: true });
	});
}

export const VOLUME_STORAGE_KEY = 'fretnoesis-theory-volume';

/** 0–100; muting keeps the level. */
export const sound = $state({ volume: 80, muted: false });

function restoreVolume(): void {
	try {
		const stored = Number(localStorage.getItem(VOLUME_STORAGE_KEY) ?? NaN);
		if (stored >= 0 && stored <= 100) sound.volume = stored;
	} catch {
		// Storage blocked: the default level.
	}
}

export function setVolume(volume: number): void {
	sound.volume = volume;
	sound.muted = false;
	try {
		localStorage.setItem(VOLUME_STORAGE_KEY, String(volume));
	} catch {
		// Storage blocked.
	}
}

export function setMuted(muted: boolean): void {
	sound.muted = muted;
	if (muted) stopAll();
}

const level = () => (sound.muted ? 0 : (sound.volume / 100) * 0.9);

/** One note now, for a pressed key or fret. */
export function playNote(midi: number): void {
	if (level() > 0) void play(midi, { volume: level() });
}

/** Plays notes one after the other and says which one sounds; stops when the page is left. */
export function createPlayer() {
	let index = $state(-1);
	let timer: ReturnType<typeof setTimeout> | undefined;
	let run = 0;

	function stop(): void {
		run++;
		clearTimeout(timer);
		index = -1;
		stopAll();
	}

	/**
	 * Notes, or chords as arrays, `gap` milliseconds apart. The index moves even when muted,
	 * so the run can be followed by eye.
	 */
	async function start(midis: readonly (number | readonly number[])[], gap = 420): Promise<void> {
		stop();
		const mine = run;
		await prepare(midis.flat());
		if (mine !== run) return;
		const next = (i: number) => {
			const sounds = midis[i];
			if (sounds === undefined) {
				index = -1;
				return;
			}
			index = i;
			for (const midi of [sounds].flat()) playNote(midi);
			timer = setTimeout(() => next(i + 1), gap);
		};
		next(0);
	}

	/** All notes at once. */
	async function together(midis: readonly number[]): Promise<void> {
		stop();
		const mine = run;
		await prepare(midis);
		if (mine === run) for (const midi of midis) playNote(midi);
	}

	onDestroy(() => {
		// Also runs while prerendering, where there is no sound to stop.
		if (typeof window !== 'undefined') stop();
	});

	return {
		get index() {
			return index;
		},
		get playing() {
			return index >= 0;
		},
		start,
		together,
		stop
	};
}
