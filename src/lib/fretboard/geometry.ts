/**
 * Fretboard geometry: where every fret, string, inlay and note dot sits in the
 * SVG coordinate system. Pure TypeScript, no Svelte: the layer components only
 * read these numbers.
 *
 * Fret spacing follows real guitar physics. The distance of fret n from the nut,
 * with scale length L, is
 *
 *     d(n) = L * (1 - 2^(-n/12))
 *
 * so the 12th fret sits exactly at L/2. We pick a virtual L so that the last
 * fret (22nd or 24th) lands on the right edge of the board. Because high frets get very narrow,
 * `compression` (0–1) blends the real spacing with even spacing:
 * 0 = real guitar, 1 = all frets equally wide.
 */

export interface GeometryOptions {
	/** Number of frets: 22 and 24 are the common guitars. Default 24. */
	frets?: number;
	/** 0 = real fret spacing, 1 = even spacing. Default 0.3. */
	compression?: number;
	/** Number of strings. Default 6. */
	strings?: number;
	/** SVG viewBox width. Default 1600. */
	width?: number;
	/** SVG viewBox height. Default 320 for six strings, taller with more (same string spacing). */
	height?: number;
}

export interface Rect {
	x: number;
	y: number;
	width: number;
	height: number;
}

export interface StringLine {
	/** 0 = lowest string, drawn at the bottom. */
	index: number;
	y: number;
	/** Stroke width: 1 for the thinnest string, 2.6 for the thickest. */
	gauge: number;
	/** Wound strings get a textured stroke. */
	wound: boolean;
}

export interface Inlay {
	fret: number;
	x: number;
	/** One y for a single dot, two for the double dots at 12 and 24. */
	ys: number[];
}

export interface BoardGeometry {
	width: number;
	height: number;
	frets: number;
	compression: number;
	/** The wood: from the nut to just past the last fret. */
	board: Rect;
	/** x of the nut (fret 0). */
	nutX: number;
	/** x of every fret wire: index 0 is the nut, index n is fret n. */
	fretX: readonly number[];
	strings: readonly StringLine[];
	inlays: readonly Inlay[];
	/** y of the fret number row under the board. */
	labelY: number;
	/** Where a note dot goes: fret 0 is the open string, left of the nut. */
	noteX(fret: number): number;
	/** Middle of the slot between fret n-1 and fret n (inlays, fret numbers). */
	slotCenterX(fret: number): number;
	stringY(string: number): number;
}

/** Fraction of the way between the two frets where the finger, and the note dot, goes. */
export const NOTE_OFFSET = 0.55;

const SINGLE_INLAYS = [3, 5, 7, 9, 15, 17, 19, 21];
const DOUBLE_INLAYS = [12, 24];

const MIN_GAUGE = 1;
const MAX_GAUGE = 2.6;
/** The three treble strings are plain, the rest wound. */
const PLAIN_STRINGS = 3;

// Layout, in viewBox units.
const OPEN_ZONE = 56; // room left of the nut for open-string notes
const BOARD_OVERHANG = 24; // wood past the last fret
const BOARD_TOP = 16;
const LABEL_ROOM = 48; // fret numbers under the board
const STRING_INSET = 0.07; // outer strings sit this far (of board height) from the edge
const SIX_STRING_HEIGHT = 320;

/**
 * Position of fret n as a fraction of the nut–last-fret distance (0 = nut, 1 = last fret).
 */
export function fretRatio(n: number, frets: number, compression: number): number {
	const real = (1 - 2 ** (-n / 12)) / (1 - 2 ** (-frets / 12));
	const even = n / frets;
	return (1 - compression) * real + compression * even;
}

