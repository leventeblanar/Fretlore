/** Small phrases shared by the theory course's text files. */
import type { QuizScale } from '../theory/quiz.ts';

export const semitonesEn = (n: number) => `${n} ${n === 1 ? 'semitone' : 'semitones'}`;

export const scaleEn = (tonic: string, scale: QuizScale) =>
	`${tonic} ${scale === 'major' ? 'major' : 'natural minor'}`;

export const scaleHu = (tonic: string, scale: QuizScale) =>
	scale === 'major' ? `${tonic}-dúr` : `természetes ${tonic}-moll`;

export const ordinalEn = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n] ?? 'th'}`;

/** The Hungarian article before a note: 'az E', 'a G'. */
export const huThe = (note: string) => `${/^[AEF]/.test(note) ? 'az' : 'a'} ${note}`;

/** And before an ordinal up to 12: 'az 5.', 'a 6.'. */
export const huNth = (n: number) => `${n === 1 || n === 5 ? 'az' : 'a'} ${n}.`;
