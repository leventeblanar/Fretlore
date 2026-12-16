/**
 * Dot-matrix lettering for the intro: the six strings are the rows, the frets the columns,
 * and a fretted note is a lit pixel. Pure TypeScript, no Svelte.
 */

/** Glyphs six rows tall, top row = high E string. '#' is a dot. */
const GLYPHS: Record<string, readonly string[]> = {
	F: ['###', '#..', '##.', '#..', '#..', '#..'],
	R: ['##.', '#.#', '#.#', '##.', '#.#', '#.#'],
	E: ['###', '#..', '##.', '#..', '#..', '###'],
	T: ['###', '.#.', '.#.', '.#.', '.#.', '.#.'],
	N: ['#..#', '##.#', '##.#', '#.##', '#.##', '#..#'],
	O: ['.#.', '#.#', '#.#', '#.#', '#.#', '.#.'],
	S: ['.##', '#..', '.#.', '..#', '..#', '##.'],
	I: ['#', '#', '#', '#', '#', '#']
};

const ROWS = 6;

export interface IntroDot {
	/** 0 = low E (bottom), 5 = high E (top), as in the fretboard geometry. */
	string: number;
	fret: number;
	/** Row from the top (0–5), for the small top-to-bottom stagger inside a column. */
	row: number;
	/** When the dot lights up, counted in columns from the start of the animation. */
	step: number;
}

function glyph(char: string): readonly string[] {
	const g = GLYPHS[char.toUpperCase()];
	if (!g) throw new RangeError(`no intro glyph for "${char}"`);
	return g;
}

/** Width of a word in columns, one empty column between letters. */
export function wordWidth(word: string): number {
	const letters = [...word].map((c) => glyph(c)[0]?.length ?? 0);
	return letters.reduce((a, b) => a + b, 0) + Math.max(0, letters.length - 1);
}

/**
 * Dots of one word, centered on frets 1..frets. Columns light up left to right,
 * `firstStep` is the step of the word's first column.
 */
export function layoutWord(word: string, frets: number, firstStep = 0): IntroDot[] {
	const width = wordWidth(word);
	if (width > frets) throw new RangeError(`"${word}" needs ${width} frets, the board has ${frets}`);
	const start = 1 + Math.floor((frets - width) / 2);
	const dots: IntroDot[] = [];
	let col = 0;
	for (const char of word) {
		const g = glyph(char);
		const w = g[0]?.length ?? 0;
		for (let x = 0; x < w; x++) {
			for (let row = 0; row < ROWS; row++) {
				if (g[row]?.[x] !== '#') continue;
				dots.push({
					string: ROWS - 1 - row,
					fret: start + col + x,
					row,
					step: firstStep + col + x
				});
			}
		}
		col += w + 1;
	}
	return dots;
}

/**
 * The words written one after the other, each centered on the board, with `pause`
 * empty steps between them. Returns the dots and the total number of steps.
 */
export function writeWords(
	words: readonly string[],
	frets: number,
	pause: number
): { dots: IntroDot[]; steps: number } {
	const dots: IntroDot[] = [];
	let step = 0;
	for (const word of words) {
		dots.push(...layoutWord(word, frets, step));
		step += wordWidth(word) + pause;
	}
	return { dots, steps: Math.max(0, step - pause) };
}
