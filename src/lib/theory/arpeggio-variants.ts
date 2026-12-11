import type { FretPos } from './notes.ts';
import type { Position } from './positions.ts';

/** A note of a variant: a string and a fret counted from the position's starting fret. */
export interface VariantNote {
	string: number;
	offset: number;
}

/**
 * Another way through an arpeggio position, recorded by hand. Stored relative to
 * the position's starting fret, so one recorded in C major works in every key.
 */
export interface ArpeggioVariant {
	/** Chord quality id: 'maj', 'm7'. */
	quality: string;
	/** Position id it belongs to: '1' = from the root … */
	position: string;
	/** Shown on the switch: 'v1', 'Sweep'. */
	name: string;
	/** Optional remark shown under the switch. */
	note?: string;
	/** In playing order, low to high. */
	route: VariantNote[];
}

/** The variants recorded for one quality and position, in the stored order. */
export function variantsFor(
	all: readonly ArpeggioVariant[],
	quality: string,
	position: string
): ArpeggioVariant[] {
	return all.filter((v) => v.quality === quality && v.position === position);
}

/**
 * The variant laid on a position: its notes in playing order and the frets it spans.
 * Where it would need a fret below the nut, the whole shape moves up an octave.
 */
export function applyVariant(variant: ArpeggioVariant, position: Position): Position {
	let notes = variant.route.map((n) => ({ string: n.string, fret: position.minFret + n.offset }));
	if (notes.some((n) => n.fret < 0)) notes = notes.map((n) => ({ ...n, fret: n.fret + 12 }));
	const frets = notes.map((n) => n.fret);
	return {
		id: `${position.id}-${variant.name}`,
		label: `${position.label} · ${variant.name}`,
		minFret: Math.min(...frets),
		maxFret: Math.max(...frets),
		notes
	};
}

/** Record notes on the board as a variant route of `position`. */
export function toVariantRoute(notes: readonly FretPos[], position: Position): VariantNote[] {
	return notes.map((n) => ({ string: n.string, offset: n.fret - position.minFret }));
}

/** Keep only well-formed variants from untyped data (the JSON file). */
export function parseVariants(data: unknown): ArpeggioVariant[] {
	if (!Array.isArray(data)) return [];
	return data.flatMap((raw: unknown) => {
		if (typeof raw !== 'object' || raw === null) return [];
		const v = raw as Record<string, unknown>;
		const route = Array.isArray(v.route) ? (v.route as unknown[]) : [];
		const notes = route.flatMap((n: unknown) => {
			const { string, offset } = (n ?? {}) as Record<string, unknown>;
			return Number.isInteger(string) && Number.isInteger(offset)
				? [{ string: string as number, offset: offset as number }]
				: [];
		});
		if (
			typeof v.quality !== 'string' ||
			typeof v.position !== 'string' ||
			typeof v.name !== 'string' ||
			notes.length < 2 ||
			notes.length !== route.length
		)
			return [];
		return [
			{
				quality: v.quality,
				position: v.position,
				name: v.name,
				...(typeof v.note === 'string' && v.note ? { note: v.note } : {}),
				route: notes
			}
		];
	});
}
