import { describe, expect, it } from 'vitest';
import { backingPlans } from './backing.ts';
import { STYLES, backingBar, compVoicing, countIn, type Style } from './grooves.ts';

describe('backingBar', () => {
	const plan = backingPlans({ kind: 'scale', tonic: 'A', scale: 'dorian' })[0]!;
	const starts = (style: Style, index: number, drum: string) =>
		backingBar(plan, index, 4, style).flatMap((e) =>
			e.play.part === 'drums' && e.play.drum === drum ? [e.start] : []
		);

	it('fits the bar in every style and meter, with all three parts playing', () => {
		for (const style of STYLES)
			for (const beats of [3, 4] as const)
				for (let i = 0; i < 16; i++) {
					const events = backingBar(plan, i, beats, style);
					expect(new Set(events.map((e) => e.play.part)).size).toBe(3);
					for (const e of events) {
						expect(Number.isInteger(e.start)).toBe(true);
						expect(e.start).toBeGreaterThanOrEqual(0);
						expect(e.start + e.length).toBeLessThanOrEqual(beats * 12);
						expect(e.volume).toBeGreaterThan(0);
						expect(e.volume).toBeLessThanOrEqual(1);
					}
				}
	});

	it('leads the bass into the next chord from a semitone below', () => {
		// Bar 2 of Am7 Am7 D7 D7 ends on C#.
		for (const style of STYLES) {
			const last = backingBar(plan, 1, 4, style)
				.flatMap((e) => (e.play.part === 'bass' ? e.play.midis : []))
				.at(-1)!;
			expect(last % 12).toBe(1);
		}
	});

	it('gives each style its own beat', () => {
		// Backbeat on 2 and 4; triplets in the shuffle; the 3–2 clave; the jazz ride.
		expect(starts('rock', 0, 'snare')).toEqual([12, 36]);
		expect(starts('shuffle', 0, 'hat')).toEqual([0, 8, 12, 20, 24, 32, 36, 44]);
		expect(starts('ballad', 0, 'snare')).toEqual([]);
		expect([starts('bossa', 0, 'rim'), starts('bossa', 1, 'rim')]).toEqual([
			[0, 18, 36],
			[12, 30]
		]);
		expect(starts('swing', 0, 'ride')).toEqual([0, 12, 20, 24, 36, 44]);
	});

	it('voices at most four notes, and counts one bar in', () => {
		const [c13] = backingPlans({ kind: 'chord', root: 'C', quality: '7', added: ['9', '13'] });
		const pcs = compVoicing(c13!.bars[0]!).map((m) => m % 12);
		expect(pcs.sort((a, b) => a - b)).toEqual([2, 4, 9, 10]);
		expect(countIn(3)).toHaveLength(3);
	});
});
