/** Texts of the theory lessons about harmony (4–9), and the wording of their test questions. */
import type { DegreeName, QuizQuestion } from '../theory/quiz.ts';
import { huNth, huThe, ordinalEn, scaleEn, scaleHu, semitonesEn } from './theory-words.ts';

/** The questions worded here; theory.ts words those of lessons 1–3. */
type HarmonyQuestion = Exclude<
	QuizQuestion,
	{
		kind:
			| 'move'
			| 'count'
			| 'fret'
			| 'enharmonic'
			| 'name'
			| 'build'
			| 'size'
			| 'invert'
			| 'degree'
			| 'step'
			| 'spelling'
			| 'outsider'
			| 'relative';
	}
>;

const DEGREES_EN: Record<DegreeName, string> = {
	tonic: 'tonic',
	supertonic: 'supertonic',
	mediant: 'mediant',
	subdominant: 'subdominant',
	dominant: 'dominant',
	submediant: 'submediant',
	leadingTone: 'leading tone',
	subtonic: 'subtonic'
};
const DEGREES_HU: Record<DegreeName, string> = {
	tonic: 'tonika',
	supertonic: 'szupertonika',
	mediant: 'mediáns',
	subdominant: 'szubdomináns',
	dominant: 'domináns',
	submediant: 'szubmediáns',
	leadingTone: 'vezetőhang',
	subtonic: 'szubtonika'
};

const CHORDS_EN: Record<string, string> = {
	maj: 'major triad',
	m: 'minor triad',
	dim: 'diminished triad',
	aug: 'augmented triad',
	maj7: 'major seventh chord (maj7)',
	'7': 'dominant seventh chord (7)',
	m7: 'minor seventh chord (m7)',
	mMaj7: 'minor-major seventh chord',
	m7b5: 'half-diminished chord (m7b5)',
	dim7: 'diminished seventh chord (dim7)'
};
const CHORDS_HU: Record<string, string> = {
	maj: 'dúr hármashangzat',
	m: 'moll hármashangzat',
	dim: 'szűkített hármashangzat',
	aug: 'bővített hármashangzat',
	maj7: 'maj7 akkord',
	'7': 'domináns szeptimakkord (7)',
	m7: 'moll szeptimakkord (m7)',
	mMaj7: 'moll akkord nagy szeptimmel',
	m7b5: 'félszűkített akkord (m7b5)',
	dim7: 'szűkített szeptimakkord (dim7)'
};

/** A chord tone by its label: 'the root', 'the b7'. */
const toneEn = (label: string) => (label === '1' ? 'the root' : `the ${label}`);

/** 'az alaphangja', 'a terce (b3)'. */
function toneHu(label: string): string {
	const name = { '1': 'az alaphangja', '3': 'a terce', '5': 'a kvintje', '7': 'a szeptime' }[
		label.slice(-1)
	];
	return label === '1' ? 'az alaphangja' : `${name ?? 'a hangja'} (${label})`;
}

const right = (q: HarmonyQuestion) => q.options[q.answer] ?? '';
const list = (items: readonly string[]) => items.join(' ');
/** 'C (1), Eb (b3), G (5)'. */
const labelled = (notes: readonly string[], labels: readonly string[]) =>
	notes.map((note, i) => `${note} (${labels[i] ?? ''})`).join(', ');

export function askHarmonyEn(q: HarmonyQuestion): string {
	switch (q.kind) {
		case 'degreeOf':
			return `Which degree is ${q.note} in ${scaleEn(q.tonic, q.scale)}?`;
		case 'degreeName':
			return `What is the ${ordinalEn(q.degree)} degree of ${q.scale === 'major' ? 'a major' : 'a natural minor'} scale called?`;
		case 'tonicOf':
			return `In which major scale is ${q.note} the ${ordinalEn(q.degree)} degree?`;
		case 'distance':
			return `How many semitones is the ${ordinalEn(q.degree)} degree above the tonic in ${q.scale === 'major' ? 'a major' : 'a natural minor'} scale?`;
		case 'chordTones':
			return `Which notes make up ${q.symbol}?`;
		case 'chordName':
			return `Which chord is ${list(q.notes)}, with ${q.notes[0] ?? ''} as its root?`;
		case 'chordNote':
			return `Which note is ${toneEn(q.label)} of ${q.symbol}?`;
		case 'formula':
			return `Which semitone formula is a ${CHORDS_EN[q.quality] ?? q.quality}?`;
		case 'inversion':
			return `You play ${q.symbol} with ${q.bass} in the bass. What is this?`;
		case 'alter':
			return `Turn ${q.from} into ${q.to}. Which note moves, and where?`;
		case 'notInChord':
			return `Which note is not in ${q.symbol}?`;
		case 'roleOf':
			return `What is ${q.note} in ${q.symbol}?`;
		case 'order':
			return `Play ${q.symbol} as an arpeggio, going ${q.direction} from ${toneEn(q.label)}. In which order do the notes come?`;
		case 'diatonic':
			return `Which chord is ${q.numeral} in ${q.tonic} major?`;
		case 'numeral':
			return `Which Roman numeral is ${q.symbol} in ${q.tonic} major?`;
		case 'foreign':
			return `Which chord is not diatonic to ${q.tonic} major?`;
		case 'keyOf':
			return `Which major key has all of these chords: ${q.symbols.join(', ')}?`;
	}
}

export function explainHarmonyEn(q: HarmonyQuestion): string {
	switch (q.kind) {
		case 'degreeOf':
			return `${scaleEn(q.tonic, q.scale)}: ${list(q.notes)}. Count from the tonic, which is 1.`;
		case 'degreeName':
			return q.degree === 7
				? 'A semitone below the tonic the 7th degree is the leading tone; a whole step below, as in natural minor, it is the subtonic.'
				: 'In order: tonic, supertonic, mediant, subdominant, dominant, submediant, and the leading tone or subtonic.';
		case 'tonicOf':
			return `${right(q)} major: ${list(q.notes)}. Its ${ordinalEn(q.degree)} note is ${q.note}.`;
		case 'distance':
			return `Add up the steps before it: ${q.steps.join(' + ')} = ${right(q)}.`;
		case 'chordTones':
			return `The formula is ${q.labels.join('–')}. The letters go up in thirds, skipping one each time.`;
		case 'chordName':
			return `From the root the tones are ${labelled(q.notes, q.labels)}.`;
		case 'chordNote':
			return `${q.symbol} is ${list(q.notes)}.`;
		case 'formula':
			return `The degrees are ${q.labels.join('–')}, counted in semitones from the root: ${right(q)}.`;
		case 'inversion':
			return `${q.symbol} is ${list(q.notes)}. The lowest note decides: the root gives root position, the 3rd the 1st inversion, the 5th the 2nd, and the 7th the 3rd.`;
		case 'alter':
			return `${q.from}: ${list(q.before)}. ${q.to}: ${list(q.after)}.`;
		case 'notInChord':
			return `${q.symbol} is ${list(q.notes)}.`;
		case 'roleOf':
			return `${q.symbol}: ${labelled(q.notes, q.labels)}.`;
		case 'order':
			return `The chord is ${list(q.notes)}. Start on ${toneEn(q.label)} and go round in that direction.`;
		case 'diatonic':
		case 'foreign':
			return `The chords of ${q.tonic} major: ${list(q.chords)}.`;
		case 'numeral':
			return `The chords of ${q.tonic} major: ${labelled(q.chords, q.numerals)}.`;
		case 'keyOf':
			return `${right(q)} major has ${list(q.chords)}. Two major chords a whole step apart can only be IV and V.`;
	}
}

