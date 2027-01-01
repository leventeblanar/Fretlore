/** Texts of the Music Theory Basics course. Note names are written as on the fretboard: B, not H. */
import { parseIntervalName, type IntervalInfo } from '../theory/intervals.ts';
import type { QuizQuestion } from '../theory/quiz.ts';
import {
	askHarmonyEn,
	askHarmonyHu,
	explainHarmonyEn,
	explainHarmonyHu,
	harmonyEn,
	harmonyHu,
	optionHarmonyEn,
	optionHarmonyHu
} from './theory-harmony.ts';
import { huNth, huThe, ordinalEn, scaleEn, scaleHu, semitonesEn } from './theory-words.ts';

const EN_NUMBERS = [
	'',
	'unison',
	'second',
	'third',
	'fourth',
	'fifth',
	'sixth',
	'seventh',
	'octave',
	'ninth',
	'tenth',
	'eleventh',
	'twelfth',
	'thirteenth',
	'fourteenth',
	'fifteenth'
];
const EN_QUALITIES: Record<string, string> = {
	P: 'perfect',
	M: 'major',
	m: 'minor',
	A: 'augmented',
	d: 'diminished'
};
const HU_NUMBERS = [
	'',
	'prím',
	'szekund',
	'terc',
	'kvart',
	'kvint',
	'szext',
	'szeptim',
	'oktáv',
	'nóna',
	'decima',
	'undecima',
	'duodecima',
	'tredecima',
	'kvartdecima',
	'kvintdecima'
];
const HU_QUALITIES: Record<string, string> = {
	P: 'tiszta',
	M: 'nagy',
	m: 'kis',
	A: 'bővített',
	d: 'szűkített'
};

type Named = Pick<IntervalInfo, 'quality' | 'number'>;

function intervalEn({ quality, number }: Named): string {
	const times = quality.length > 1 ? 'doubly ' : '';
	const name = EN_NUMBERS[number] ?? String(number);
	if (quality === 'P' && (number === 1 || number === 8)) return name;
	return `${times}${EN_QUALITIES[quality[0] ?? 'P'] ?? ''} ${name}`;
}

function intervalHu({ quality, number }: Named): string {
	const times = quality.length > 1 ? 'kétszeresen ' : '';
	const name = HU_NUMBERS[number] ?? String(number);
	return `${times}${HU_QUALITIES[quality[0] ?? 'P'] ?? ''} ${name}`;
}

/** '5P' → the words for it. */
const namedEn = (name: string) => intervalEn(parseIntervalName(name));
const namedHu = (name: string) => intervalHu(parseIntervalName(name));

function askEn(q: QuizQuestion): string {
	switch (q.kind) {
		case 'move':
			return `Which note is ${semitonesEn(Math.abs(q.semitones))} ${q.semitones > 0 ? 'above' : 'below'} ${q.from}?`;
		case 'count':
			return `How many semitones is it from ${q.from} up to the next ${q.to}?`;
		case 'fret':
			return `Which note is at fret ${q.fret} of string ${q.string} (open ${q.open})?`;
		case 'enharmonic':
			return `What is the other name of ${q.note}?`;
		case 'name':
			return `What is the interval from ${q.from} up to ${q.to}?`;
		case 'build':
			return `Which note is a ${namedEn(q.interval)} above ${q.from}?`.replace(
				/ a (?=[aeiou])/,
				' an '
			);
		case 'size':
			return `How many semitones are in a ${namedEn(q.interval)}?`.replace(
				/ a (?=[aeiou])/,
				' an '
			);
		case 'invert':
			return `Turn a ${namedEn(q.interval)} upside down by moving its lower note up an octave. What do you get?`;
		case 'degree':
			return `What is the ${ordinalEn(q.degree)} note of ${scaleEn(q.tonic, q.scale)}?`;
		case 'step':
			return `Going up in ${q.scale === 'major' ? 'a major' : 'a natural minor'} scale, what is step ${q.step}?`;
		case 'spelling':
			return `How do you write the ${ordinalEn(q.degree)} note of ${scaleEn(q.tonic, q.scale)}?`;
		case 'outsider':
			return `Which note is not in ${scaleEn(q.tonic, q.scale)}?`;
		case 'relative':
			return `Which natural minor scale has the same notes as ${q.tonic} major?`;
		default:
			return askHarmonyEn(q);
	}
}

function explainEn(q: QuizQuestion): string {
	const right = q.options[q.answer] ?? '';
	switch (q.kind) {
		case 'move':
			return `Count one fret at a time: ${q.path.join(' – ')}.`;
		case 'count':
			return `Count the steps, not the notes: ${q.path.join(' – ')} is ${semitonesEn(q.path.length - 1)}.`;
		case 'fret':
			return `Fret ${q.fret} is ${semitonesEn(q.fret)} above the open ${q.open}, and that is ${right}.`;
		case 'enharmonic':
			return `${q.note} and ${right} are the same fret, named from the note below or the note above.`;
		case 'name':
			return `From ${q.from} to ${q.to} is ${semitonesEn(q.semitones)}, and the letters ${q.letters.join('–')} make it a ${EN_NUMBERS[q.letters.length] ?? ''}: ${namedEn(right)}.`;
		case 'build':
			return `Count the letters ${q.letters.join('–')}, then set the distance to ${semitonesEn(q.semitones)}: ${right}.`;
		case 'size':
			return `From C it is ${q.example}, ${semitonesEn(Number(right))} up.`;
		case 'invert':
			return `The two numbers add up to 9 and the semitones to 12. Major turns into minor and back; perfect stays perfect.`;
		case 'degree':
		case 'spelling':
		case 'outsider':
			return `${scaleEn(q.tonic, q.scale)}: ${q.notes.join(' ')}. Every letter appears exactly once.`;
		case 'step':
			return `The recipe is ${q.steps.join('-')}, and number ${q.step} in it is ${right}.`;
		case 'relative':
			return `The relative minor starts on the 6th note of the major scale: ${q.notes.join(' ')}.`;
		default:
			return explainHarmonyEn(q);
	}
}

