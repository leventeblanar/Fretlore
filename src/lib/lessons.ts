/** The Music Theory Basics course: its lessons in order. Their texts are in i18n/theory.ts. */
export const LESSONS = [
	{ id: 'notes', href: '/theory/notes' },
	{ id: 'intervals', href: '/theory/intervals' },
	{ id: 'scales', href: '/theory/scales' },
	{ id: 'degrees', href: '/theory/degrees' },
	{ id: 'triads', href: '/theory/triads' },
	{ id: 'sevenths', href: '/theory/sevenths' },
	{ id: 'arpeggios', href: '/theory/arpeggios' },
	{ id: 'keys', href: '/theory/keys' },
	{ id: 'playground', href: '/theory/playground' }
] as const;

export type LessonId = (typeof LESSONS)[number]['id'];