export function createGeometry(options: GeometryOptions = {}): BoardGeometry {
	const { frets = 24, compression = 0.3, strings: stringCount = 6, width = 1600 } = options;
	// Six strings fill 320 units; every further string adds one string spacing.
	const sixBoard = SIX_STRING_HEIGHT - BOARD_TOP - LABEL_ROOM;
	const sixSpacing = (sixBoard * (1 - 2 * STRING_INSET)) / 5;
	const height = options.height ?? SIX_STRING_HEIGHT + Math.max(0, stringCount - 6) * sixSpacing;

	if (!Number.isInteger(frets) || frets < 1 || frets > 36) {
		throw new RangeError(`frets must be an integer between 1 and 36, got ${frets}`);
	}
	if (!(compression >= 0 && compression <= 1)) {
		throw new RangeError(`compression must be between 0 and 1, got ${compression}`);
	}
	if (!Number.isInteger(stringCount) || stringCount < 1) {
		throw new RangeError(`strings must be a positive integer, got ${stringCount}`);
	}

	const nutX = OPEN_ZONE;
	const lastFretX = width - BOARD_OVERHANG;
	const fretX = Array.from(
		{ length: frets + 1 },
		(_, n) => nutX + fretRatio(n, frets, compression) * (lastFretX - nutX)
	);

	const board: Rect = {
		x: nutX,
		y: BOARD_TOP,
		width: width - nutX,
		height: height - BOARD_TOP - LABEL_ROOM
	};

	const inset = board.height * STRING_INSET;
	const top = board.y + inset;
	const bottom = board.y + board.height - inset;
	const spacing = stringCount > 1 ? (bottom - top) / (stringCount - 1) : 0;

	function stringY(string: number): number {
		assertIndex(string, stringCount, 'string');
		// String 0 (low E) is at the bottom, as you look down at the guitar.
		return stringCount > 1 ? bottom - string * spacing : (top + bottom) / 2;
	}

	const strings: StringLine[] = Array.from({ length: stringCount }, (_, index) => {
		const t = stringCount > 1 ? index / (stringCount - 1) : 0;
		return {
			index,
			y: stringY(index),
			gauge: MAX_GAUGE - t * (MAX_GAUGE - MIN_GAUGE),
			wound: index < stringCount - PLAIN_STRINGS
		};
	});

	function x(n: number): number {
		const value = fretX[n];
		if (value === undefined) throw new RangeError(`fret ${n} is not on this board`);
		return value;
	}

	function assertFret(fret: number): void {
		if (!Number.isInteger(fret) || fret < 1 || fret > frets) {
			throw new RangeError(`fret ${fret} is not on this board (1–${frets})`);
		}
	}

	function slotCenterX(fret: number): number {
		assertFret(fret);
		return (x(fret - 1) + x(fret)) / 2;
	}

	function noteX(fret: number): number {
		if (fret === 0) return nutX / 2;
		assertFret(fret);
		return x(fret - 1) + NOTE_OFFSET * (x(fret) - x(fret - 1));
	}

	const middle = board.y + board.height / 2;
	const inlays: Inlay[] = [];
	for (let fret = 1; fret <= frets; fret++) {
		if (SINGLE_INLAYS.includes(fret)) {
			inlays.push({ fret, x: slotCenterX(fret), ys: [middle] });
		} else if (DOUBLE_INLAYS.includes(fret)) {
			// Between two strings, like on a real neck: on a 6-string between the 2nd/3rd and
			// the 4th/5th; with an odd string count the middle is a string, so go half a gap further.
			const offset = (spacing || board.height / 4) * (stringCount % 2 ? 1.5 : 1);
			inlays.push({ fret, x: slotCenterX(fret), ys: [middle - offset, middle + offset] });
		}
	}

	return {
		width,
		height,
		frets,
		compression,
		board,
		nutX,
		fretX,
		strings,
		inlays,
		labelY: board.y + board.height + LABEL_ROOM / 2,
		noteX,
		slotCenterX,
		stringY
	};
}

function assertIndex(i: number, count: number, what: string): void {
	if (!Number.isInteger(i) || i < 0 || i >= count) {
		throw new RangeError(`${what} ${i} is out of range`);
	}
}
