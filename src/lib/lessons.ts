/** The Music Theory Basics course: its lessons in order. Their texts are in i18n/theory.ts. */
export const LESSONS = [
	{ id: 'notes', href: '/theory/notes' },
	{ id: 'intervals', href: '/theory/intervals' },
	{ id: 'scales', href: '/theory/scales' }
] as const;

export type LessonId = (typeof LESSONS)[number]['id'];

/** Announced on the course page, not built yet. */
export const COMING_LESSONS = [
	'degrees',
	'triads',
	'sevenths',
	'arpeggios',
	'keys',
	'playground'
] as const;