export function askHarmonyHu(q: HarmonyQuestion): string {
	switch (q.kind) {
		case 'degreeOf':
			return `Hányadik fok ${huThe(q.note)} ebben a skálában: ${scaleHu(q.tonic, q.scale)}?`;
		case 'degreeName':
			return `Mi a neve a ${q.scale === 'major' ? 'dúr' : 'természetes moll'} skála ${q.degree}. fokának?`;
		case 'tonicOf':
			return `Melyik dúr skálában ${q.degree}. fok ${huThe(q.note)}?`;
		case 'distance':
			return `Hány félhanggal van a ${q.scale === 'major' ? 'dúr' : 'természetes moll'} skála ${q.degree}. foka a tonika fölött?`;
		case 'chordTones':
			return `Milyen hangokból áll ez az akkord: ${q.symbol}?`;
		case 'chordName':
			return `Melyik akkord ez, ha ${huThe(q.notes[0] ?? '')} az alaphangja: ${list(q.notes)}?`;
		case 'chordNote':
			return `Melyik hang ennek az akkordnak ${toneHu(q.label)}: ${q.symbol}?`;
		case 'formula':
			return `Melyik félhangképlet ez: ${CHORDS_HU[q.quality] ?? q.quality}?`;
		case 'inversion':
			return `Így játszod ezt az akkordot: ${q.symbol}, a basszusban ${q.bass} szól. Mi ez?`;
		case 'alter':
			return `Alakítsd át: ${q.from} → ${q.to}. Melyik hang mozdul el, és hová?`;
		case 'notInChord':
			return `Melyik hang nincs benne ebben az akkordban: ${q.symbol}?`;
		case 'roleOf':
			return `Mi ${huThe(q.note)} szerepe ebben az akkordban: ${q.symbol}?`;
		case 'order':
			return `Játszd arpeggióként: ${q.symbol}, ${q.direction === 'up' ? 'felfelé' : 'lefelé'}. Az első hang ${toneHu(q.label)}. Milyen sorrendben jönnek a hangok?`;
		case 'diatonic':
			return `Melyik akkordot jelöli ${q.numeral} ebben a hangnemben: ${q.tonic}-dúr?`;
		case 'numeral':
			return `Melyik római szám jelöli ezt az akkordot (${q.symbol}) ebben a hangnemben: ${q.tonic}-dúr?`;
		case 'foreign':
			return `Melyik akkord nem diatonikus ebben a hangnemben: ${q.tonic}-dúr?`;
		case 'keyOf':
			return `Melyik dúr hangnemben van meg mindegyik akkord: ${q.symbols.join(', ')}?`;
	}
}

export function explainHarmonyHu(q: HarmonyQuestion): string {
	switch (q.kind) {
		case 'degreeOf':
			return `A skála (${scaleHu(q.tonic, q.scale)}) hangjai: ${list(q.notes)}. A tonikától számolj, az az 1.`;
		case 'degreeName':
			return q.degree === 7
				? 'Ha a 7. fok egy félhanggal van a tonika alatt, vezetőhang; ha egy egész lépéssel, mint a természetes mollban, szubtonika.'
				: 'Sorban: tonika, szupertonika, mediáns, szubdomináns, domináns, szubmediáns, végül a vezetőhang vagy a szubtonika.';
		case 'tonicOf':
			return `${right(q)}-dúr: ${list(q.notes)}. Ebben ${huNth(q.degree)} hang ${q.note}.`;
		case 'distance':
			return `Add össze az odáig vezető lépéseket: ${q.steps.join(' + ')} = ${right(q)}.`;
		case 'chordTones':
			return `A képlet ${q.labels.join('–')}. A betűk tercenként haladnak, mindig kihagynak egyet.`;
		case 'chordName':
			return `Az alaphangtól számolva: ${labelled(q.notes, q.labels)}.`;
		case 'chordNote':
			return `${q.symbol} hangjai: ${list(q.notes)}.`;
		case 'formula':
			return `A fokok ${q.labels.join('–')}, félhangokban az alaphangtól számolva: ${right(q)}.`;
		case 'inversion':
			return `${q.symbol} hangjai: ${list(q.notes)}. A legmélyebb hang dönt: az alaphanggal alaphelyzet, a terccel 1., a kvinttel 2., a szeptimmel 3. megfordítás.`;
		case 'alter':
			return `${q.from}: ${list(q.before)}. ${q.to}: ${list(q.after)}.`;
		case 'notInChord':
			return `${q.symbol} hangjai: ${list(q.notes)}.`;
		case 'roleOf':
			return `${q.symbol}: ${labelled(q.notes, q.labels)}.`;
		case 'order':
			return `Az akkord hangjai: ${list(q.notes)}. Indulj a megadott hangról, és haladj körbe a megadott irányban.`;
		case 'diatonic':
		case 'foreign':
			return `${q.tonic}-dúr akkordjai: ${list(q.chords)}.`;
		case 'numeral':
			return `${q.tonic}-dúr akkordjai: ${labelled(q.chords, q.numerals)}.`;
		case 'keyOf':
			return `${right(q)}-dúr akkordjai: ${list(q.chords)}. Két dúr akkord egy egész lépésre egymástól csak a IV. és az V. fok lehet.`;
	}
}

export function optionHarmonyEn(q: HarmonyQuestion, option: string): string {
	if (q.kind === 'degreeName') return DEGREES_EN[option as DegreeName];
	if (q.kind === 'tonicOf' || q.kind === 'keyOf') return `${option} major`;
	if (q.kind === 'inversion')
		return option === '0' ? 'Root position' : `${ordinalEn(Number(option))} inversion`;
	return option;
}

export function optionHarmonyHu(q: HarmonyQuestion, option: string): string {
	if (q.kind === 'degreeName') return DEGREES_HU[option as DegreeName];
	if (q.kind === 'tonicOf' || q.kind === 'keyOf') return `${option}-dúr`;
	if (q.kind === 'inversion') return option === '0' ? 'Alaphelyzet' : `${option}. megfordítás`;
	return option;
}