function askHu(q: QuizQuestion): string {
	switch (q.kind) {
		case 'move':
			return `Melyik hang van ${Math.abs(q.semitones)} félhanggal ${huThe(q.from)} ${q.semitones > 0 ? 'fölött' : 'alatt'}?`;
		case 'count':
			return `Hány félhang a távolság felfelé, ha a kezdőhang ${q.from}, a következő célhang pedig ${q.to}?`;
		case 'fret':
			return `Melyik hang szól ${huNth(q.string)} húr ${q.fret}. bundján? (Az üres húr: ${q.open})`;
		case 'enharmonic':
			return `Mi ${huThe(q.note)} másik neve?`;
		case 'name':
			return `Milyen hangköz ${huThe(q.from)} és a fölötte lévő ${q.to} távolsága?`;
		case 'build':
			return `Melyik hang van ${huThe(q.from)} fölött ennyivel: ${namedHu(q.interval)}?`;
		case 'size':
			return `Hány félhang a ${namedHu(q.interval)}?`;
		case 'invert':
			return `Fordítsd meg ezt a hangközt úgy, hogy az alsó hang egy oktávval feljebb kerül: ${namedHu(q.interval)}. Mit kapsz?`;
		case 'degree':
			return `Melyik a skála ${q.degree}. hangja? (${scaleHu(q.tonic, q.scale)})`;
		case 'step':
			return `Mekkora felfelé haladva a ${q.scale === 'major' ? 'dúr' : 'természetes moll'} skála ${q.step}. lépése?`;
		case 'spelling':
			return `Hogyan írod le a skála ${q.degree}. hangját? (${scaleHu(q.tonic, q.scale)})`;
		case 'outsider':
			return `Melyik hang nincs benne ebben a skálában: ${scaleHu(q.tonic, q.scale)}?`;
		case 'relative':
			return `Melyik természetes moll skála hangjai egyeznek meg ezzel: ${q.tonic}-dúr?`;
		default:
			return askHarmonyHu(q);
	}
}

function explainHu(q: QuizQuestion): string {
	const right = q.options[q.answer] ?? '';
	switch (q.kind) {
		case 'move':
			return `Számolj bundonként: ${q.path.join(' – ')}.`;
		case 'count':
			return `A lépéseket számold, ne a hangokat: ${q.path.join(' – ')}, ez ${q.path.length - 1} félhang.`;
		case 'fret':
			return `Ez a bund ${q.fret} félhanggal van az üres húr (${q.open}) fölött, a hang tehát ${right}.`;
		case 'enharmonic':
			return `${q.note} és ${right} ugyanaz a bund, csak az egyik az alsó, a másik a felső szomszédjáról kapta a nevét.`;
		case 'name':
			return `A távolság ${q.semitones} félhang, a betűk pedig ${q.letters.join('–')}, vagyis ${HU_NUMBERS[q.letters.length] ?? ''}. Együtt: ${namedHu(right)}.`;
		case 'build':
			return `Számold le a betűket: ${q.letters.join('–')}, aztán állítsd be a távolságot ${q.semitones} félhangra: ${right}.`;
		case 'size':
			return `C-ről indulva ez ${huThe(q.example)}, ${right} félhanggal feljebb.`;
		case 'invert':
			return 'A két sorszám összege 9, a félhangoké 12. A nagyból kicsi lesz és fordítva, a tiszta tiszta marad.';
		case 'degree':
		case 'spelling':
		case 'outsider':
			return `A skála (${scaleHu(q.tonic, q.scale)}) hangjai: ${q.notes.join(' ')}. Minden betű pontosan egyszer szerepel.`;
		case 'step':
			return `A recept ${q.steps.join('-')}, ebben ${huNth(q.step)} szám: ${right}.`;
		case 'relative':
			return `A párhuzamos moll a dúr skála 6. hangjáról indul: ${q.notes.join(' ')}.`;
		default:
			return explainHarmonyHu(q);
	}
}

const BASIC_KINDS: ReadonlySet<string> = new Set([
	'move',
	'count',
	'fret',
	'enharmonic',
	'build',
	'size',
	'degree',
	'spelling',
	'outsider'
]);

/** An answer as the learner reads it. */
function optionEn(q: QuizQuestion, option: string): string {
	if (q.kind === 'name' || q.kind === 'invert') return namedEn(option);
	if (q.kind === 'step') return option === '2' ? 'Whole step' : 'Half step';
	if (q.kind === 'relative') return `${option} minor`;
	return BASIC_KINDS.has(q.kind)
		? option
		: optionHarmonyEn(q as Parameters<typeof optionHarmonyEn>[0], option);
}
function optionHu(q: QuizQuestion, option: string): string {
	if (q.kind === 'name' || q.kind === 'invert') return namedHu(option);
	if (q.kind === 'step') return option === '2' ? 'Egész lépés' : 'Fél lépés';
	if (q.kind === 'relative') return `${option}-moll`;
	return BASIC_KINDS.has(q.kind)
		? option
		: optionHarmonyHu(q as Parameters<typeof optionHarmonyHu>[0], option);
}

