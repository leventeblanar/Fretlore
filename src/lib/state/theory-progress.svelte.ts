/** The learner's progress, shared by the sidebar, the home page and the lessons. */
import type { LessonId } from '../lessons.ts';
import {
	PROGRESS_STORAGE_KEY,
	advance,
	parseProgress,
	type LessonStatus,
	type Progress
} from './theory-progress.ts';

let current = $state<Progress>({});
let restored = false;

export const progress = {
	get current(): Progress {
		return current;
	}
};

/** In onMount: the prerendered pages show no progress. */
export function restoreProgress(): void {
	if (restored) return;
	restored = true;
	try {
		current = parseProgress(localStorage.getItem(PROGRESS_STORAGE_KEY));
	} catch {
		// Storage blocked: progress lasts until the page is left.
	}
}

/** Forgets every lesson, as if the course had never been opened. */
export function resetProgress(): void {
	current = {};
	try {
		localStorage.removeItem(PROGRESS_STORAGE_KEY);
	} catch {
		// Storage blocked.
	}
}

export function reach(id: LessonId, status: LessonStatus): void {
	restoreProgress();
	current = advance(current, id, status);
	try {
		localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(current));
	} catch {
		// Storage blocked.
	}
}
