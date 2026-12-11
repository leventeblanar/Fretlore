import { describe, expect, it } from 'vitest';
import { createGeometry, fretRatio, NOTE_OFFSET } from './geometry';

function gaps(xs: readonly number[]): number[] {
	return xs.slice(1).map((x, i) => x - (xs[i] ?? 0));
}

describe('fretRatio', () => {
	it('puts the nut at 0 and the last fret at 1 for any compression', () => {
		for (const c of [0, 0.3, 1]) {
			expect(fretRatio(0, 22, c)).toBe(0);
			expect(fretRatio(22, 22, c)).toBeCloseTo(1, 12);
		}
	});

	it('follows d(n) = L(1 - 2^(-n/12)) with no compression', () => {
		// Virtual scale length L, measured in units of the nut–last-fret distance.
		const L = 1 / (1 - 2 ** (-22 / 12));
		for (const n of [1, 5, 12, 17]) {
			expect(fretRatio(n, 22, 0)).toBeCloseTo(L * (1 - 2 ** (-n / 12)), 12);
		}
		expect(fretRatio(12, 22, 0)).toBeCloseTo(L / 2, 12);
	});

	it('spaces frets evenly with full compression', () => {
		expect(fretRatio(11, 22, 1)).toBeCloseTo(0.5, 12);
	});
});

describe('createGeometry', () => {
	it('defaults to 1600 × 320, 24 frets, compression 0.3', () => {
		const g = createGeometry();
		expect([g.width, g.height, g.frets, g.compression]).toEqual([1600, 320, 24, 0.3]);
		expect(g.fretX).toHaveLength(25);
		expect(createGeometry({ frets: 22 }).fretX).toHaveLength(23);
	});

	it('puts the 12th fret exactly halfway along the scale length with no compression', () => {
		const g = createGeometry({ compression: 0 });
		const last = g.fretX[22] ?? NaN;
		const L = (last - g.nutX) / (1 - 2 ** (-22 / 12));
		expect((g.fretX[12] ?? NaN) - g.nutX).toBeCloseTo(L / 2, 9);
	});

	it('keeps frets in order, each slot narrower than the one before', () => {
		const slots = gaps(createGeometry({ frets: 22 }).fretX);
		expect(slots.every((w) => w > 0)).toBe(true);
		for (let i = 1; i < slots.length; i++) {
			expect(slots[i]).toBeLessThan(slots[i - 1] ?? 0);
		}
	});

	it('makes the high frets wider as compression grows, so they stay clickable', () => {
		const narrowest = (c: number, frets = 24) =>
			Math.min(...gaps(createGeometry({ frets, compression: c }).fretX));
		expect(narrowest(0.3)).toBeGreaterThan(narrowest(0));
		expect(narrowest(1)).toBeGreaterThan(narrowest(0.3));
		// Even the 24th fret slot should fit a ~28 unit note dot comfortably.
		expect(narrowest(0.3)).toBeGreaterThan(36);
		expect(narrowest(0.3, 22)).toBeGreaterThan(narrowest(0.3, 24));
	});

	it('keeps the whole board inside the viewBox', () => {
		for (const frets of [12, 22, 24]) {
			const g = createGeometry({ frets });
			expect(g.fretX[0]).toBe(g.nutX);
			expect(g.fretX[frets]).toBeLessThan(g.width);
			expect(g.board.x + g.board.width).toBe(g.width);
			expect(g.labelY).toBeLessThan(g.height);
		}
	});

	it('places note dots 55% of the way towards the higher fret', () => {
		const g = createGeometry();
		const [a, b] = [g.fretX[4] ?? NaN, g.fretX[5] ?? NaN];
		expect(g.noteX(5)).toBeCloseTo(a + NOTE_OFFSET * (b - a), 9);
		expect(g.noteX(5)).toBeGreaterThan(g.slotCenterX(5));
	});

	it('places open-string notes left of the nut', () => {
		const g = createGeometry();
		expect(g.noteX(0)).toBeGreaterThan(0);
		expect(g.noteX(0)).toBeLessThan(g.nutX);
	});

	it('draws the low E string at the bottom, evenly spaced, inside the wood', () => {
		const g = createGeometry();
		const ys = g.strings.map((s) => s.y);
		expect(ys[0]).toBe(Math.max(...ys));
		const spacing = gaps(ys).map((d) => -d);
		for (const d of spacing) expect(d).toBeCloseTo(spacing[0] ?? NaN, 9);
		for (const y of ys) {
			expect(y).toBeGreaterThan(g.board.y);
			expect(y).toBeLessThan(g.board.y + g.board.height);
		}
	});

	it('makes strings thicker towards the bass, with the 3 lowest wound', () => {
		const g = createGeometry();
		expect(g.strings[0]?.gauge).toBeCloseTo(2.6);
		expect(g.strings[5]?.gauge).toBeCloseTo(1);
		expect(g.strings.map((s) => s.wound)).toEqual([true, true, true, false, false, false]);
	});

	it('puts inlays on 3 5 7 9 15 17 19 21, double on 12 and 24', () => {
		const g24 = createGeometry({ frets: 24 });
		expect(g24.inlays.map((i) => i.fret)).toEqual([3, 5, 7, 9, 12, 15, 17, 19, 21, 24]);
		const doubles = g24.inlays.filter((i) => i.ys.length === 2).map((i) => i.fret);
		expect(doubles).toEqual([12, 24]);
		expect(createGeometry({ frets: 22 }).inlays.map((i) => i.fret)).not.toContain(24);
	});

	it('centres double inlays between strings, never on one', () => {
		const g = createGeometry();
		const twelve = g.inlays.find((i) => i.fret === 12);
		const stringYs = g.strings.map((s) => s.y);
		for (const y of twelve?.ys ?? []) {
			for (const s of stringYs) expect(Math.abs(y - s)).toBeGreaterThan(10);
		}
	});

	it('rejects impossible boards and positions', () => {
		expect(() => createGeometry({ frets: 0 })).toThrow(RangeError);
		expect(() => createGeometry({ frets: 21.5 })).toThrow(RangeError);
		expect(() => createGeometry({ compression: 1.2 })).toThrow(RangeError);
		expect(() => createGeometry({ compression: NaN })).toThrow(RangeError);
		const g = createGeometry();
		expect(() => g.noteX(25)).toThrow(RangeError);
		expect(() => createGeometry({ frets: 22 }).noteX(23)).toThrow(RangeError);
		expect(() => g.noteX(-1)).toThrow(RangeError);
		expect(() => g.stringY(6)).toThrow(RangeError);
	});
});
