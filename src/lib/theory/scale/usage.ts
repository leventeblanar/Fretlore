import { buildChord, QUALITIES } from '../chords.ts';
import type { ScaleDegree } from '../scales.ts';

// Gleason, Chord / Scale Charts, pp. 28–29. Group by parent scale in degree order.
// Use the catalogue's corrected spellings (notably Locrian natural 2).
type Parent = 'major' | 'harmonic minor' | 'melodic minor' | 'major b6';
type Example = [id: string, suffixes: string[], color: string, target: string];
const modes: Record<Parent, Example[]> = {
	major: [
		['major', ['maj7', '6', 'add9'], '4', '3'],
		['dorian', ['m7', 'm6', 'm(add9)'], '6', '5'],
		['phrygian', ['m7'], 'b2', '1'],
		['lydian', ['maj7', '6', 'add9'], '#4', '5'],
		['mixolydian', ['7', '6', 'add9'], '4', '3'],
		['aeolian', ['m7', 'm(add9)'], 'b6', '5'],
		['locrian', ['m7b5'], 'b2', '1']
	],
	'harmonic minor': [
		['harmonic minor', ['m(maj7)', 'm(add9)'], 'b6', '5'],
		['locrian natural 6', ['m7b5', 'dim7'], 'b2', '1'],
		['major sharp 5', ['maj7#5'], '4', '3'],
		['dorian sharp 4', ['m7', 'm6', 'dim7'], '#4', '5'],
		['phrygian dominant', ['7', '7(b9)'], 'b2', '1'],
		['lydian sharp 2', ['maj7', '6', 'dim7'], '#2', '3'],
		['locrian b4 bb7', ['dim7'], 'b4', 'b3']
	],
	'melodic minor': [
		['melodic minor', ['m(maj7)', 'm6', 'm(add9)'], '6', '5'],
		['dorian b2', ['m7', 'm6'], 'b2', '1'],
		['lydian sharp 5', ['maj7b5', 'maj7#5'], '#4', '3'],
		['mixolydian sharp 4', ['7', '7(#11)', '6', 'add9'], '#4', '5'],
		['mixolydian b6', ['7', 'add9'], 'b6', '5'],
		['locrian natural 2', ['m7b5'], '2', 'b3'],
		['locrian b4', ['7alt', '7(b5,b9)', '7(#5,#9)'], 'b2', '1']
	],
	'major b6': [
		['major b6', ['maj7', 'add9'], 'b6', '5'],
		['dorian b5', ['m7b5', 'dim7'], '4', 'b5'],
		['phrygian b4', ['7', '7(b9)'], 'b2', '1'],
		['melodic minor sharp 4', ['m(maj7)', 'm6', 'dim7'], '#4', '5'],
		['mixolydian b2', ['7', '6'], 'b2', '1'],
		['lydian sharp 2 sharp 5', ['maj7b5', 'maj7#5', 'dim7'], '#2', '3'],
		['locrian bb7', ['dim7'], 'b2', '1']
	]
};
const charts: Example[] = [
	['whole tone', ['7b5', '7#5'], '2', '3'],
	['half whole diminished', ['7', '7(b9)', '13(b9)'], 'b2', '1'],
	['whole half diminished', ['dim7'], '2', 'b3'],
	['augmented', ['maj7'], '#2', '3']
];

// For uncharted scales offer a practice backing whose tones are present with
// the same spelling. Prefer seventh chords, then sixth chords and triads.
const backings = [
	...QUALITIES.map((q) => ({
		symbol: q.symbol,
		tones: buildChord('C', q.id).tones.map((t) => t.label)
	})),
	...Object.entries({
		'7b5': '1 3 b5 b7',
		'7#5': '1 3 #5 b7',
		maj7b5: '1 3 b5 7',
		'7sus4': '1 4 5 b7',
		'7sus4(b5)': '1 4 b5 b7',
		'(b5)': '1 3 b5',
		'm(#5)': '1 b3 #5'
	}).map(([symbol, formula]) => ({ symbol, tones: formula.split(' ') }))
].sort((a, b) => b.tones.length - a.tones.length);

export function scaleUsage(id: string, degrees: ScaleDegree[]) {
	const root = degrees[0]!.note;
	if (id === 'chromatic')
		return {
			source: 'chromatic' as const,
			chords: [],
			line: [degrees[0]!, degrees[1]!, degrees[2]!]
		};
	let example = charts.find((row) => row[0] === id);
	let mode: { parent: Parent; tonic: string; degree: number } | undefined;
	for (const parent of Object.keys(modes) as Parent[]) {
		const i = modes[parent].findIndex((row) => row[0] === id);
		if (i < 0) continue;
		example = modes[parent][i];
		if (i) mode = { parent, tonic: degrees[7 - i]!.note, degree: i + 1 };
		break;
	}
	if (example) {
		const [, suffixes, color, target] = example;
		return {
			source: 'chart' as const,
			mode,
			chords: suffixes.map((s) => root + s),
			line: [color, target].map((interval) => degrees.find((d) => d.interval === interval)!)
		};
	}
	const fits = backings.filter((b) => b.tones.every((t) => degrees.some((d) => d.interval === t)));
	const tones = fits[0]?.tones ?? ['1'];
	const pairs = degrees.flatMap((d, i) =>
		[degrees[(i + 1) % degrees.length]!, degrees[(i + degrees.length - 1) % degrees.length]!].map(
			(target) => [d, target]
		)
	);
	const line =
		pairs.find(([d, t]) => !tones.includes(d!.interval) && tones.includes(t!.interval)) ?? [];
	return {
		source: 'practice' as const,
		chords: fits.slice(0, 3).map((b) => root + b.symbol),
		line
	};
}