export const theoryEn = {
	nav: 'Music Theory Basics',
	title: 'What You Need to Know',
	lead: 'Learn why scales, chords and arpeggios work, not just where to put your fingers.',
	how: 'Short lessons you can play with: change something, hear it, and see it on the neck. You do not need to read music.',
	path: 'Lessons',
	lesson: (n: number) => `Lesson ${n}`,
	progress: (done: number, all: number) => `${done} of ${all} lessons completed`,
	status: { explored: 'Started', completed: 'Completed' },
	home: {
		title: 'New to music theory?',
		start: 'Start with the basics',
		continue: (title: string) => `Continue: ${title}`,
		again: 'Revisit the lessons'
	},
	shell: {
		deeper: 'Go deeper',
		reference: 'Reference table',
		experiment: 'Try it out',
		predict: 'What do you think?',
		challenge: 'Your turn',
		takeaway: 'Take it with you',
		formula: 'Formula',
		guitar: 'On the guitar',
		check: 'Check',
		hint: 'Hint',
		right: 'That’s it!',
		wrong: 'Not yet. Try again.',
		finish: 'Mark as completed',
		finished: 'Lesson completed',
		previous: 'Previous lesson',
		next: 'Next lesson',
		all: 'All lessons',
		open: {
			scales: 'Open in the Scales page',
			chords: 'Open in the Chords page',
			arpeggios: 'Open in the Arpeggios page',
			progressions: 'Open in the Progressions page'
		}
	},
	sound: { mute: 'Mute', unmute: 'Unmute', volume: 'Lesson volume' },
	play: 'Play',
	stop: 'Stop',
	piano: 'Piano keyboard',
	ring: 'The twelve notes in a circle',
	less: (label: string) => `${label}: one less`,
	more: (label: string) => `${label}: one more`,
	semitones: semitonesEn,
	otherNotes: 'not selected',
	noteNames: 'Note names',
	interval: intervalEn,
	reset: {
		start: 'Reset progress',
		ask: 'Every lesson will count as not started. Reset?',
		confirm: 'Yes, reset',
		cancel: 'Cancel'
	},
	quiz: {
		title: 'Test yourself',
		intro: (count: number, pass: number) =>
			`${count} questions, different every time. With ${pass} right answers the lesson is completed. You can try as often as you like.`,
		start: 'Start the test',
		question: (n: number, of: number) => `Question ${n} of ${of}`,
		right: 'Right!',
		wrong: (answer: string) => `Not quite. The answer is ${answer}.`,
		next: 'Next question',
		finish: 'See the result',
		result: (right: number, of: number) => `${right} of ${of} right`,
		passed: 'You know this. On to the next one!',
		failed: 'Nearly there. Look at the explanations again, or practise the ones you missed.',
		mistakes: 'Practise the missed ones',
		again: 'New test',
		ask: askEn,
		explain: explainEn,
		option: optionEn
	},
	lessons: {
		notes: {
			title: 'Notes & Semitones',
			description:
				'Why there are twelve notes and what one fret is worth, on a guitar string and a piano side by side.',
			question: 'Why are there twelve notes, and what is one fret worth?',
			explanation:
				'The smallest step on the guitar is one fret. That distance is a semitone. Climb one string fret by fret and after twelve semitones you are back at the note you started from, only higher: that is the octave, and from there the names repeat. So there are twelve different notes. On the piano the next key, black or white, is also one semitone away. Between E and F, and between B and C, there is no black key, because those pairs are only a semitone apart.',
			deeper: [
				{
					title: 'Why exactly twelve?',
					text: 'An octave is a doubling: the string vibrates twice as fast at the 12th fret as it does open, and the ear hears that as the same note, higher. Today’s usual tuning system, equal temperament, splits this doubling into twelve equal ratios, so every fret raises the pitch by about 6%. That is why the frets get closer together towards the body, and why a shape sounds right wherever you move it.'
				},
				{
					title: 'Seven letters, five notes in between',
					text: 'The letters A to G name seven notes. Between most of them there is one more fret: A–B, C–D, D–E, F–G and G–A are two frets apart. E–F and B–C are one fret apart. Seven letters and five notes in between make twelve. Learn these two exceptions and you can work out any note on the neck from an open string. On the low E string, for example: E, F at fret 1, G at 3, A at 5, B at 7, C at 8, D at 10, and E again at 12.'
				},
				{
					title: 'One fret, two names',
					text: 'A sharp (#) raises a letter by one semitone, a flat (b) lowers it by one. The note between C and D is therefore C# or Db: the same fret and the same sound under two names, which is called enharmonic. The scale or chord around it decides which name is right. Even E# exists: it sounds like F, but F# major needs it, because there the letter F is already used by F#.'
				},
				{
					title: 'The same note on the next string',
					text: 'In standard tuning each string is 5 semitones above the one below it, except the B string, which is only 4 above G. So the note at fret 5 is the same as the next open string, and on the G string it is fret 4. In the same way, any note can be found on the next higher string 5 frets lower, or 4 frets lower from G to B.'
				}
			],
			start: 'Starting note',
			up: 'Semitones up',
			names: { sharp: 'Sharps (#)', flat: 'Flats (b)', none: 'Hidden' },
			result: (from: string, n: number, to: string) =>
				n === 12
					? `${from} + 12 semitones = ${to} again, one octave higher`
					: `${from} + ${semitonesEn(n)} = ${to}`,
			use: 'Press a key or a fret to start from it. In the circle, choose where to arrive.',
			predict: {
				prompt: 'You play a note, then the 12th fret of the same string. What do you hear?',
				options: ['The same note, higher', 'A completely different note', 'The same note, lower'],
				explain:
					'Twelve frets are twelve semitones, a full octave. Set the counter to 12 to hear it.'
			},
			challenge: {
				first: 'Start on E and move up one semitone. Where do you arrive?',
				firstWhy: 'There is nothing between E and F, so the next fret after E is F.',
				second: 'Start on B and move up one semitone. Where do you arrive?',
				secondWhy: 'B and C are neighbours too. C is the next fret after B.'
			},
			takeaway: 'One fret is one semitone, and after twelve of them the notes start again.',
			formula: '1 fret = 1 semitone · 12 semitones = 1 octave',
			guitar:
				'The same note is waiting for you in several places. The bright dots on the other strings show where.'
		},
		intervals: {
			title: 'Intervals',
			description:
				'What the distance between two notes is called, how it sounds and how it looks on the fretboard.',
			question: 'What is the distance between two notes?',
			explanation:
				'The distance between two notes is called an interval. You can count it in semitones, but it also has a name, such as a major third or a perfect fifth. Play the notes one after the other and you have a melodic interval; play them together and it is a harmonic one. The distance stays the same. What matters to your ear is mostly this distance, so the same interval is easy to recognise from any starting note.',
			deeper: [
				{
					title: 'How the name is built',
					text: 'The number counts the letters, both ends included. C–D–E–F–G is five letters, so any C to any G is some kind of fifth. The semitones decide which kind. Example: E to G#. The letters E–F–G make a third, the distance is 4 semitones, so it is a major third. E to Ab is also 4 semitones, but it spans four letters, so it is written as a diminished fourth, even though it sounds the same.'
				},
				{
					title: 'Perfect, major, minor',
					text: 'Unisons, fourths, fifths and octaves have one basic size, called perfect. Seconds, thirds, sixths and sevenths have two: major, and one semitone smaller, minor. Make a perfect or major interval one semitone wider and it is augmented. Make a perfect or minor one a semitone narrower and it is diminished. From the tonic of a major scale up to its other notes, every interval is either perfect or major, which makes that scale a handy ruler.'
				},
				{
					title: 'Turning it upside down',
					text: 'Move the lower note up an octave and you get the inversion. C–E is a major third, E–C a minor sixth. The numbers always add up to 9 and the semitones to 12. Major becomes minor, minor becomes major, augmented becomes diminished, and perfect stays perfect. On the guitar this tells you that a fifth up and a fourth down lead to the same note.'
				},
				{
					title: 'How they feel',
					text: 'Octaves and fifths sound open and stable. Thirds and sixths sound warm, and the third is what makes a chord major or minor. Seconds, sevenths and the tritone (6 semitones) carry more tension. These are common impressions and not rules: in blues or jazz a seventh can be a perfectly restful sound. Use the Together button and listen for yourself.'
				},
				{
					title: 'Beyond the octave',
					text: 'Wider intervals go on counting: an octave plus a second is a ninth, an octave plus a third is a tenth. Add 7 to the number, because the octave note is counted in both. This is where chord names such as C9 or C11 come from.'
				}
			],
			from: 'First note',
			distance: 'Distance',
			direction: 'Direction',
			up: 'Up',
			down: 'Down',
			range: 'Range',
			within: 'Within an octave',
			beyond: 'Beyond the octave',
			spelling: 'Other spelling',
			apart: 'One after the other',
			together: 'Together',
			shape: (i: number, n: number, string: string) => `Shape ${i} of ${n}, from string ${string}`,
			use: 'Drag either marker around the circle, or press a note to move the second one there.',
			predict: {
				prompt: 'Move the first note but keep the distance. What happens to the interval’s name?',
				options: ['It stays the same', 'It changes with the first note'],
				explain:
					'The name describes the distance, not the place. Change the first note above and watch: the notes change, the interval does not.'
			},
			challenge: {
				prompt: 'Build a perfect fifth upwards from C in the experiment above, then check it.',
				hint: 'Count five letters from C: C, D, E, F, G. The distance is 7 semitones.',
				explain:
					'C to G is a perfect fifth, 7 semitones. Add the octave and you have a power chord.'
			},
			takeaway: 'An interval is a distance, and it keeps its sound from any starting note.',
			formula: 'Perfect fifth = 7 semitones · major third = 4 · minor third = 3',
			guitar:
				'An interval is a shape you can move. In standard tuning it shifts by one fret when it crosses from the G to the B string, because those two are tuned closer together.'
		},
		scales: {
			title: 'Building Scales',
			description:
				'Build a major or minor scale from whole and half steps, and see it on the piano and the neck.',
			question: 'Why does C major contain these seven notes?',
			explanation:
				'A scale is a set of notes arranged around a home note, the tonic. What makes it major is the recipe of steps between the notes: whole, whole, half, whole, whole, whole, half. A whole step is two frets, a half step is one. Start the recipe on C and you get C D E F G A B. Start it on G and the notes change, but it is still a major scale. Natural minor uses the same steps in a different order.',
			deeper: [
				{
					title: 'Why the recipe closes',
					text: 'The seven steps add up to twelve semitones, so the last one lands on the tonic an octave higher and the pattern can start again. Five whole steps and two half steps always give twelve. Put them in another order and you get another scale, such as Dorian or Mixolydian. If the total is not twelve, the pattern misses the octave, and it does not repeat as a seven-note scale does.'
				},
				{
					title: 'A worked example: D major',
					text: 'Start on D. A whole step up is E, another whole step is F#, because F is only one fret above E. A half step: G. Whole: A. Whole: B. Whole: C#, because C is only one fret above B. The last half step brings you back to D. The result is D E F# G A B C#, with two sharps, and no letter was skipped.'
				},
				{
					title: 'One letter each',
					text: 'In a seven-note scale every letter is used once. That is why the fourth note of F major is Bb and not A#: the letter A is already taken by the third note, and B would be missing. The sound would be the same, but intervals and chords would get misleading names.'
				},
				{
					title: 'What makes it minor',
					text: 'Compare C major with C natural minor: C D E F G A B and C D Eb F G Ab Bb. Three notes are a semitone lower, the 3rd, the 6th and the 7th. The 3rd has the strongest effect on the character. There are other minor scales too: harmonic minor raises the 7th again, and melodic minor raises the 6th and the 7th.'
				},
				{
					title: 'Same notes, different home',
					text: 'A natural minor has exactly the same notes as C major, but it is centred on A. Such a pair is called relative: the relative minor starts on the 6th note of the major scale, three frets below its tonic. So a scale is more than a set of notes or a shape on the neck. It also matters which note feels like home.'
				}
			],
			tonic: 'Tonic',
			preset: 'Recipe',
			presets: { major: 'Major', aeolian: 'Natural minor', custom: 'My own' },
			labels: { name: 'Notes', interval: 'Degrees' },
			steps: 'Steps of the scale',
			step: (n: number, size: number) =>
				`Step ${n}: ${size === 2 ? 'whole step, 2 semitones' : 'half step, 1 semitone'}`,
			whole: 'W',
			half: 'H',
			legend: 'W = whole step (2 frets) · H = half step (1 fret). Press a step to change it.',
			total: (n: number) => `Total: ${n} of 12 semitones`,
			isScale: (name: string) => `This is ${name}.`,
			unnamed: 'It reaches the octave: a seven-note scale.',
			short: (n: number) =>
				`An experiment: it stops ${semitonesEn(n)} short of the octave, so it is not a full seven-note scale.`,
			long: (n: number) =>
				`An experiment: it overshoots the octave by ${semitonesEn(n)}, so it is not a regular seven-note scale.`,
			up: 'Play up',
			down: 'Play down',
			use: 'Change a step and every note after it moves.',
			noLink: 'The Scales page does not have this pattern. Build a known scale to open it there.',
			predict: {
				prompt: 'Keep the major recipe but start it on G instead of C. Which note will be new?',
				options: ['F#', 'Bb', 'None, the notes stay the same'],
				explain:
					'The seventh note has to be a half step below G, and that is F#. Set the tonic to G to see it.'
			},
			challenge: {
				prompt: 'These are all whole steps. Turn them into the major scale.',
				hint: 'The two half steps are between notes 3 and 4, and between 7 and the octave.',
				explain: 'W W H W W W H: two whole steps and a half, then three whole steps and a half.'
			},
			takeaway: 'A scale is a recipe of steps. The tonic can change, the recipe stays.',
			formula: 'Major: 2-2-1-2-2-2-1 · natural minor: 2-1-2-2-1-2-2',
			guitar:
				'Play the recipe on one string: two frets for a whole step, one for a half. Then find the same notes across the strings.'
		},
		...harmonyEn.lessons
	},
	table: {
		semitones: 'Semitones',
		interval: 'Interval',
		fromC: 'From C',
		major: 'Major',
		minor: 'Same notes: minor'
	},
	chord: harmonyEn.chord,
	degreeNames: harmonyEn.degreeNames
};