export const harmonyEn = {
	/** Shared by the lessons about chords. */
	chord: {
		root: 'Root',
		tones: ['Third', 'Fifth', 'Seventh'],
		quality: 'Chord type',
		inversion: 'Lowest note',
		inversions: ['Root position', '1st inversion', '2nd inversion', '3rd inversion'],
		together: 'As a chord',
		apart: 'Note by note',
		stack: 'Chord tones above the root, in semitones',
		tone: (role: string, note: string, semitones: number) =>
			`${role}: ${note}, ${semitonesEn(semitones)} above the root`,
		unnamed: 'This stack has no common name. Listen to it anyway.',
		thirds: (parts: readonly string[]) => `Stacked from: ${parts.join(' + ')}`,
		shape: (string: string) => `Lowest note on string ${string}`,
		noShape: 'There is no such shape on this neck. Choose another string or inversion.',
		noLink: 'The Chords page does not have this stack. Build a chord with a name to open it there.'
	},
	degreeNames: DEGREES_EN,
	lessons: {
		degrees: {
			title: 'Scale Degrees & Functions',
			description:
				'What the numbers 1 to 7 mean in a scale, and why each note of it feels different.',
			question: 'Why does the third matter more than its fret number?',
			explanation:
				'Number the notes of a scale from the tonic and you get its degrees, 1 to 7. The degree says what a note does in the scale, whatever its name and fret are. In C major E is the 3rd degree, in G major B is, and they play the same part. The 3rd contributes most to the major or minor character. The 7th of a major scale is only a semitone below the tonic, and it often wants to step up to it. Think in degrees and a melody can be moved to any key.',
			deeper: [
				{
					title: 'The names of the degrees',
					text: 'Each degree also has a name: 1 tonic, 2 supertonic, 3 mediant, 4 subdominant, 5 dominant, 6 submediant, 7 leading tone. Tonic, subdominant and dominant are the ones you will meet most often. The name leading tone is only used when the 7th is a semitone below the tonic, as in major. In natural minor it is a whole step below, and it is called the subtonic.'
				},
				{
					title: 'Rest and movement',
					text: 'Play a major scale and stop on the 7th degree: most people feel that something is missing. Degrees 1, 3 and 5 sound more at rest over the home chord, while 2, 4, 6 and 7 tend to move on: 7 up to 1, 4 down to 3, 2 to 1. This is a common tendency and not a law. In blues, rock and many other styles a melody can rest on any of them.'
				},
				{
					title: 'Degrees with a flat',
					text: 'Guitarists usually measure every scale against the major scale. Natural minor is then 1 2 b3 4 5 b6 b7: the 3rd, 6th and 7th are a semitone lower than in major. So b3 is still the third note of the minor scale, but the label also tells you how it differs from major. The Scales page uses the same labels.'
				},
				{
					title: 'Why this helps on the neck',
					text: 'A note name tells you where you are, a degree tells you why it sounds as it does. Learn where the 3rd lies from the tonic, for example one string up and one fret back in standard tuning (between the G and B strings on the same fret), and you can find it in every key. That is much less to remember than twelve separate sets of notes.'
				},
				{
					title: 'A worked example',
					text: 'The melody C E G E in C major is 1 3 5 3. To play it in A major, take the same degrees there: A major is A B C# D E F# G#, so the melody is A C# E C#. In A natural minor the degrees 1 3 5 3 give A C E C: the same outline with a minor character.'
				}
			],
			use: 'Choose a degree, then change the tonic and watch: the note changes, its role stays.',
			scale: 'Scale',
			scales: { major: 'Major', aeolian: 'Natural minor' },
			degree: 'Degree',
			result: (degree: number, tonic: string, note: string) =>
				`Degree ${degree} from ${tonic} is ${note}`,
			above: (n: number, interval: string) =>
				n === 0 ? 'The home note itself' : `${semitonesEn(n)} above the tonic: ${interval}`,
			home: 'Play it, then the tonic',
			all: 'Play the scale',
			predict: {
				prompt: 'C major becomes C natural minor. What happens to the 3rd degree?',
				options: ['It moves down a semitone', 'It moves up a semitone', 'It stays the same'],
				explain: 'E becomes Eb. Switch the scale above and watch the 3rd degree move.'
			},
			challenge: {
				prompt: 'Show the 3rd degree of G major in the experiment above, then check it.',
				hint: 'Set the tonic to G and the scale to major, then press 3.',
				explain: 'G, A, B: the 3rd degree of G major is B, 4 semitones above the tonic.'
			},
			takeaway: 'A degree is a note’s role in the scale. The key changes, the role stays.',
			formula: 'Major: 1 2 3 4 5 6 7 · natural minor: 1 2 b3 4 5 b6 b7',
			guitar:
				'Find the tonic first, then learn where the 3rd and the 5th are from there. Those distances are the same in every key.'
		},
		triads: {
			title: 'Building Triads',
			description:
				'How three notes become a major, minor, diminished or augmented chord, and what an inversion is.',
			question: 'Why does 1–3–5 make a chord?',
			explanation:
				'A triad is two thirds on top of each other: a root, its third and its fifth. Take every other note of a scale and you get exactly this, for example C–E–G. Two things decide the kind. If the third is 4 semitones above the root, the chord is major; if it is 3, it is minor. The fifth is normally 7 semitones up. Lower it to 6 in a minor chord and you get a diminished triad, raise it to 8 in a major one and you get an augmented triad.',
			deeper: [
				{
					title: 'Two formulas for one chord',
					text: 'The degree formula 1–3–5 tells you which letters and roles the notes have, the semitone formula 0–4–7 how far they are from the root. Major is 1–3–5 or 0–4–7, minor 1–b3–5 or 0–3–7, diminished 1–b3–b5 or 0–3–6, augmented 1–3–#5 or 0–4–8. Use the first to name the notes, the second to find them on the neck.'
				},
				{
					title: 'Why C minor has an Eb and not a D#',
					text: 'A third spans three letters: C–D–E. The third of any C chord is therefore some kind of E. The minor third is one semitone lower than E, which is Eb. D# is the same fret, but C–D# is a second by its letters, and written like that the chord would no longer look like a stack of thirds.'
				},
				{
					title: 'Major or minor third at the bottom?',
					text: 'A major triad is a major third (4) with a minor third (3) above it. A minor triad is the same two the other way round: 3, then 4. Both add up to a perfect fifth of 7. Two minor thirds make a diminished triad (6), two major thirds an augmented one (8). Those are all the ways to stack two such thirds.'
				},
				{
					title: 'Inversions',
					text: 'The chord keeps its name whichever of its notes is the lowest. With the root in the bass it is in root position, with the 3rd in the bass it is the 1st inversion, and with the 5th it is the 2nd. The notes are the same, but the colour changes, and the chord can connect more smoothly to the next one. In chord symbols an inversion is written with a slash: C/E is C major over E.'
				},
				{
					title: 'Why a guitar chord has six notes',
					text: 'An open C or a barre chord is still a triad. The three notes are simply doubled in other octaves. Open C is C E G C E from the A string up: two Cs, two Es and one G. Doubling makes the sound fuller but does not change the chord.'
				}
			],
			use: 'Drag the third or the fifth along the scale of semitones, or pick a chord type.',
			predict: {
				prompt: 'You lower only the third of a major triad by a semitone. What do you get?',
				options: ['A minor triad', 'A diminished triad', 'An augmented triad'],
				explain: '0–4–7 becomes 0–3–7. Only the third moves, root and fifth stay where they were.'
			},
			challenge: {
				prompt:
					'Turn C major into C minor in the experiment above by moving one note, then check it.',
				hint: 'The root and the fifth stay. Move the third from 4 to 3 semitones.',
				explain: 'C–E–G became C–Eb–G. One note made the chord minor.'
			},
			takeaway: 'A triad is root, third and fifth. The third decides between major and minor.',
			formula: 'Major 0-4-7 · minor 0-3-7 · diminished 0-3-6 · augmented 0-4-8',
			guitar:
				'Play one triad on three neighbouring strings in all three inversions. They are small shapes you can use all over the neck.'
		},
		sevenths: {
			title: 'Seventh Chords',
			description:
				'What one more third adds to a triad: maj7, 7, m7 and the others, compared note by note.',
			question: 'What changes when we add one more third?',
			explanation:
				'Put another third on top of a triad and you reach the seventh: 1–3–5–7. Now four notes work together, and the chord gets a richer colour. Two notes matter most, the third and the seventh. A major triad with a major seventh (11 semitones) is maj7. With a minor seventh (10) it is the dominant seventh chord, written simply as 7. A minor triad with a minor seventh is m7. One semitone is enough to turn one into another.',
			deeper: [
				{
					title: 'The six common kinds',
					text: 'maj7 is 1–3–5–7 (0-4-7-11), the dominant 7 is 1–3–5–b7 (0-4-7-10), m7 is 1–b3–5–b7 (0-3-7-10). The minor-major seventh is 1–b3–5–7 (0-3-7-11). Half-diminished, or m7b5, is 1–b3–b5–b7 (0-3-6-10), and dim7 is 1–b3–b5–bb7 (0-3-6-9).'
				},
				{
					title: 'How to read the symbols',
					text: 'A plain 7 always means the minor seventh: C7 has a Bb. The major seventh has to be spelled out: Cmaj7 has a B. The m belongs to the third: Cm7 has a minor third and a minor seventh. So the symbol describes the third and the seventh separately, which explains names such as Cm(maj7).'
				},
				{
					title: 'Why dim7 has a double flat',
					text: 'The seventh of a C chord has to be some kind of B. In Cdim7 it is 9 semitones above the root, one lower than Bb, so it is written Bbb. It sounds like A, and many charts simply write A. The correct spelling shows that the chord is built from thirds: C–Eb–Gb–Bbb.'
				},
				{
					title: 'The tension in a dominant chord',
					text: 'In G7 (G B D F) the third, B, and the seventh, F, are a tritone apart. In many styles this tension is released by moving to C: B steps up to C and F down to E. It is a strong habit in jazz, pop and classical music. In blues, though, a dominant chord can be home itself, with no need to go anywhere.'
				},
				{
					title: 'What you can leave out',
					text: 'With four notes and four fingers something often has to go. The perfect fifth adds the least to the character, so it is the first to be left out. The third and the seventh say what kind of chord it is, and these two alone are often enough when a bass player has the root. Such small chords are called shell voicings.'
				}
			],
			use: 'Move a tone by a semitone and see what the chord turns into. Below, compare it with another one.',
			compare: 'Compare with',
			changed: 'changed',
			same: 'These two are the same chord.',
			hear: 'Play one, then the other',
			predict: {
				prompt: 'How many notes differ between Cmaj7 and C7?',
				options: ['One', 'Two', 'Three'],
				explain: 'Only the seventh: B in Cmaj7, Bb in C7. The triad under it is the same.'
			},
			challenge: {
				prompt: 'Change Cmaj7 into C7 in the experiment above, then check it.',
				hint: 'The triad stays. Move the seventh from 11 to 10 semitones.',
				explain: 'B became Bb: C–E–G–Bb is C7, a dominant seventh chord.'
			},
			takeaway: 'The third and the seventh tell you what kind of seventh chord it is.',
			formula: 'maj7 0-4-7-11 · 7 0-4-7-10 · m7 0-3-7-10 · m7b5 0-3-6-10 · dim7 0-3-6-9',
			guitar:
				'Close seventh chords are often a stretch. That is why guitar voicings spread the notes out or drop the fifth, as you can see on the Chords page.'
		},
		arpeggios: {
			title: 'Arpeggios & Chord Tones',
			description:
				'The same chord note by note: orders, positions on the neck, and the scale notes around it.',
			question: 'Why is an arpeggio the same chord played differently?',
			explanation:
				'Play the notes of a chord one after another and you have an arpeggio. The notes are the same, only the timing differs. That makes it useful for solos: a chord tone played over its own chord fits right in and lets the listener hear the harmony even without a rhythm guitar. The other notes of the scale are not wrong. They lead from one chord tone to the next and bring tension and colour. What matters is that you know which is which.',
			deeper: [
				{
					title: 'Chord tones and the notes between',
					text: 'Over G7 the chord tones are G B D F. The scale around it adds A, C and E. Play the scale slowly over the chord: some notes settle, others want to move on. Turn on the scale above and compare the ringed notes with the rest. The same note can be a chord tone over one chord and a passing note over the next.'
				},
				{
					title: 'Aim for the third and the seventh',
					text: 'The root and the fifth fit many chords, but the third and the seventh show exactly which one is sounding. If your line reaches one of them when the chord changes, the harmony becomes clear. From Dm7 to G7, for example, the C of Dm7 (its 7th) only has to step down a semitone to B, the 3rd of G7.'
				},
				{
					title: 'Any order, any starting note',
					text: 'An arpeggio does not have to start on the root or go straight up. You can begin on the 3rd, skip a note and come back, or change direction halfway. It remains the same chord as long as the notes do. Practise it from every chord tone, because in a solo you will seldom happen to be on the root.'
				},
				{
					title: 'Arpeggio or scale?',
					text: 'You need both. An arpeggio has bigger leaps and outlines the chord, a scale moves in steps and connects. A simple way to combine them is to play the arpeggio up and the scale down, or to place a scale note before each chord tone.'
				},
				{
					title: 'Right-hand hints',
					text: 'There is often only one note on a string, so alternate picking has to cross strings all the time. Start slowly with strict alternate picking, then try sweeping: one continuous motion across the strings in one direction. Lift each finger after its note, so that the notes do not ring together as a chord.'
				}
			],
			use: 'Choose a chord and an order, and move the five-fret window along the neck.',
			order: 'Order',
			orders: {
				up: 'Up',
				down: 'Down',
				updown: 'Up and down',
				broken: 'Skipping'
			},
			start: 'Start on',
			show: 'Show',
			views: { chord: 'Chord tones', scale: 'With the scale' },
			around: (root: string, scale: string) => `A scale that fits around it: ${root} ${scale}`,
			window: (from: number, to: number) => `Frets ${from}–${to}`,
			nothing: 'The tone you start from is not in this window. Move the window or choose another.',
			predict: {
				prompt:
					'You play the notes of Cmaj7 from top to bottom instead of bottom to top. What is it?',
				options: ['Still Cmaj7', 'A different chord', 'A scale'],
				explain: 'The order does not change the chord: B–G–E–C is the same four notes.'
			},
			challenge: {
				prompt: 'Which two notes are the 3rd and the 7th of G7?',
				hint: 'Count in thirds from G: G, B, D, F. Those are 1, 3, 5 and 7.',
				explain: 'B is the 3rd and F is the b7. These two make G7 sound like G7.',
				notes: 'Notes to choose from'
			},
			takeaway: 'An arpeggio is a chord in time: the same notes, one after another.',
			formula: 'Arpeggio = chord tones in any order · the rest of the scale connects them',
			guitar:
				'Learn one arpeggio shape next to the chord shape and the scale position you already know. They share the same place on the neck.'
		},
		keys: {
			title: 'Keys & Diatonic Harmony',
			description:
				'How one major scale gives seven chords, what the Roman numerals mean, and how chords make a progression.',
			question: 'How can one scale give seven chords?',
			explanation:
				'Start on any note of a major scale, take every other note, and you have a chord. Do this from all seven degrees and you get the seven chords of the key, called its diatonic chords. Because the steps of the scale are uneven, the thirds come out differently, and so the chords are not all major. The pattern is the same in every major key: I, IV and V are major, ii, iii and vi are minor, and vii° is diminished. Roman numerals let you describe a song without naming its key.',
			deeper: [
				{
					title: 'A scale and a key are not the same',
					text: 'The scale is a set of notes. The key says which note and chord feel like home, and how the others relate to it. C major and A natural minor use the same seven notes, but a song that comes to rest on Am is in A minor. A key does not forbid other notes either: many songs borrow some.'
				},
				{
					title: 'Reading Roman numerals',
					text: 'The number is the degree of the chord’s root. Upper case means major, lower case minor, ° diminished. With sevenths the major key gives Imaj7, ii7, iii7, IVmaj7, V7, vi7 and viiø7, where ø stands for half-diminished. Only the V has both a major third and a minor seventh, so a dominant seventh chord is a strong hint at the key.'
				},
				{
					title: 'Three common roles',
					text: 'Chords are often grouped by what they tend to do. I, and often vi and iii, feel like home. IV and ii move away from it. V and vii° build tension that often leads back. That is why I–IV–V–I sounds like a complete little story. These are habits of many styles, not rules, and plenty of good songs do something else.'
				},
				{
					title: 'Changing the key',
					text: 'I–V–vi–IV is C–G–Am–F in C major. In G major it is G–D–Em–C. The numerals stay, the chords change together. If a song is too high for the singer, write down the numerals, choose a new tonic and read the chords off. Try it above: build a progression, then change only the key.'
				},
				{
					title: 'Smooth changes',
					text: 'Neighbouring chords often share notes. C (C E G) and Am (A C E) have two in common, so only one note has to move. The player above looks for such near shapes instead of jumping with every chord. On the guitar you get the same effect by choosing inversions close to each other.'
				}
			],
			use: 'Press a degree to see how its chord is picked from the scale. Then fill the four slots, with the menus or by dragging a chord there.',
			degree: 'Chords of the key',
			size: 'Chord size',
			sizes: { triads: 'Triads', sevenths: 'Seventh chords' },
			stack: 'Every other note of the scale',
			picked: 'in the chord',
			result: (numeral: string, symbol: string, notes: string) =>
				`${numeral} = ${symbol}: ${notes}`,
			progression: 'Progression',
			slot: (n: number) => `Chord ${n}`,
			tempo: 'Tempo',
			play: 'Play the progression',
			predict: {
				prompt: 'You play I–IV–V in C, then move it to G. What stays the same?',
				options: ['The numerals and the kinds of chord', 'The chord names', 'The notes'],
				explain:
					'C–F–G becomes G–C–D. The names and notes change, but it is still I–IV–V, all major.'
			},
			challenge: {
				prompt: 'Which three major triads are diatonic to C major?',
				hint: 'In a major key the major chords are I, IV and V.',
				explain: 'I = C, IV = F and V = G. The other diatonic triads are Dm, Em, Am and Bdim.',
				chords: 'Chords to choose from'
			},
			takeaway:
				'Seven degrees give seven chords, and their pattern is the same in every major key.',
			formula: 'I ii iii IV V vi vii° · Imaj7 ii7 iii7 IVmaj7 V7 vi7 viiø7',
			guitar:
				'Learn I, IV and V from a root on the E and on the A string, and you can accompany a great many songs in any key.'
		},
		playground: {
			title: 'Put It Together',
			description:
				'One workspace for everything: pick a key and a chord, play notes on the neck and see what each one does.',
			question: 'Can you explain what you are playing?',
			explanation:
				'Here everything you have learned comes together. Choose a key and one of its chords, then press notes on the neck to build a short line. For every note you see four things: its name, its degree in the scale, its role in the chord and its distance from the chord’s root. One note, several answers, and all of them are right. They simply look at it from different places. When you can say them for your own licks, you know why they work.',
			deeper: [
				{
					title: 'Degree or chord tone?',
					text: 'Both count, but from different places. In G major the note C is the 4th degree, counted from G. Over D7 the same C is the b7, counted from D. The degree tells you about the key, the chord role about this moment. Keep the key and change the chord above: the degrees stay, the roles change.'
				},
				{
					title: 'How to analyse a lick',
					text: 'First find the key, then the chord under the lick. Write down the role of each note, and look at where it starts, where it ends and what falls on the strong beats. Very often those are chord tones, and the notes between them are steps of the scale. With this you can move the lick to any key and change it to fit other chords.'
				},
				{
					title: 'Three small exercises',
					text: 'One: play only chord tones, and start each time from a different one. Two: begin with a note outside the chord and step to the nearest chord tone. Three: play the same four degrees over I, IV and V and listen to how their effect changes.'
				},
				{
					title: 'Where to go from here',
					text: 'You have the foundations. Practise scales in positions on the Scales page, voicings on the Chords page, and run through changes on the Progressions page. Later topics such as modes, secondary dominants and harmonic minor all use the same ideas: steps, thirds, degrees and roles.'
				}
			],
			use: 'Press notes on the fretboard to add them to your line.',
			chord: 'Chord',
			sevenths: 'Seventh chords',
			line: 'Your line',
			empty: 'No notes yet. Press a few on the fretboard.',
			undo: 'Remove the last one',
			clear: 'Clear',
			chordTone: (label: string) => `${toneEn(label)} of the chord`,
			passing: 'not a chord tone',
			degree: (n: number) => `degree ${n}`,
			fromRoot: (interval: string) => `from the root: ${interval}`,
			explain: 'What is happening here?',
			story: {
				count: (inside: number, all: number, symbol: string) =>
					inside === all
						? `Every note is a chord tone of ${symbol}: this is an arpeggio.`
						: inside === 0
							? `None of the notes belong to ${symbol}. Over this chord the line stays tense.`
							: `${inside} of ${all} notes are chord tones of ${symbol}. The others are notes of the scale between them.`,
				start: (note: string, role: string) => `It starts on ${note}, ${role}.`,
				end: (note: string, role: string) => `It ends on ${note}, ${role}.`,
				restful: 'Ending on a chord tone often sounds settled.',
				open: 'Ending outside the chord often sounds open, as if it wanted to go on.',
				guide: 'It has both the 3rd and the 7th, so you can hear the chord from the line alone.',
				outside: (notes: string) =>
					`Not in this scale: ${notes}. They come from the tuning or key you had before.`
			},
			predict: {
				prompt: 'You keep the same note but the chord under it changes. What changes?',
				options: ['Its role in the chord', 'Its degree in the scale', 'Both'],
				explain:
					'The degree is counted from the tonic, so it stays. The role is counted from the root of the chord.'
			},
			challenge: {
				prompt:
					'In G major choose the V7 chord, and play its four notes upwards from the root as an arpeggio. Then check it.',
				hint: 'V7 in G major is D7: D, F#, A, C. Clear the line and press these four in order.',
				explain: 'D–F#–A–C: root, 3rd, 5th and b7 of D7, the V7 of G major.'
			},
			takeaway: 'Every note has a name, a degree and a role. Together they explain why it works.',
			formula: 'Note · degree in the key · role in the chord · interval from the root',
			guitar:
				'Take a lick you already play, and find its key and chord here. Then say what each note does.'
		}
	}
};

