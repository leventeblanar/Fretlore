/** How far the learner got in each theory lesson, kept in localStorage. No scores, nothing locked. */
import { LESSONS, type LessonId } from '../lessons.ts';

export const PROGRESS_STORAGE_KEY = 'fretnoesis-theory-progress';

/** A lesson that is not in the record has not been started. */
export type LessonStatus = 'explored' | 'completed';
export type Progress = Partial<Record<LessonId, LessonStatus>>;

export function parseProgress(raw: string | null): Progress {
	let data: unknown;
	try {
		data = JSON.parse(raw ?? '{}');
	} catch {
		return {};
	}
	if (typeof data !== 'object' || data === null) return {};
	const stored = data as Record<string, unknown>;
	const progress: Progress = {};
	for (const { id } of LESSONS) {
		const status = stored[id];
		if (status === 'explored' || status === 'completed') progress[id] = status;
	}
	return progress;
}

/** Opening a completed lesson again does not undo it. */
export function advance(progress: Progress, id: LessonId, status: LessonStatus): Progress {
	return progress[id] === 'completed' ? progress : { ...progress, [id]: status };
}

/** The first lesson not completed yet; the first one again when all are. */
export function nextLesson(progress: Progress): (typeof LESSONS)[number] {
	return LESSONS.find((l) => progress[l.id] !== 'completed') ?? LESSONS[0];
}