export const theoryHu: typeof theoryEn = {
	nav: 'Zeneelméleti alapok',
	title: 'Amit tudnod kell',
	lead: 'Értsd meg, miért működnek a skálák, akkordok és arpeggiók, ne csak azt, hová tedd az ujjad.',
	how: 'Rövid, kipróbálható leckék: változtass valamin, hallgasd meg, és nézd meg a nyakon. Kottát olvasni nem kell hozzá.',
	path: 'Leckék',
	lesson: (n) => `${n}. lecke`,
	progress: (done, all) => `${done} / ${all} lecke kész`,
	status: { explored: 'Elkezdve', completed: 'Kész' },
	home: {
		title: 'Új neked a zeneelmélet?',
		start: 'Kezdd az alapokkal',
		continue: (title) => `Folytatás: ${title}`,
		again: 'Leckék átismétlése'
	},
	shell: {
		deeper: 'Mélyebben',
		reference: 'Táblázat',
		experiment: 'Próbáld ki',
		predict: 'Mit gondolsz?',
		challenge: 'Te jössz',
		takeaway: 'Ezt vidd magaddal',
		formula: 'Képlet',
		guitar: 'Gitáron',
		check: 'Ellenőrzés',
		hint: 'Segítség',
		right: 'Ez az!',
		wrong: 'Még nem. Próbáld újra!',
		finish: 'Megjelölés késznek',
		finished: 'A lecke kész',
		previous: 'Előző lecke',
		next: 'Következő lecke',
		all: 'Összes lecke',
		open: {
			scales: 'Megnyitás a Skálák oldalon',
			chords: 'Megnyitás az Akkordok oldalon',
			arpeggios: 'Megnyitás az Arpeggiók oldalon',
			progressions: 'Megnyitás a Progressziók oldalon'
		}
	},
	sound: { mute: 'Némítás', unmute: 'Hang bekapcsolása', volume: 'A leckék hangereje' },
	play: 'Lejátszás',
	stop: 'Leállítás',
	piano: 'Zongorabillentyűzet',
	ring: 'A tizenkét hang körben',
	less: (label) => `${label}: eggyel kevesebb`,
	more: (label) => `${label}: eggyel több`,
	semitones: (n) => `${n} félhang`,
	otherNotes: 'nincs kiválasztva',
	noteNames: 'Hangnevek',
	interval: intervalHu,
	reset: {
		start: 'Haladás törlése',
		ask: 'Minden lecke újra elkezdetlennek számít majd. Törlöd?',
		confirm: 'Igen, törlöm',
		cancel: 'Mégse'
	},
	quiz: {
		title: 'Teszteld magad',
		intro: (count, pass) =>
			`${count} kérdés, minden alkalommal más. ${pass} jó válasszal kész a lecke. Annyiszor próbálod, ahányszor szeretnéd.`,
		start: 'Teszt indítása',
		question: (n, of) => `${n}. kérdés / ${of}`,
		right: 'Így van!',
		wrong: (answer) => `Nem egészen. A helyes válasz: ${answer}.`,
		next: 'Következő kérdés',
		finish: 'Eredmény',
		result: (right, of) => `${of} kérdésből ${right} jó`,
		passed: 'Ezt már tudod. Jöhet a következő!',
		failed:
			'Már majdnem megvan. Nézd át újra a magyarázatokat, vagy gyakorold azt, ami nem sikerült.',
		mistakes: 'Hibásak gyakorlása',
		again: 'Új teszt',
		ask: askHu,
		explain: explainHu,
		option: optionHu
	},
	lessons: {
		notes: {
			title: 'Hangok és félhangok',
			description:
				'Miért van tizenkét hang, és mennyit ér egy bund? Gitárhúron és zongorán egymás mellett.',
			question: 'Miért van tizenkét hang, és mennyit ér egy bund?',
			explanation:
				'A gitáron a legkisebb lépés egy bund. Ez a távolság a félhang. Ha egy húron bundonként haladsz felfelé, tizenkét félhang után ugyanahhoz a hanghoz érsz, csak magasabban: ez az oktáv, és innen a nevek ismétlődnek. Ezért van tizenkét különböző hang. A zongorán is egy félhangra van a következő billentyű, akár fekete, akár fehér. Az E és az F, valamint a B és a C között nincs fekete billentyű, mert ezek csak egy félhangra vannak egymástól.',
			deeper: [
				{
					title: 'Miért pont tizenkettő?',
					text: 'Az oktáv kétszerezés: a 12. bundon a húr kétszer olyan gyorsan rezeg, mint üresen, és a fülünk ezt ugyanannak a hangnak hallja, csak magasabban. A ma megszokott hangolás, az egyenletes temperálás ezt a kétszerezést tizenkét egyenlő arányú lépésre osztja, így minden bund nagyjából 6%-kal emeli a hangot. Ezért sűrűsödnek a bundok a test felé, és ezért szól jól egy fogás bárhová tolva.'
				},
				{
					title: 'Hét betű, öt köztes hang',
					text: 'Az A-tól G-ig tartó betűk hét hangot neveznek meg. A legtöbb között van még egy bund: az A–B, C–D, D–E, F–G és G–A két bundra van egymástól. Az E–F és a B–C csak egyre. Hét betű és öt köztes hang, ez összesen tizenkettő. Ha ezt a két kivételt megjegyzed, bármelyik hangot ki tudod számolni az üres húrtól. A mély E húron például: E, az 1. bundon F, a 3.-on G, az 5.-en A, a 7.-en B, a 8.-on C, a 10.-en D, a 12.-en megint E.'
				},
				{
					title: 'Egy bund, két név',
					text: 'A kereszt (#) egy félhanggal emeli, a bé (b) egy félhanggal süllyeszti a hangot. A C és a D közötti hang ezért C# vagy Db: ugyanaz a bund, ugyanaz a hang, két néven. Ezt hívják enharmonikus hangnak. Hogy melyik név a helyes, a körülötte lévő skála vagy akkord dönti el. Még E# is létezik: F-nek hangzik, de az F#-dúrban szükség van rá, mert ott az F betűt már az F# használja.'
				},
				{
					title: 'B vagy H?',
					text: 'A fogólapon és a leckékben nemzetközi hangnevek állnak: a B a magyar H, a Bb pedig a magyar B. Ha magyar kottából vagy tankönyvből tanulsz, erre figyelj, mert ott a B egy félhanggal mélyebb hangot jelent.'
				},
				{
					title: 'Ugyanaz a hang a következő húron',
					text: 'Normál hangolásban minden húr 5 félhanggal magasabb az alatta lévőnél, kivéve a B húrt, amely csak 4-gyel van a G fölött. Ezért az 5. bund hangja megegyezik a következő üres húréval, a G húron pedig a 4. bundé. Ugyanígy bármelyik hangot megtalálod a következő, magasabb húron 5 bunddal lejjebb, a G-ről a B-re lépve pedig 4-gyel lejjebb.'
				}
			],
			start: 'Kezdőhang',
			up: 'Félhangok felfelé',
			names: { sharp: 'Kereszttel (#)', flat: 'Bével (b)', none: 'Rejtve' },
			result: (from, n, to) =>
				n === 12
					? `${from} + 12 félhang = megint ${to}, egy oktávval feljebb`
					: `${from} + ${n} félhang = ${to}`,
			use: 'Nyomj meg egy billentyűt vagy bundot, és onnan indulsz. A körben azt választhatod ki, hová érkezz.',
			predict: {
				prompt:
					'Megszólaltatsz egy hangot, majd ugyanazon a húron 12 bunddal feljebb is. Mit hallasz?',
				options: [
					'Ugyanazt a hangot, magasabban',
					'Teljesen más hangot',
					'Ugyanazt a hangot, mélyebben'
				],
				explain:
					'Tizenkét bund tizenkét félhang, vagyis egy teljes oktáv. Állítsd a számlálót 12-re, és meghallod.'
			},
			challenge: {
				first: 'Indulj E-ről, és lépj feljebb egy félhanggal. Hová érkezel?',
				firstWhy: 'Az E és az F között nincs semmi, így az E utáni bund már az F.',
				second: 'Indulj B-ről, és lépj feljebb egy félhanggal. Hová érkezel?',
				secondWhy: 'A B és a C is szomszédok. A B utáni bund a C.'
			},
			takeaway: 'Egy bund egy félhang, és tizenkettő után a hangok elölről kezdődnek.',
			formula: '1 bund = 1 félhang · 12 félhang = 1 oktáv',
			guitar:
				'Ugyanaz a hang több helyen is megvan a nyakon. A többi húron a világos pontok mutatják, hol.'
		},
		intervals: {
			title: 'Hangközök',
			description: 'Hogy hívják két hang távolságát, hogyan szól, és hogyan néz ki a fogólapon?',
			question: 'Mekkora a távolság két hang között?',
			explanation:
				'Két hang távolságát hangköznek hívjuk. Megszámolhatod félhangokban, de neve is van, például nagy terc vagy tiszta kvint. Ha a két hang egymás után szól, dallami hangköz, ha egyszerre, akkor harmóniai. A távolság közben ugyanaz marad. A füled leginkább ezt a távolságot figyeli, ezért ugyanaz a hangköz bármilyen kezdőhangról könnyen felismerhető.',
			deeper: [
				{
					title: 'Hogyan áll össze a név?',
					text: 'A név alapja a betűk száma, mindkét véget beleértve. A C–D–E–F–G öt betű, ezért bármilyen C és bármilyen G között valamilyen kvint van. Hogy milyen, azt a félhangok döntik el. Példa: E és G#. Az E–F–G három betű, tehát terc, a távolság 4 félhang, vagyis nagy terc. Az E és az Ab között is 4 félhang van, de ez négy betűt fog át, ezért szűkített kvartnak írjuk, bár ugyanúgy szól.'
				},
				{
					title: 'Tiszta, nagy, kis',
					text: 'A prímnek, a kvartnak, a kvintnek és az oktávnak egy alapmérete van, ez a tiszta. A szekundnak, a tercnek, a szextnek és a szeptimnek kettő: a nagy és az egy félhanggal szűkebb kis. Ha egy tiszta vagy nagy hangköz egy félhanggal tágabb, bővített. Ha egy tiszta vagy kis hangköz egy félhanggal szűkebb, szűkített. A dúr skála tonikájától felfelé minden hangköz tiszta vagy nagy, ezért ez a skála jó mérőszalag.'
				},
				{
					title: 'Megfordítva',
					text: 'Ha az alsó hangot egy oktávval feljebb viszed, a hangköz megfordítását kapod. A C–E nagy terc, az E–C kis szext. A sorszámok összege mindig 9, a félhangoké 12. A nagyból kicsi lesz, a kicsiből nagy, a bővítettből szűkített, a tiszta pedig tiszta marad. Gitáron ez azt jelenti, hogy egy kvint felfelé és egy kvart lefelé ugyanahhoz a hangnévhez vezet.'
				},
				{
					title: 'Milyen érzést keltenek?',
					text: 'Az oktáv és a kvint nyitott, stabil hangzás. A terc és a szext melegebb, és a terc dönti el, hogy egy akkord dúr vagy moll. A szekundban, a szeptimben és a tritónuszban (6 félhang) több a feszültség. Ezek gyakori benyomások, nem szabályok: a bluesban vagy a jazzben egy szeptim teljesen nyugodtan is szólhat. Nyomd meg az Egyszerre gombot, és hallgasd meg magad.'
				},
				{
					title: 'Az oktávon túl',
					text: 'A nagyobb hangközöknél tovább számolunk: egy oktáv meg egy szekund a nóna, egy oktáv meg egy terc a decima. A sorszámhoz 7-et adj hozzá, mert az oktáv hangját mindkét rész beleszámolja. Innen jönnek az olyan akkordnevek, mint a C9 vagy a C11.'
				}
			],
			from: 'Első hang',
			distance: 'Távolság',
			direction: 'Irány',
			up: 'Fel',
			down: 'Le',
			range: 'Tartomány',
			within: 'Oktávon belül',
			beyond: 'Oktávon túl',
			spelling: 'Másik írásmód',
			apart: 'Egymás után',
			together: 'Egyszerre',
			shape: (i, n, string) => `${i}. / ${n} forma, kezdőhúr: ${string}`,
			use: 'Húzd körbe bármelyik jelölőt, vagy nyomj meg egy hangot, és a második oda ugrik.',
			predict: {
				prompt: 'Helyezd át az első hangot úgy, hogy a távolság marad. Mi lesz a hangköz nevével?',
				options: ['Ugyanaz marad', 'Az első hanggal együtt változik'],
				explain:
					'A név a távolságot írja le, nem a helyet. Változtasd meg fent az első hangot: a hangok mások lesznek, a hangköz nem.'
			},
			challenge: {
				prompt: 'Építs fent tiszta kvintet C-ről felfelé, aztán ellenőrizd.',
				hint: 'Számolj öt betűt C-től: C, D, E, F, G. A távolság 7 félhang.',
				explain: 'A C–G tiszta kvint, 7 félhang. Ha hozzáteszed az oktávot, kész a power chord.'
			},
			takeaway: 'A hangköz távolság, és bármelyik hangról indítod, ugyanúgy szól.',
			formula: 'Tiszta kvint = 7 félhang · nagy terc = 4 · kis terc = 3',
			guitar:
				'A hangköz egy eltolható forma. Normál hangolásban egy bunddal arrébb kerül, amikor a G húrról a B húrra lép át, mert ez a két húr közelebb van egymáshoz hangolva.'
		},
		scales: {
			title: 'Skálák építése',
			description:
				'Építs dúr vagy moll skálát egész és fél lépésekből, és nézd meg a zongorán és a nyakon.',
			question: 'Miért pont ez a hét hang van a C-dúrban?',
			explanation:
				'A skála olyan hangok sora, amelyek egy otthonos hang, a tonika köré rendeződnek. Dúrrá a hangok közötti lépések receptje teszi: egész, egész, fél, egész, egész, egész, fél. Az egész lépés két bund, a fél lépés egy. C-ről indítva a hangok: C D E F G A B. G-ről indítva mások a hangok, de az is dúr skála. A természetes moll ugyanezeket a lépéseket más sorrendben használja.',
			deeper: [
				{
					title: 'Miért jön ki a recept?',
					text: 'A hét lépés összege tizenkét félhang, ezért az utolsó egy oktávval feljebb érkezik vissza a tonikára, és a minta kezdődhet elölről. Öt egész és két fél lépés mindig tizenkettő. Más sorrendben más skálát kapsz, például dórt vagy mixolídet. Ha az összeg nem tizenkettő, a minta elvéti az oktávot, és nem ismétlődik úgy, mint egy hétfokú skála.'
				},
				{
					title: 'Kidolgozott példa: D-dúr',
					text: 'Indulj D-ről. Egy egész lépéssel feljebb van az E, még egy egésszel az F#, mert az F csak egy bundra van az E-től. Fél lépés: G. Egész: A. Egész: B. Egész: C#, mert a C csak egy bundra van a B-től. Az utolsó fél lépés visszavisz a D-re. Az eredmény D E F# G A B C#, két kereszttel, és egyetlen betű sem maradt ki.'
				},
				{
					title: 'Minden betű egyszer',
					text: 'Egy hétfokú skálában minden betű egyszer szerepel. Ezért Bb az F-dúr negyedik hangja, és nem A#: az A betűt már a harmadik hang használja, a B pedig kimaradna. A hangzás ugyanaz lenne, de a hangközök és az akkordok félrevezető nevet kapnának.'
				},
				{
					title: 'Mitől lesz moll?',
					text: 'Hasonlítsd össze a C-dúrt és a természetes C-mollt: C D E F G A B és C D Eb F G Ab Bb. Három hang került egy félhanggal lejjebb: a 3., a 6. és a 7. A jelleget leginkább a 3. hang adja. Más moll skálák is vannak: az összhangzatos moll visszaemeli a 7. hangot, a dallamos moll a 6.-at és a 7.-et is.'
				},
				{
					title: 'Ugyanazok a hangok, más otthon',
					text: 'A természetes A-moll hangjai pontosan ugyanazok, mint a C-dúréi, csak a középpontja az A. Az ilyen párokat párhuzamos hangnemeknek hívják: a párhuzamos moll a dúr skála 6. hangjáról indul, a tonika alatt három bunddal. Egy skála tehát több, mint hangok halmaza vagy egy forma a nyakon. Az is számít, melyik hangot érzed otthonnak.'
				}
			],
			tonic: 'Tonika',
			preset: 'Recept',
			presets: { major: 'Dúr', aeolian: 'Természetes moll', custom: 'Saját' },
			labels: { name: 'Hangok', interval: 'Fokok' },
			steps: 'A skála lépései',
			step: (n, size) =>
				`${n}. lépés: ${size === 2 ? 'egész lépés, 2 félhang' : 'fél lépés, 1 félhang'}`,
			whole: 'egész',
			half: 'fél',
			legend: 'Egész lépés = 2 bund · fél lépés = 1 bund. Nyomj meg egy lépést, és átvált.',
			total: (n) => `Összesen: ${n} / 12 félhang`,
			isScale: (name) => `A neve: ${name}.`,
			unnamed: 'Kijön az oktáv: ez egy hétfokú skála.',
			short: (n) =>
				`Kísérlet: ${n} félhang hiányzik az oktávig, ezért ez nem teljes hétfokú skála.`,
			long: (n) =>
				`Kísérlet: ${n} félhanggal túlmegy az oktávon, ezért ez nem szabályos hétfokú skála.`,
			up: 'Lejátszás felfelé',
			down: 'Lejátszás lefelé',
			use: 'Ha megváltoztatsz egy lépést, minden utána jövő hang elmozdul.',
			noLink: 'Ez a minta nincs meg a Skálák oldalon. Építs ismert skálát, és ott is megnyithatod.',
			predict: {
				prompt: 'Maradjon a dúr recept, de C helyett G-ről induljon. Melyik hang lesz új?',
				options: ['F#', 'Bb', 'Egyik sem, a hangok maradnak'],
				explain:
					'A hetedik hangnak fél lépéssel a G alatt kell lennie, és ez az F#. Állítsd a tonikát G-re, és meglátod.'
			},
			challenge: {
				prompt: 'Itt minden lépés egész. Alakítsd át dúr skálává!',
				hint: 'A két fél lépés a 3. és a 4. hang, illetve a 7. hang és az oktáv között van.',
				explain: 'Két egész és egy fél, aztán három egész és egy fél.'
			},
			takeaway: 'A skála lépések receptje. A tonika változhat, a recept marad.',
			formula: 'Dúr: 2-2-1-2-2-2-1 · természetes moll: 2-1-2-2-1-2-2',
			guitar:
				'Játszd le a receptet egy húron: egész lépésre két bund, fél lépésre egy. Aztán keresd meg ugyanezeket a hangokat a többi húron is.'
		},
		...harmonyHu.lessons
	},
	table: {
		semitones: 'Félhang',
		interval: 'Hangköz',
		fromC: 'C-ről',
		major: 'Dúr',
		minor: 'Azonos hangú moll'
	},
	chord: harmonyHu.chord,
	degreeNames: harmonyHu.degreeNames
};