export const harmonyHu: typeof harmonyEn = {
	chord: {
		root: 'Alaphang',
		tones: ['Terc', 'Kvint', 'Szeptim'],
		quality: 'Akkordtípus',
		inversion: 'Legmélyebb hang',
		inversions: ['Alaphelyzet', '1. megfordítás', '2. megfordítás', '3. megfordítás'],
		together: 'Akkordként',
		apart: 'Hangonként',
		stack: 'Akkordhangok az alaphang fölött, félhangokban',
		tone: (role, note, semitones) => `${role}: ${note}, ${semitones} félhanggal az alaphang fölött`,
		unnamed: 'Ennek a hangzatnak nincs közismert neve. Azért hallgasd meg!',
		thirds: (parts) => `Ebből áll össze: ${parts.join(' + ')}`,
		shape: (string) => `A legmélyebb hang húrja: ${string}`,
		noShape: 'Ezen a nyakon nincs ilyen fogás. Válassz másik húrt vagy megfordítást.',
		noLink:
			'Ez a hangzat nincs meg az Akkordok oldalon. Építs olyan akkordot, amelynek van neve, és ott is megnyithatod.'
	},
	degreeNames: DEGREES_HU,
	lessons: {
		degrees: {
			title: 'Skálafokok és szerepük',
			description: 'Mit jelentenek az 1–7 számok egy skálában, és miért érezzük másnak a hangjait?',
			question: 'Miért fontosabb a terc, mint az, hogy hányadik bundon van?',
			explanation:
				'Ha a skála hangjait a tonikától megszámozod, megkapod a fokait 1-től 7-ig. A fok azt mondja meg, mi a hang szerepe a skálában, bármi is a neve és a bundja. A C-dúrban az E a 3. fok, a G-dúrban a B, és ugyanazt a szerepet játsszák. A dúr vagy moll jelleget leginkább a 3. fok adja. A dúr skála 7. foka csak egy félhanggal van a tonika alatt, és gyakran felfelé húz. Ha fokokban gondolkodsz, egy dallamot bármelyik hangnembe át tudsz vinni.',
			deeper: [
				{
					title: 'A fokok nevei',
					text: 'Minden foknak neve is van: 1. tonika, 2. szupertonika, 3. mediáns, 4. szubdomináns, 5. domináns, 6. szubmediáns, 7. vezetőhang. Leggyakrabban a tonikával, a szubdominánssal és a dominánssal fogsz találkozni. Vezetőhangnak csak akkor hívjuk a 7. fokot, ha egy félhanggal van a tonika alatt, mint a dúrban. A természetes mollban egy egész lépéssel van alatta, ott szubtonika a neve.'
				},
				{
					title: 'Nyugalom és mozgás',
					text: 'Játssz el egy dúr skálát, és állj meg a 7. fokon: a legtöbben úgy érzik, valami hiányzik. Az 1., a 3. és az 5. fok az otthoni akkord fölött nyugodtabban szól, a 2., a 4., a 6. és a 7. inkább továbbvezet: a 7. fel az 1.-re, a 4. le a 3.-ra, a 2. az 1.-re. Ez gyakori hajlam, nem törvény. A bluesban, a rockban és sok más stílusban a dallam bármelyiken megpihenhet.'
				},
				{
					title: 'Fokok bével',
					text: 'A gitárosok általában minden skálát a dúrhoz mérnek. A természetes moll így 1 2 b3 4 5 b6 b7: a 3., a 6. és a 7. fok egy félhanggal mélyebb, mint a dúrban. A b3 tehát továbbra is a moll skála harmadik hangja, de a jele azt is elárulja, miben tér el a dúrtól. A Skálák oldal is ezeket a jeleket használja.'
				},
				{
					title: 'Miért segít ez a nyakon?',
					text: 'A hangnév megmondja, hol vagy, a fok pedig azt, miért szól úgy, ahogy. Jegyezd meg, hol van a terc a tonikához képest: normál hangolásban egy húrral feljebb és egy bunddal hátrébb (a G és a B húr között ugyanazon a bundon). Így minden hangnemben megtalálod. Ez sokkal kevesebb tanulnivaló, mint tizenkét külön hangkészlet.'
				},
				{
					title: 'Kidolgozott példa',
					text: 'A C E G E dallam C-dúrban 1 3 5 3. Ha A-dúrban akarod eljátszani, vedd ott ugyanezeket a fokokat: az A-dúr hangjai A B C# D E F# G#, a dallam tehát A C# E C#. Természetes A-mollban az 1 3 5 3 fokok A C E C: a dallam íve ugyanaz, a jellege moll.'
				}
			],
			use: 'Válassz egy fokot, aztán változtasd a tonikát, és figyeld: a hang más lesz, a szerepe marad.',
			scale: 'Skála',
			scales: { major: 'Dúr', aeolian: 'Természetes moll' },
			degree: 'Fok',
			result: (degree, tonic, note) => `${tonic} tonikával a ${degree}. fok: ${note}`,
			above: (n, interval) =>
				n === 0 ? 'Ez maga az otthoni hang' : `${n} félhanggal a tonika fölött: ${interval}`,
			home: 'Lejátszás, utána a tonika',
			all: 'A skála lejátszása',
			predict: {
				prompt: 'A C-dúrból természetes C-moll lesz. Mi történik a 3. fokkal?',
				options: ['Egy félhanggal lejjebb kerül', 'Egy félhanggal feljebb kerül', 'Nem változik'],
				explain: 'Az E-ből Eb lesz. Váltsd át fent a skálát, és figyeld a 3. fokot.'
			},
			challenge: {
				prompt: 'Mutasd meg fent a G-dúr 3. fokát, aztán ellenőrizd.',
				hint: 'Állítsd a tonikát G-re, a skálát dúrra, majd nyomd meg a 3-ast.',
				explain: 'G, A, B: a G-dúr 3. foka a B, 4 félhanggal a tonika fölött.'
			},
			takeaway: 'A fok a hang szerepe a skálában. A hangnem változik, a szerep marad.',
			formula: 'Dúr: 1 2 3 4 5 6 7 · természetes moll: 1 2 b3 4 5 b6 b7',
			guitar:
				'Először a tonikát keresd meg, aztán tanuld meg, hol van onnan a 3. és az 5. fok. Ezek a távolságok minden hangnemben ugyanazok.'
		},
		triads: {
			title: 'Hármashangzatok építése',
			description:
				'Hogyan lesz három hangból dúr, moll, szűkített vagy bővített akkord, és mi a megfordítás?',
			question: 'Miért lesz az 1–3–5-ből akkord?',
			explanation:
				'A hármashangzat két egymásra rakott terc: alaphang, terc és kvint. Ha egy skálából minden második hangot veszed, pont ezt kapod, például C–E–G. A fajtája két dolgon múlik. Ha a terc 4 félhanggal van az alaphang fölött, az akkord dúr, ha 3-mal, akkor moll. A kvint általában 7 félhangra van. Ha a mollban 6-ra szűkíted, szűkített hármast kapsz, ha a dúrban 8-ra tágítod, bővítettet.',
			deeper: [
				{
					title: 'Egy akkord, két képlet',
					text: 'Az 1–3–5 fokképlet azt mondja meg, milyen betűt és szerepet kapnak a hangok, a 0–4–7 félhangképlet azt, milyen messze vannak az alaphangtól. A dúr 1–3–5, illetve 0–4–7, a moll 1–b3–5, illetve 0–3–7, a szűkített 1–b3–b5, illetve 0–3–6, a bővített 1–3–#5, illetve 0–4–8. Az elsővel nevezed meg a hangokat, a másodikkal találod meg őket a nyakon.'
				},
				{
					title: 'Miért Eb van a C-mollban, és nem D#?',
					text: 'A terc három betűt fog át: C–D–E. Bármelyik C akkord terce tehát valamilyen E. A kis terc egy félhanggal mélyebb az E-nél, ez az Eb. A D# ugyanaz a bund, de a C–D# a betűi szerint szekund, és így leírva az akkord már nem látszana egymásra rakott terceknek.'
				},
				{
					title: 'Nagy vagy kis terc van alul?',
					text: 'A dúr hármas egy nagy terc (4), fölötte egy kis terc (3). A moll ugyanez fordítva: előbb 3, aztán 4. Mindkettő összege tiszta kvint, vagyis 7. Két kis terc szűkített hármast ad (6), két nagy terc bővítettet (8). Ezzel meg is van az összes mód, ahogy két ilyen terc egymásra rakható.'
				},
				{
					title: 'Megfordítások',
					text: 'Az akkord neve ugyanaz marad, bármelyik hangja van legalul. Ha az alaphang, alaphelyzet, ha a terc, 1. megfordítás, ha a kvint, 2. megfordítás. A hangok ugyanazok, de a színe más, és simábban kapcsolódhat a következő akkordhoz. Az akkordjelölésben perjellel írjuk: a C/E egy C-dúr, E basszussal.'
				},
				{
					title: 'Miért van hat hang egy gitárakkordban?',
					text: 'Egy nyitott C vagy egy barré akkord is csak hármashangzat. A három hang egyszerűen más oktávokban is megszólal. A nyitott C az A húrtól felfelé C E G C E: két C, két E és egy G. A kettőzéstől teltebb lesz a hangzás, de az akkord nem változik.'
				}
			],
			use: 'Húzd arrébb a tercet vagy a kvintet a félhangskálán, vagy válassz akkordtípust.',
			predict: {
				prompt: 'Egy dúr hármasnak csak a tercét viszed lejjebb egy félhanggal. Mit kapsz?',
				options: ['Moll hármast', 'Szűkített hármast', 'Bővített hármast'],
				explain:
					'A 0–4–7-ből 0–3–7 lesz. Csak a terc mozdul, az alaphang és a kvint a helyén marad.'
			},
			challenge: {
				prompt: 'Alakítsd fent a C-dúrt C-mollá egyetlen hang elmozdításával, aztán ellenőrizd.',
				hint: 'Az alaphang és a kvint marad. A tercet vidd 4-ről 3 félhangra.',
				explain: 'A C–E–G-ből C–Eb–G lett. Egyetlen hangtól moll lett az akkord.'
			},
			takeaway: 'A hármashangzat alaphang, terc és kvint. A terc dönti el, hogy dúr vagy moll.',
			formula: 'Dúr 0-4-7 · moll 0-3-7 · szűkített 0-3-6 · bővített 0-4-8',
			guitar:
				'Játssz le egy hármashangzatot három szomszédos húron, mindhárom megfordításban. Kis formák, az egész nyakon használhatók.'
		},
		sevenths: {
			title: 'Szeptimakkordok',
			description:
				'Mit ad egy hármashangzathoz még egy terc? A maj7, a 7, az m7 és a többi, hangról hangra összehasonlítva.',
			question: 'Mi változik, ha még egy tercet ráteszünk?',
			explanation:
				'Ha egy hármashangzatra még egy tercet raksz, eljutsz a szeptimig: 1–3–5–7. Már négy hang szól együtt, és az akkord színesebb lesz. A két legfontosabb hang a terc és a szeptim. Dúr hármas nagy szeptimmel (11 félhang): maj7. Kis szeptimmel (10 félhang) domináns szeptimakkord, a jele egyszerűen 7. Moll hármas kis szeptimmel: m7. Egyetlen félhang elég, hogy az egyikből a másik legyen.',
			deeper: [
				{
					title: 'A hat gyakori fajta',
					text: 'A maj7 képlete 1–3–5–7 (0-4-7-11), a domináns 7-é 1–3–5–b7 (0-4-7-10), az m7-é 1–b3–5–b7 (0-3-7-10). A nagy szeptimes moll akkord 1–b3–5–7 (0-3-7-11). A félszűkített, vagyis m7b5, 1–b3–b5–b7 (0-3-6-10), a dim7 pedig 1–b3–b5–bb7 (0-3-6-9).'
				},
				{
					title: 'Hogyan olvasd a jeleket?',
					text: 'A sima 7 mindig kis szeptimet jelent: a C7-ben Bb van. A nagy szeptimet külön ki kell írni: a Cmaj7-ben B van. Az m a tercre vonatkozik: a Cm7-ben kis terc és kis szeptim van. A jel tehát külön írja le a tercet és a szeptimet, így érthetők az olyan nevek is, mint a Cm(maj7).'
				},
				{
					title: 'Miért van a dim7-ben két bé?',
					text: 'Egy C akkord szeptime csak valamilyen B lehet. A Cdim7-ben 9 félhanggal van az alaphang fölött, eggyel mélyebben, mint a Bb, ezért Bbb-nek írjuk. Úgy szól, mint az A, és sok kottában egyszerűen A áll. A pontos írásmód azt mutatja, hogy az akkord tercekből épül: C–Eb–Gb–Bbb.'
				},
				{
					title: 'A domináns akkord feszültsége',
					text: 'A G7-ben (G B D F) a terc, a B, és a szeptim, az F tritónuszra van egymástól. Sok stílusban ez a feszültség a C akkordon oldódik: a B fellép a C-re, az F le az E-re. A jazzben, a popban és a klasszikus zenében ez erős szokás. A bluesban viszont egy domináns akkord maga is lehet az otthon, és nem kell sehová mennie.'
				},
				{
					title: 'Mit lehet kihagyni?',
					text: 'Négy hangnál és négy ujjnál gyakran ki kell hagyni valamit. A tiszta kvint adja a legkevesebbet a jelleghez, ezért általában az marad ki először. A terc és a szeptim mondja meg, milyen az akkord, és ha a basszus játssza az alaphangot, sokszor ez a kettő is elég. Az ilyen kis fogásokat shell voicingnak hívják.'
				}
			],
			use: 'Mozdíts el egy hangot félhanggal, és nézd meg, mivé alakul az akkord. Alatta egy másikkal is összehasonlíthatod.',
			compare: 'Összehasonlítás ezzel',
			changed: 'változott',
			same: 'Ez a kettő ugyanaz az akkord.',
			hear: 'Egyik, aztán a másik',
			predict: {
				prompt: 'Hány hangban különbözik a Cmaj7 és a C7?',
				options: ['Egyben', 'Kettőben', 'Háromban'],
				explain: 'Csak a szeptimben: a Cmaj7-ben B, a C7-ben Bb. Az alatta lévő hármas ugyanaz.'
			},
			challenge: {
				prompt: 'Alakítsd fent a Cmaj7-et C7-té, aztán ellenőrizd.',
				hint: 'A hármashangzat marad. A szeptimet vidd 11-ről 10 félhangra.',
				explain: 'A B-ből Bb lett: a C–E–G–Bb a C7, egy domináns szeptimakkord.'
			},
			takeaway: 'A terc és a szeptim mondja meg, milyen szeptimakkordot hallasz.',
			formula: 'maj7 0-4-7-11 · 7 0-4-7-10 · m7 0-3-7-10 · m7b5 0-3-6-10 · dim7 0-3-6-9',
			guitar:
				'A szűken rakott szeptimakkordok gyakran nagyot nyújtanak. A gitárfogások ezért szétszórják a hangokat, vagy kihagyják a kvintet, ahogy az Akkordok oldalon is látod.'
		},
		arpeggios: {
			title: 'Arpeggiók és akkordhangok',
			description:
				'Ugyanaz az akkord hangonként: sorrendek, helyek a nyakon, és a körülötte lévő skálahangok.',
			question: 'Miért ugyanaz az akkord az arpeggio, csak másképp játszva?',
			explanation:
				'Ha egy akkord hangjait egymás után játszod le, az arpeggio. A hangok ugyanazok, csak az időzítés más. Szólóhoz ezért hasznos: egy akkordhang a saját akkordja fölött biztosan illik, és a hallgató ritmusgitár nélkül is hallja a harmóniát. A skála többi hangja sem rossz. Átvezetnek az egyik akkordhangról a másikra, feszültséget és színt adnak. A lényeg, hogy tudd, melyik melyik.',
			deeper: [
				{
					title: 'Akkordhangok és a köztük lévők',
					text: 'A G7 fölött az akkordhangok: G B D F. A köré illő skála ehhez hozzáteszi az A-t, a C-t és az E-t. Játszd le lassan a skálát az akkord fölött: egyes hangok megnyugszanak, mások tovább akarnak menni. Kapcsold be fent a skálát, és hasonlítsd össze a karikázott hangokat a többivel. Ugyanaz a hang az egyik akkord fölött akkordhang, a következő fölött átmenő hang lehet.'
				},
				{
					title: 'Célozd meg a tercet és a szeptimet',
					text: 'Az alaphang és a kvint sok akkordhoz illik, de a terc és a szeptim pontosan megmutatja, melyik szól. Ha a dallamod akkordváltáskor ezek egyikére érkezik, a harmónia azonnal érthető. Dm7-ről G7-re például a Dm7 C hangjának (ez a szeptime) csak egy félhangot kell lelépnie a B-re, a G7 tercére.'
				},
				{
					title: 'Bármilyen sorrend, bármilyen kezdőhang',
					text: 'Az arpeggiónak nem kell az alaphangról indulnia, és nem kell egyenesen felfelé haladnia. Kezdheted a tercen, átugorhatsz egy hangot, majd visszaléphetsz, vagy félúton irányt válthatsz. Amíg a hangok ugyanazok, az akkord is az. Gyakorold minden akkordhangról, mert szóló közben ritkán leszel éppen az alaphangon.'
				},
				{
					title: 'Arpeggio vagy skála?',
					text: 'Mindkettő kell. Az arpeggio nagyobbakat ugrik és kirajzolja az akkordot, a skála lépésekben halad és összeköt. Egyszerűen kombinálhatod őket: felfelé arpeggio, lefelé skála, vagy tegyél minden akkordhang elé egy skálahangot.'
				},
				{
					title: 'Tippek a pengető kéznek',
					text: 'Gyakran csak egy hang jut egy húrra, ezért váltott pengetésnél folyton húrt kell váltani. Kezdd lassan, szigorúan váltott pengetéssel, aztán próbáld ki a sweepet: egyetlen folyamatos mozdulat a húrokon egy irányba. Minden ujjadat emeld el a hangja után, hogy a hangok ne csengjenek össze akkorddá.'
				}
			],
			use: 'Válassz akkordot és sorrendet, és told az öt bundos ablakot a nyakon.',
			order: 'Sorrend',
			orders: {
				up: 'Fel',
				down: 'Le',
				updown: 'Fel és le',
				broken: 'Ugrálva'
			},
			start: 'Kezdőhang',
			show: 'Mutasd',
			views: { chord: 'Akkordhangok', scale: 'A skálával együtt' },
			around: (root, scale) => `Egy skála, amely illik köré: ${root} ${scale}`,
			window: (from, to) => `${from}–${to}. bund`,
			nothing: 'A választott kezdőhang nincs ebben az ablakban. Told arrébb, vagy válassz másikat.',
			predict: {
				prompt: 'A Cmaj7 hangjait fentről lefelé játszod le, nem lentről felfelé. Mi ez?',
				options: ['Továbbra is Cmaj7', 'Egy másik akkord', 'Egy skála'],
				explain: 'A sorrend nem változtat az akkordon: a B–G–E–C ugyanaz a négy hang.'
			},
			challenge: {
				prompt: 'Melyik két hang a G7 terce és szeptime?',
				hint: 'Számolj tercenként G-től: G, B, D, F. Ezek az 1, 3, 5 és 7.',
				explain: 'A B a terc, az F a kis szeptim (b7). Ettől a kettőtől szól a G7 G7-nek.',
				notes: 'Választható hangok'
			},
			takeaway: 'Az arpeggio időben szétterített akkord: ugyanazok a hangok, egymás után.',
			formula: 'Arpeggio = akkordhangok bármilyen sorrendben · a skála többi hangja összeköti őket',
			guitar:
				'Tanulj meg egy arpeggióformát ahhoz az akkordfogáshoz és skálafekvéshez, amelyet már ismersz. Ugyanazon a helyen vannak a nyakon.'
		},
		keys: {
			title: 'Hangnemek és diatonikus akkordok',
			description:
				'Hogyan lesz egy dúr skálából hét akkord, mit jelentenek a római számok, és hogyan lesz az akkordokból akkordmenet?',
			question: 'Hogyan ad egy skála hét akkordot?',
			explanation:
				'Indulj a dúr skála bármelyik hangjáról, vedd minden második hangot, és kész egy akkord. Ha ezt mind a hét fokról megteszed, megkapod a hangnem hét akkordját, ezek a diatonikus akkordok. A skála lépései nem egyformák, ezért a tercek is különböznek, és nem lesz minden akkord dúr. A minta minden dúr hangnemben ugyanaz: az I, a IV és az V dúr, a ii, a iii és a vi moll, a vii° szűkített. Római számokkal a hangnem megnevezése nélkül is leírhatsz egy dalt.',
			deeper: [
				{
					title: 'A skála és a hangnem nem ugyanaz',
					text: 'A skála hangok készlete. A hangnem azt mondja meg, melyik hangot és akkordot érezzük otthonnak, és hogyan viszonyul hozzá a többi. A C-dúr és a természetes A-moll ugyanazt a hét hangot használja, de az a dal, amely az Am-en nyugszik meg, A-mollban van. A hangnem nem is tiltja meg a többi hangot: sok dal kölcsönöz néhányat.'
				},
				{
					title: 'A római számok olvasása',
					text: 'A szám az akkord alaphangjának foka. A nagybetű dúrt, a kisbetű mollt jelent, a ° szűkítettet. Szeptimakkordokkal a dúr hangnem ezt adja: Imaj7, ii7, iii7, IVmaj7, V7, vi7 és viiø7, ahol a ø félszűkítettet jelent. Nagy terc és kis szeptim együtt csak az V. fokon van, ezért egy domináns szeptimakkord erősen utal a hangnemre.'
				},
				{
					title: 'Három gyakori szerep',
					text: 'Az akkordokat gyakran aszerint csoportosítják, mire hajlamosak. Az I, és sokszor a vi meg a iii, otthonos. A IV és a ii eltávolodik. Az V és a vii° feszültséget épít, amely gyakran visszavezet. Ezért szól az I–IV–V–I kerek kis történetnek. Ezek sok stílus szokásai, nem szabályok, és rengeteg jó dal mást csinál.'
				},
				{
					title: 'Hangnemváltás',
					text: 'Az I–V–vi–IV C-dúrban C–G–Am–F. G-dúrban G–D–Em–C. A római számok maradnak, az akkordok együtt változnak. Ha egy dal túl magas az énekesnek, írd le a számokat, válassz új tonikát, és olvasd le az akkordokat. Próbáld ki fent: építs egy akkordmenetet, aztán csak a hangnemet változtasd meg.'
				},
				{
					title: 'Sima akkordváltások',
					text: 'A szomszédos akkordoknak sokszor vannak közös hangjaik. A C (C E G) és az Am (A C E) két hangja közös, így csak egynek kell elmozdulnia. A fenti lejátszó ilyen közeli fogásokat keres, nem ugrik minden akkordnál. Gitáron ugyanezt éred el, ha egymáshoz közeli megfordításokat választasz.'
				}
			],
			use: 'Nyomj meg egy fokot, és látod, hogyan jön ki az akkordja a skálából. Utána töltsd ki a négy helyet a listákkal, vagy húzz oda egy akkordot.',
			degree: 'A hangnem akkordjai',
			size: 'Akkordméret',
			sizes: { triads: 'Hármashangzatok', sevenths: 'Szeptimakkordok' },
			stack: 'A skála minden második hangja',
			picked: 'benne van az akkordban',
			result: (numeral, symbol, notes) => `${numeral} = ${symbol}: ${notes}`,
			progression: 'Akkordmenet',
			slot: (n) => `${n}. akkord`,
			tempo: 'Tempó',
			play: 'Az akkordmenet lejátszása',
			predict: {
				prompt: 'Lejátszod az I–IV–V-öt C-ben, aztán átviszed G-be. Mi marad ugyanaz?',
				options: ['A római számok és az akkordok fajtája', 'Az akkordok neve', 'A hangok'],
				explain:
					'A C–F–G-ből G–C–D lesz. A nevek és a hangok mások, de ez is I–IV–V, mind dúr akkord.'
			},
			challenge: {
				prompt: 'Melyik három dúr hármashangzat diatonikus a C-dúrban?',
				hint: 'Dúr hangnemben az I, a IV és az V a dúr akkord.',
				explain: 'I = C, IV = F, V = G. A többi diatonikus hármas: Dm, Em, Am és Bdim.',
				chords: 'Választható akkordok'
			},
			takeaway: 'Hét fokból hét akkord lesz, és a mintájuk minden dúr hangnemben ugyanaz.',
			formula: 'I ii iii IV V vi vii° · Imaj7 ii7 iii7 IVmaj7 V7 vi7 viiø7',
			guitar:
				'Tanuld meg az I, a IV és az V helyét az E és az A húron lévő alaphangtól, és rengeteg dalt el tudsz kísérni bármilyen hangnemben.'
		},
		playground: {
			title: 'Rakd össze',
			description:
				'Minden egy helyen: válassz hangnemet és akkordot, játssz hangokat a nyakon, és nézd meg, melyik mit csinál.',
			question: 'El tudod magyarázni, mit játszol?',
			explanation:
				'Itt áll össze minden, amit eddig tanultál. Válassz egy hangnemet és egy akkordját, aztán nyomj meg hangokat a nyakon, és építs belőlük egy rövid dallamot. Minden hangnál négy dolgot látsz: a nevét, a fokát a skálában, a szerepét az akkordban és a távolságát az akkord alaphangjától. Egy hang, több válasz, és mind igaz, csak máshonnan nézik. Ha a saját lickjeidről is el tudod mondani ezeket, tudod, miért működnek.',
			deeper: [
				{
					title: 'Skálafok vagy akkordhang?',
					text: 'Mindkettő számol, csak máshonnan. G-dúrban a C a 4. fok, G-től számolva. A D7 fölött ugyanez a C a b7, D-től számolva. A fok a hangnemről szól, az akkordbeli szerep erről a pillanatról. Hagyd meg fent a hangnemet, és válts akkordot: a fokok maradnak, a szerepek változnak.'
				},
				{
					title: 'Hogyan elemezz egy licket?',
					text: 'Először keresd meg a hangnemet, aztán az akkordot, amely alatta szól. Írd fel minden hang szerepét, és nézd meg, hol kezdődik, hol végződik, és mi esik a hangsúlyos ütésekre. Ezek nagyon gyakran akkordhangok, a köztük lévők pedig a skála lépései. Így bármelyik hangnembe átviheted, és más akkordokhoz is hozzáigazíthatod.'
				},
				{
					title: 'Három kis gyakorlat',
					text: 'Egy: játssz csak akkordhangokat, és mindig másikról indulj. Kettő: kezdd egy akkordon kívüli hanggal, és lépj a legközelebbi akkordhangra. Három: játszd le ugyanazt a négy fokot az I, a IV és az V fölött, és figyeld, hogyan változik a hatásuk.'
				},
				{
					title: 'Merre tovább?',
					text: 'Az alapok megvannak. A Skálák oldalon fekvésekben gyakorolhatod a skálákat, az Akkordok oldalon a fogásokat, a Progressziók oldalon pedig végigjátszhatod az akkordváltásokat. A későbbi témák, például a modusok, a mellékdominánsok vagy az összhangzatos moll, ugyanezekre épülnek: lépésekre, tercekre, fokokra és szerepekre.'
				}
			],
			use: 'Nyomj meg hangokat a fogólapon, és bekerülnek a dallamodba.',
			chord: 'Akkord',
			sevenths: 'Szeptimakkordok',
			line: 'A dallamod',
			empty: 'Még nincs hang. Nyomj meg néhányat a fogólapon.',
			undo: 'Utolsó törlése',
			clear: 'Ürítés',
			chordTone: (label) => `az akkord ${toneHu(label).replace(/^az? /, '')}`,
			passing: 'nem akkordhang',
			degree: (n) => `${n}. fok`,
			fromRoot: (interval) => `az alaphangtól: ${interval}`,
			explain: 'Mi történik itt?',
			story: {
				count: (inside, all, symbol) =>
					inside === all
						? `Minden hang akkordhang (${symbol}), ez tehát egy arpeggio.`
						: inside === 0
							? `Egyik hang sincs benne az akkordban (${symbol}). Fölötte a dallam végig feszült marad.`
							: `${all} hangból ${inside} akkordhang (${symbol}). A többi a köztük lévő skálahang.`,
				start: (note, role) => `Az első hang ${note}: ${role}.`,
				end: (note, role) => `Az utolsó hang ${note}: ${role}.`,
				restful: 'Ha akkordhangon ér véget, az gyakran nyugodtan hangzik.',
				open: 'Ha akkordon kívüli hangon ér véget, az gyakran nyitott, mintha folytatódna.',
				guide: 'A terc és a szeptim is benne van, így a dallamból magából hallani az akkordot.',
				outside: (notes) =>
					`Nincs benne ebben a skálában: ${notes}. Az előző hangnemből vagy hangolásból maradt itt.`
			},
			predict: {
				prompt: 'Ugyanazt a hangot tartod, de az akkord megváltozik alatta. Mi változik?',
				options: ['A szerepe az akkordban', 'A foka a skálában', 'Mindkettő'],
				explain: 'A fokot a tonikától számoljuk, ezért marad. A szerepet az akkord alaphangjától.'
			},
			challenge: {
				prompt:
					'G-dúrban válaszd ki a V7 akkordot, és játszd le a négy hangját arpeggióként, az alaphangtól felfelé. Aztán ellenőrizd.',
				hint: 'A G-dúr V7 akkordja a D7: D, F#, A, C. Ürítsd ki a dallamot, és nyomd meg ezt a négyet sorban.',
				explain:
					'D–F#–A–C: a D7 alaphangja, terce, kvintje és kis szeptime. Ez a G-dúr V7 akkordja.'
			},
			takeaway: 'Minden hangnak van neve, foka és szerepe. Együtt mutatják meg, miért működik.',
			formula: 'Hang · fok a hangnemben · szerep az akkordban · hangköz az alaphangtól',
			guitar:
				'Vegyél elő egy licket, amelyet már tudsz, keresd meg itt a hangnemét és az akkordját, aztán mondd el, melyik hang mit csinál.'
		}
	}
};
