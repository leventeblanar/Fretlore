import { scaleNames } from './scale-names.ts';
import { theoryEn, theoryHu } from './theory.ts';
import type { PositionName } from '../theory/positions.ts';
import type { StringName } from './strings.ts';

const ordinal = (n: number) => {
	const tens = n % 100;
	if (tens >= 11 && tens <= 13) return `${n}th`;
	return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
};

/** The highest string is written in lower case, as guitarists do: 'e (1st)'. */
const enNote = (r: StringName) => (r.highest ? r.note.toLowerCase() : r.note);
/** 'A (5th)', 'e (1st)'. */
const enShort = (r: StringName) => `${enNote(r)} (${ordinal(r.number)})`;
/** With the definite article, for running text: 'the A (5th) string', 'the low E (6th) string'. */
const enString = (r: StringName) => `the ${r.lowest ? 'low ' : ''}${enShort(r)} string`;

const EN_TUNINGS: Record<string, string> = {
	standard: 'Standard (E)',
	'eb-standard': 'E♭ standard',
	'd-standard': 'D standard',
	'drop-d': 'Drop D',
	'drop-c': 'Drop C',
	dadgad: 'DADGAD',
	'open-g': 'Open G',
	'open-d': 'Open D',
	'seven-standard': '7-string standard (B)',
	'seven-drop-a': '7-string drop A',
	'eight-standard': '8-string standard (F♯)',
	'eight-drop-e': '8-string drop E',
	custom: 'Custom'
};

const en = {
	theory: theoryEn,
	/** Link preview (Open Graph) descriptions, one per page. */
	meta: {
		home: 'Scales, chords, arpeggios and chord progressions on a true-to-scale guitar fretboard, for 6, 7 and 8-string guitars in any tuning.',
		scales:
			'Every scale on a true-to-scale guitar fretboard: positions, CAGED shapes and the notes of any key, in any tuning.',
		chords: 'Chord voicings across the whole guitar neck, with diagrams and sound, in any tuning.',
		arpeggios:
			'Arpeggio patterns for every three- and four-note chord: positions, CAGED, two-string and tapping runs, with fingerings.',
		progressions:
			'Build a chord progression from the diatonic chords of a key and practise it with the metronome, as arpeggios or as chords in every position of the neck.',
		contact: 'Send feedback, bug reports or ideas about FretNoesis.'
	},
	nav: {
		label: 'Main navigation',
		home: 'Home',
		contact: 'Contact',
		group: 'Practice',
		scales: 'Scales',
		chords: 'Chords',
		arpeggios: 'Arpeggios',
		progressions: 'Progressions',
		soon: 'soon',
		openMenu: 'Open menu',
		closeMenu: 'Close menu',
		samples: 'Sound samples',
		language: 'Language'
	},
	home: {
		title: 'Learn the fretboard, not just the shapes',
		lead: 'FretNoesis shows scales, chords, arpeggios and chord progressions on a true-to-scale guitar neck, so you can see how they connect across the whole fretboard.',
		purposeTitle: 'What is it for?',
		purpose:
			'It is a free practice tool for guitarists: pick a key and a scale or chord, see every note on the neck, hear it played, and practise it with the metronome. It works with 6, 7 and 8-string guitars and alternate tunings.',
		feedbackTitle: 'Feedback',
		feedback: 'Found a bug or missing something? Send feedback from the Contact page.',
		start: 'Start with scales'
	},
	contact: {
		title: 'Contact',
		lead: 'Found a bug, have an idea, or just want to say hi? Write a few lines and I will get back to you.',
		email: 'Your email',
		message: 'Message',
		send: 'Send',
		sending: 'Sending…',
		sent: 'Thanks! Your message has been sent.',
		failed: 'Sorry, the message could not be sent. Please try again later.'
	},
	backing: {
		title: 'Backing track',
		short: 'Backing',
		settings: 'Backing track settings',
		close: 'Close backing track',
		start: 'Start backing track',
		stop: 'Stop backing track',
		style: 'Style',
		styles: {
			rock: 'Rock/pop',
			shuffle: 'Blues shuffle',
			ballad: 'Slow ballad',
			bossa: 'Bossa nova',
			swing: 'Swing'
		} as Record<string, string>,
		tempo: (from: number, to: number) => `Feels best at ${from}–${to} BPM.`,
		plan: 'Chords',
		plans: {
			vamp: 'Vamp',
			static: 'One chord',
			oneFourFive: 'Three chords',
			twoFiveOne: 'Cadence',
			pop: 'Four chords',
			blues: '12-bar blues'
		} as Record<string, string>,
		bars: 'Bars of the backing track',
		instruments: 'Instruments',
		parts: { guitar: 'Guitar', bass: 'Bass', drums: 'Drums' } as Record<string, string>,
		volume: 'Backing volume',
		hint: 'One bar of count-in, in the metronome’s tempo and time signature. A new key or chord comes in on the next bar.',
		unavailable: 'Some sounds could not be loaded, so parts of the backing may be missing.',
		openProgression: 'Open in Progressions'
	},
	metronome: {
		start: 'Start metronome',
		stop: 'Stop metronome',
		startShort: 'Start',
		stopShort: 'Stop',
		title: 'Metronome',
		settings: 'Metronome settings',
		close: 'Close metronome',
		tempo: 'Tempo (BPM)',
		slower: 'Slower (hold to jump by 10)',
		faster: 'Faster (hold to jump by 10)',
		tempoHint: 'Drag the number up or down, or click it to type.',
		meter: 'Time signature',
		volume: 'Volume'
	},
	board: {
		/** Accessible name of the fretboard, prefixing what it shows. */
		name: 'Guitar fretboard',
		describe: (frets: number, tuning: { name: string; strings: readonly string[] }) =>
			`Guitar fretboard, ${tuning.strings.length} strings, ${frets} frets, ${tuning.name === 'custom' ? `tuned ${tuning.strings.join(' ')}` : `${EN_TUNINGS[tuning.name] ?? tuning.name} tuning`}`,
		stringShort: enShort,
		outside: 'outside the position',
		clickable: 'Clickable notes',
		scaleNotes: 'Scale notes',
		openString: 'open string',
		fret: (n: number) => `fret ${n}`,
		string: (n: number) => `string ${n}`,
		degree: (n: number) => `degree ${n}`
	},
	common: {
		space: 'Space',
		previousPosition: 'Previous position',
		nextPosition: 'Next position',
		labels: 'Labels',
		labelsName: 'Note labels',
		note: 'Note',
		interval: 'Interval',
		degree: 'Degree',
		legend: 'Legend',
		root: 'Root',
		third: 'Third',
		seventh: 'Seventh',
		otherScaleNotes: 'Other scale notes',
		otherChordTones: 'Other chord tones',
		outside: 'Outside the position',
		route: 'Route',
		sounding: 'Note now sounding',
		whereOnNeck: 'Where on the neck',
		positionOnNeck: 'Position on the neck',
		region: 'Region',
		regionOnNeck: 'Region on the neck',
		open: 'Open',
		tempo: 'Tempo',
		slow: 'Slow',
		medium: 'Medium',
		fast: 'Fast',
		play: 'Play',
		pause: 'Pause',
		sound: 'Sound',
		mute: 'Mute',
		unmute: 'Unmute',
		key: 'Key',
		keyWheel: 'Key (circle of fifths)',
		scale: 'Scale',
		scaleType: 'Scale type',
		scaleDegrees: 'Scale degrees',
		chord: 'Chord',
		chordType: 'Chord type',
		chordTones: 'Chord tones',
		/** A scale degree in a list: '3rd degree'. */
		degreeN: (n: number) => `${ordinal(n)} degree`,
		/** A fret range: 'frets 5–9'. */
		frets: (min: number, max: number) => `frets ${min}–${max}`
	},
	tuning: {
		label: 'Tuning',
		settings: 'Tuning settings',
		preset: 'Preset',
		names: EN_TUNINGS,
		noteName: (note: string) => note,
		group: (n: number) => `${n} strings`,
		strings: 'Strings, lowest first',
		up: (s: StringName) => `Tune ${enString(s)} up a semitone`,
		down: (s: StringName) => `Tune ${enString(s)} down a semitone`,
		addLow: 'Add a low string',
		removeLow: 'Remove the lowest string',
		reset: 'Back to standard',
		hint: 'Each string goes up or down a semitone. Two strings cannot share a pitch.'
	},
	positions: {
		legend: 'Position',
		wholeNeck: 'Whole neck',
		everyNote: 'every note',
		name: (p: PositionName): string => {
			if (p.kind === 'pattern') return `Position ${p.n}`;
			if (p.kind === 'symmetric')
				return `Shape${p.of > 1 ? ` ${p.n}` : ''} · ${p.from === '1' ? 'root' : p.from}`;
			if (p.kind === 'shape') return `${p.shape} shape`;
			if (p.kind === 'grid') return `From the ${p.label} fret`;
			return p.interval === 1 ? 'From the root' : `From the ${ordinal(p.interval)}`;
		}
	},
	practice: {
		title: 'Practice',
		exercise: 'Exercise',
		off: 'Off',
		octave: 'Full range',
		alternate: 'Alternate direction across positions',
		up: 'Ascending',
		down: 'Descending',
		triples: 'Groups of three',
		quads: 'Groups of four',
		turns: 'Neighbours swapped (2-1-4-3)',
		sixes: 'Groups of six',
		skips: 'Skip one degree',
		sixths: 'Skip four degrees (sixths)',
		fourths: 'Perfect fourth pairs',
		nine: 'Rolling groups of nine',
		missingRun: 'No complete pattern here. Try a different position or scale.',
		loop: 'Loop',
		silent: 'Visual practice only · audio unavailable',
		tempo: 'Practice tempo',
		steps: 'Notes of the exercise in order',
		missing: 'Too few notes in this position.',
		use: 'Try',
		hint: 'One note per beat. Turn on the metronome in the header to hear the pulse.'
	},
	scales: {
		eyebrow: 'Scale',
		frets: 'Frets',
		fretCount: 'Number of frets',
		system: 'System',
		systemName: 'Position system',
		window: '5 frets',
		box: '2 notes/string',
		hand: 'Suggested fingering',
		openPosition: 'Open position',
		easeHint: 'Lowest estimated effort for an ascending run',
		index: 'Index stretch',
		little: 'Little finger stretch',
		shift: 'shift on top two strings',
		threeNps: '3 notes/string',
		hoverHint: 'Hover over a note to highlight every note with the same name.',
		/** Scale id → picker label and the title after the key ('A harmonic minor'). */
		picker: {
			family: 'Group',
			branch: 'Subgroup',
			item: 'Scale',
			quick: 'Frequent',
			back: 'Back',
			close: 'Close',
			details: 'Scale details',
			title: 'Key and scale',
			families: {
				foundations: 'Essential scales',
				pentas: 'Pentatonics',
				expanded: 'Expanded scales',
				dominants: 'Mixolydian and dominant',
				symmetry: 'Symmetric scales',
				bright: 'Major and Lydian',
				minors: 'Minor families',
				locrians: 'Locrian'
			},
			branches: {
				core: 'Major and minor',
				modes: 'Other modes',
				sixNine: '6/9 variants',
				eleven: '7/11 and 7/♯11',
				dominantNine: 'Dominant 9 and sus',
				minorMajorNine: 'Minor and major 9',
				sevenSix: '7/6 variants',
				blues: '6 notes · blues and related',
				sixEleven: '6 notes · 11 and ♯11',
				nineSix: '6 notes · 9/6',
				added: '7 notes · pentatonic base',
				flatTwo: '♭2 variants',
				sharpTwo: '♯2 variants',
				fourth: 'Altered 4th',
				fifthSixth: '5th and 6th',
				six: '6 notes',
				eight: '8 notes',
				twelve: '12 notes',
				majorFlat: 'Major · ♭2',
				majorSharp: 'Major · ♯2',
				majorOther: 'Major · other',
				lydianFlat: 'Lydian · ♭2',
				lydianSharp: 'Lydian · ♯2',
				lydianOther: 'Lydian · other',
				dorian: 'Dorian',
				aeolian: 'Aeolian and Phrygian',
				melodic: 'Melodic minor',
				perfect: 'Perfect 4th',
				lowered: 'Lowered 4th'
			}
		},
		search: 'Find a scale',
		placeholder: 'Name, alias or formula',
		empty: 'No scales match these filters.',
		clear: 'Clear filters',
		matches: 'Matches',
		aliases: 'Also known as',
		contains: 'Contains chord',
		any: 'Any chord',
		chordTones: 'Chord tones',
		usage: {
			chart: 'Play over',
			practice: 'Practice chords from the scale',
			line: 'Try this over the first chord',
			passing: 'Connect two scale or arpeggio notes with a chromatic passing tone.',
			symmetric: (frets: number, roots: string) =>
				`Symmetric scale · the same shape returns every ${frets} frets. The same notes make this scale from ${roots}.`,
			mode: (name: string, degree: number) => `Mode ${degree} of ${name}`,
			dorian: (root: string) =>
				`For a blues sound, try this over ${root}7 too. The minor third rubs against the chord’s major third.`,
			lydian: (root: string) => `Over ${root}6, hold the raised fourth for a bright #11 sound.`,
			mixolydian: (root: string) =>
				`Over ${root}6, bring out the flat seventh for a darker dominant sound.`,
			altered: 'Use the altered ninths and fifths on a dominant chord before it resolves.',
			sharpFour: 'The raised fourth sounds like a #11 over the dominant seventh.'
		},
		names: {
			...scaleNames('en'),
			major: { label: 'Major (Ionian)', title: 'major' },
			aeolian: { label: 'Natural minor (Aeolian)', title: 'natural minor' },
			'harmonic minor': { label: 'Harmonic minor', title: 'harmonic minor' },
			'melodic minor': { label: 'Melodic minor', title: 'melodic minor' },
			dorian: { label: 'Dorian', title: 'Dorian' },
			phrygian: { label: 'Phrygian', title: 'Phrygian' },
			lydian: { label: 'Lydian', title: 'Lydian' },
			mixolydian: { label: 'Mixolydian', title: 'Mixolydian' },
			locrian: { label: 'Locrian', title: 'Locrian' },
			'major pentatonic': { label: 'Major pentatonic', title: 'major pentatonic' },
			'dominant ninth pentatonic': {
				label: 'Dominant ninth pentatonic',
				title: 'dominant ninth pentatonic'
			},
			'major ninth pentatonic': {
				label: 'Major ninth pentatonic',
				title: 'major ninth pentatonic'
			},
			'minor blues': { label: 'Minor blues', title: 'minor blues' },
			'phrygian dominant': { label: 'Phrygian dominant', title: 'phrygian dominant' },
			'whole tone': { label: 'Whole tone', title: 'whole tone' },
			'half whole diminished': { label: 'Half–whole diminished', title: 'half–whole diminished' },
			'whole half diminished': { label: 'Whole–half diminished', title: 'whole–half diminished' },
			chromatic: { label: 'Chromatic', title: 'chromatic' },
			'minor pentatonic': { label: 'Minor pentatonic', title: 'minor pentatonic' }
		} as Record<string, { label: string; title: string }>
	},
	qualities: {
		search: 'Find a chord',
		empty: 'No matching chord types.',
		families: {
			three: 'Three-note chords',
			sevenths: 'Seventh chords',
			colors: 'Sixths and other colors'
		},
		branches: {
			basic: 'Major and minor',
			fifths: 'Altered fifth',
			suspended: 'Suspended',
			shell: 'Omitted fifth',
			major: 'Major seventh · 7',
			minor: 'Minor seventh · b7',
			diminished: 'Diminished seventh · bb7',
			sixths: 'Sixth chords',
			fourths: 'Fourth-based',
			ninths: 'Added ninths',
			dominant: 'Extended dominants'
		},
		groups: { triads: 'Triads', fourNote: 'Four-note chords', more: 'More' },
		names: {
			maj: 'Major',
			m: 'Minor',
			'7': 'Dominant seventh (7)',
			maj7: 'Major seventh (maj7)',
			m7: 'Minor seventh (m7)',
			mMaj7: 'Minor major seventh',
			m7b5: 'Half-diminished (m7b5)',
			dim: 'Diminished',
			dim7: 'Diminished seventh',
			aug: 'Augmented',
			'maj7#5': 'Augmented major seventh (maj7#5)',
			'6': 'Major sixth (6)',
			m6: 'Minor sixth (m6)',
			sus2: 'sus2',
			sus4: 'sus4'
		} as Record<string, string>
	},
	voicings: {
		legend: 'Voicings',
		rootPosition: 'Root position',
		bass: (note: string) => `Bass: ${note}`,
		inversion: (n: number) => `${ordinal(n)} inversion`
	},
	chords: {
		title: 'Chords',
		eyebrow: 'Chord',
		optional: 'optional',
		notInVoicing: 'not in the voicing',
		notInVoicingLegend: 'Not in the voicing',
		mutedString: 'Muted string',
		boardName: (symbol: string, voicing: string | null) =>
			`Guitar fretboard, ${symbol}${voicing ? `, voicing: ${voicing}` : ''}`,
		view: 'View',
		viewName: 'Find voicings',
		byRegion: 'By region',
		byString: 'By string',
		bassString: 'Bass string',
		voicing: 'Voicing',
		voicingType: 'Voicing type',
		close: (n: number) => `Close (${n} notes)`,
		full: 'Full voicing',
		voicingOnNeck: 'Voicing on the neck',
		inversion: 'Inversion',
		inversionName: 'Filter by inversion',
		inversions: { all: 'All', '0': 'Root', '1': '1st', '2': '2nd', '3': '3rd' },
		openPosition: 'open position (frets 0–4)',
		addedTones: 'Added notes',
		closeHint: (tones: string) =>
			`A close voicing plays only the notes of the basic chord (${tones}), one on each adjacent string. For added notes, switch to a full voicing.`,
		chipsHint: (byString: boolean) =>
			`Notes with a dashed border have no playable voicing ${byString ? 'on this bass string' : 'in this region'}; hover over one to see where there is one.`,
		notOnString: (others: StringName[]) =>
			`Not playable on this string. Try ${others.map(enString).join(', ')}.`,
		notOnAnyString: 'With this note it is not playable on any bass string.',
		nowhere: 'With this note it is not playable anywhere.',
		notHere: (nearest: string) => `Not playable here. Nearest: ${nearest}.`,
		voicingsOnString: (s: StringName) => `Voicings · bass on ${enString(s)}`,
		voicingsIn: (range: string) => `Voicings · ${range}`,
		strum: 'Strum',
		noSuchInversion: (byString: boolean) =>
			`No such inversion ${byString ? 'on this string' : 'in this region'}. Choose the “All” filter.`,
		noneFromString: (s: StringName, symbol: string) => `No playable ${symbol} from ${enString(s)}.`,
		bassOn: (s: StringName) => `Bass on ${enString(s)}`,
		noneOnAnyString: 'Not playable on any bass string within a 4-fret span: try fewer added notes.',
		noneInRegion: (symbol: string) => `No playable ${symbol} in this region.`,
		goTo: (range: string) => `Go to ${range}`,
		noneAnywhere: 'Not playable anywhere within a 4-fret span: try fewer added notes.'
	},
	arpeggios: {
		boardName: (symbol: string, position: string | null) =>
			`Guitar fretboard, ${symbol} arpeggio${position ? `, ${position}` : ''}`,
		route: 'Route',
		previousNote: 'Previous note',
		nextNote: 'Next note',
		restart: 'Back to the start',
		steps: 'Notes of the route in order',
		where: (string: StringName, fret: number) =>
			`${enShort(string)} string, ${fret === 0 ? 'open' : `fret ${fret}`}`,
		step: (n: number, what: string) => `Note ${n}: ${what}`,
		walkHint:
			'Up with the ascending fingering, then back down with the descending one. The small numbers are the fret and the finger.',
		empty: 'Pick a pattern and it walks you through it step by step.',
		family: 'Pattern type',
		families: {
			position: 'Positions',
			caged: 'CAGED',
			'two-string': 'Two-string',
			tapping: 'Tapping'
		} as Record<string, string>,
		familyHints: {
			position: 'One five-fret window per chord tone, starting on the lowest string.',
			caged: 'The five CAGED shapes, each built around a barre-chord shape.',
			'two-string':
				'Two notes per string across the strings: every two strings climb an octave, three octaves in all.',
			tapping:
				'The chord on one string, each chord tone once from the one you start on. Fret and tap the notes as it suits you; switching strings keeps you in the same area of the neck.'
		} as Record<string, string>,
		version: 'Version',
		onLowString: (group: string) => `${group} on the low string`,
		string: 'String',
		stringLabel: enNote,
		onString: (s: StringName) => `On ${enString(s)}`,
		startOn: 'Start on',
		noPatterns: 'No playable pattern of this type for this chord. Try another type.',
		finger: 'Finger',
		fingerN: (n: number) => (n === 0 ? 'open string' : `finger ${n}`),
		symmetricHint: (symbol: string, frets: number) =>
			`${symbol} repeats every ${frets} frets (a ${frets === 3 ? 'minor' : 'major'} third): the same shape fits at each of these places, starting on another chord tone.`
	},
	progressions: {
		title: 'Progressions',
		chooseChord: 'Chord to move on the neck',
		mode: 'Practise as',
		modes: { arpeggios: 'Arpeggios', chords: 'Chords' },
		common: 'Common progressions',
		useCommon: (numerals: string) => `${numerals}: replace the progression`,
		rounds: {
			chooseChord: 'Chords in this position',
			position: (n: number, count: number) => `Position ${n} / ${count}`,
			hint: 'One bar per chord. Every repeat moves to the next position up the neck, then starts again from the lowest. The chords stay close to each other, in whichever inversion is at hand.',
			tight:
				'On three strings a seventh chord cannot have all its notes: the root or the fifth is left out.'
		},
		previousChord: 'Previous chord',
		nextChord: 'Next chord',
		lane: 'Progression',
		clear: 'Clear',
		laneName: 'Chords of the progression',
		item: (n: number, numeral: string, symbol: string) => `Chord ${n}: ${numeral}, ${symbol}`,
		removeItem: (n: number, symbol: string) => `Remove chord ${n} (${symbol})`,
		placeholder: 'Drag the chords below here, or click them: their order is the progression.',
		palette: 'Chords built on the scale degrees',
		add: (numeral: string, symbol: string) => `${numeral}, ${symbol}: add to the progression`,
		paletteHint:
			'Drag the blocks into the progression lane (wherever you want them), or click them to add them at the end. Drag to reorder in the lane; on the keyboard, Shift + arrows move a chord and Delete removes it. To set how a chord is played, pick it above the fretboard or in the lane: its position, strings, length and direction are above the fretboard.',
		/** Under a lane block: '8 × 1/8 · strings 1–3'. */
		summary: (count: number, value: string, strings: string | null) =>
			`${count} × ${value}${strings ? ` · ${strings}` : ''}`,
		stringRange: (high: number, low: number) =>
			high === low ? `string ${high}` : `strings ${high}–${low}`,
		tempoHint:
			'Plays to the metronome tempo; turn on the metronome in the header to hear the beat.',
		run: {
			/** Editor title: 'Chord 2: V7, E7'. */
			title: (n: number, numeral: string, symbol: string) => `Chord ${n}: ${numeral}, ${symbol}`,
			notes: 'Number of notes',
			value: 'Note value',
			values: {
				quarter: '1/4',
				eighth: '1/8',
				sixteenth: '1/16',
				quarterTriplet: '1/4 triplet',
				eighthTriplet: '1/8 triplet',
				sixteenthTriplet: '1/16 triplet'
			},
			lasts: (beats: number) =>
				`${Number.isInteger(beats) ? beats : beats.toFixed(2).replace(/0$/, '')} ${beats === 1 ? 'beat' : 'beats'}`,
			strings: 'Strings',
			allStrings: 'All strings',
			topStrings: (n: number) => `Top ${n}`,
			highest: 'Highest string',
			lowest: 'Lowest string',
			moveStrings: 'Move across the strings',
			higherStrings: 'One string higher',
			lowerStrings: 'One string lower',
			direction: 'Direction',
			directions: { updown: 'Up and down', downup: 'Down and up', up: 'Up', down: 'Down' },
			applyAll: 'Apply to all chords',
			applyAllHint: 'Copy the length, strings and direction to every chord (positions stay).'
		},
		generator: {
			title: 'Random progression',
			chords: 'Chords',
			fewer: 'One chord fewer',
			more: 'One chord more',
			sevenths: 'Seventh chords',
			seventhModes: { none: 'None', some: 'Some', all: 'All' },
			variation: 'Arpeggio variation',
			variations: { none: 'Same', some: 'Some', lots: 'Lots' },
			generate: 'Generate',
			undo: 'Undo',
			/** The metronome's meter: how long each generated chord lasts. */
			meter: (beats: number) =>
				beats >= 3
					? `${beats}/4 from the metronome: one bar per chord. Replaces the progression; every chord stays editable.`
					: `${beats}/4 from the metronome: four beats per chord. Replaces the progression; every chord stays editable.`
		}
	}
};

export type Messages = typeof en;

// Hungarian string names with the article, for running text: 'az A (5.) húr', 'a mély E (6.) húr'.
// B is H in Hungarian, B flat is B.
const huLetter = (note: string) => (note === 'B' ? 'H' : note === 'Bb' ? 'B' : note);
const huNote = (r: StringName) => (r.highest ? huLetter(r.note).toLowerCase() : huLetter(r.note));
const huShort = (r: StringName) => `${huNote(r)} (${r.number}.)`;
// 'az' before a vowel sound: A, E and F (ef) among the note names.
const huArticle = (r: StringName) => {
	const words = `${r.lowest ? 'mély ' : ''}${huShort(r)} húr`;
	return `${/^[AEFaef]/.test(words) ? 'az' : 'a'} ${words}`;
};

const HU_TUNINGS: Record<string, string> = {
	standard: 'Standard (E)',
	'eb-standard': 'Esz standard',
	'd-standard': 'D standard',
	'drop-d': 'Drop D',
	'drop-c': 'Drop C',
	dadgad: 'DADGAD',
	'open-g': 'Open G',
	'open-d': 'Open D',
	'seven-standard': '7 húros standard (H)',
	'seven-drop-a': '7 húros drop A',
	'eight-standard': '8 húros standard (Fisz)',
	'eight-drop-e': '8 húros drop E',
	custom: 'Egyéni'
};
const capitalized = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Hungarian "starting from …" by interval number: 'Tercről'. */
const HU_FROM: Readonly<Record<number, string>> = {
	1: 'Alaphangról',
	2: 'Szekundról',
	3: 'Tercről',
	4: 'Kvartról',
	5: 'Kvintről',
	6: 'Szextről',
	7: 'Szeptimről'
};

const hu: Messages = {
	theory: theoryHu,
	meta: {
		home: 'Skálák, akkordok, arpeggiók és akkordmenetek valódi arányú gitárfogólapon, 6, 7 és 8 húros gitárra, bármilyen hangolásban.',
		scales:
			'Minden skála valódi arányú gitárfogólapon: pozíciók, CAGED-formák és bármely hangnem hangjai, bármilyen hangolásban.',
		chords: 'Akkordfogások a teljes gitárnyakon, diagrammal és hanggal, bármilyen hangolásban.',
		arpeggios:
			'Arpeggiominták minden három- és négyhangú akkordhoz: pozíciók, CAGED, két húron és tappinggel, ujjrenddel.',
		progressions:
			'Rakj össze akkordmenetet egy hangnem diatonikus akkordjaiból, és gyakorold metronómmal, arpeggióként vagy akkordfogásokkal a nyak minden fekvésében.',
		contact: 'Küldj visszajelzést, hibajelentést vagy ötletet a FretNoesisről.'
	},
	nav: {
		label: 'Fő navigáció',
		home: 'Kezdőlap',
		contact: 'Kapcsolat',
		group: 'Gyakorlás',
		scales: 'Skálák',
		chords: 'Akkordok',
		arpeggios: 'Arpeggiók',
		progressions: 'Progressziók',
		soon: 'hamarosan',
		openMenu: 'Menü megnyitása',
		closeMenu: 'Menü bezárása',
		samples: 'Hangminták',
		language: 'Nyelv'
	},
	home: {
		title: 'Ismerd meg a fogólapot, ne csak a fogásokat',
		lead: 'A FretNoesis valódi arányú gitárnyakon mutatja a skálákat, akkordokat, arpeggiókat és akkordmeneteket, így látod, hogyan kapcsolódnak össze a teljes fogólapon.',
		purposeTitle: 'Mire való?',
		purpose:
			'Ingyenes gyakorlóeszköz gitárosoknak: válassz hangnemet és skálát vagy akkordot, nézd meg minden hangját a nyakon, hallgasd meg, és gyakorold metronómmal. 6, 7 és 8 húros gitárral és alternatív hangolásokkal is működik.',
		feedbackTitle: 'Visszajelzés',
		feedback: 'Hibát találtál, vagy hiányzik valami? A Kapcsolat oldalon küldhetsz visszajelzést.',
		start: 'Kezdd a skálákkal'
	},
	contact: {
		title: 'Kapcsolat',
		lead: 'Hibát találtál, van egy ötleted, vagy csak köszönnél? Írj pár sort, és válaszolok.',
		email: 'E-mail-címed',
		message: 'Üzenet',
		send: 'Küldés',
		sending: 'Küldés…',
		sent: 'Köszönöm! Az üzenetedet elküldtük.',
		failed: 'Az üzenetet nem sikerült elküldeni. Próbáld újra később.'
	},
	backing: {
		title: 'Kísérősáv',
		short: 'Kíséret',
		settings: 'Kísérősáv beállításai',
		close: 'Kísérősáv bezárása',
		start: 'Kíséret indítása',
		stop: 'Kíséret megállítása',
		style: 'Stílus',
		styles: {
			rock: 'Rock/pop',
			shuffle: 'Blues shuffle',
			ballad: 'Lassú ballada',
			bossa: 'Bossa nova',
			swing: 'Swing'
		},
		tempo: (from, to) => `${from}–${to} BPM között szól a legjobban.`,
		plan: 'Akkordok',
		plans: {
			vamp: 'Vamp',
			static: 'Egy akkord',
			oneFourFive: 'Három akkord',
			twoFiveOne: 'Kadencia',
			pop: 'Négy akkord',
			blues: '12 ütemes blues'
		},
		bars: 'A kíséret ütemei',
		instruments: 'Hangszerek',
		parts: { guitar: 'Gitár', bass: 'Basszus', drums: 'Dob' },
		volume: 'Kíséret hangereje',
		hint: 'Egy ütem beszámolás után indul, a metronóm tempójában és ütemmutatójával. Az új hangnem vagy akkord a következő ütemtől szól.',
		unavailable: 'Néhány hangot nem sikerült betölteni, ezért a kíséret hiányos lehet.',
		openProgression: 'Megnyitás a Progressziókban'
	},
	metronome: {
		start: 'Metronóm indítása',
		stop: 'Metronóm megállítása',
		startShort: 'Indítás',
		stopShort: 'Megállítás',
		title: 'Metronóm',
		settings: 'Metronóm beállításai',
		close: 'Metronóm bezárása',
		tempo: 'Tempó (BPM)',
		slower: 'Lassabb (nyomva tartva tízesével)',
		faster: 'Gyorsabb (nyomva tartva tízesével)',
		tempoHint: 'Húzd a számot fel vagy le, vagy kattints rá és írd be.',
		meter: 'Ütemmutató',
		volume: 'Hangerő'
	},
	board: {
		name: 'Gitár fogólap',
		describe: (frets, tuning) =>
			`Gitár fogólap, ${tuning.strings.length} húr, ${frets} bund, ${tuning.name === 'custom' ? `hangolás: ${tuning.strings.join(' ')}` : `${HU_TUNINGS[tuning.name] ?? tuning.name} hangolás`}`,
		stringShort: huShort,
		outside: 'fekvésen kívül',
		clickable: 'Kattintható hangok',
		scaleNotes: 'Skálahangok',
		openString: 'üres húr',
		fret: (n) => `${n}. bund`,
		string: (n) => `${n}. húr`,
		degree: (n) => `${n}. fok`
	},
	common: {
		space: 'Szóköz',
		previousPosition: 'Előző fekvés',
		nextPosition: 'Következő fekvés',
		labels: 'Felirat',
		labelsName: 'Hangpontok felirata',
		note: 'Hang',
		interval: 'Intervallum',
		degree: 'Fok',
		legend: 'Jelmagyarázat',
		root: 'Alaphang',
		third: 'Terc',
		seventh: 'Szeptim',
		otherScaleNotes: 'Többi skálahang',
		otherChordTones: 'Többi akkordhang',
		outside: 'Fekvésen kívül',
		route: 'Bejárás',
		sounding: 'Most szóló hang',
		whereOnNeck: 'Hol a nyakon',
		positionOnNeck: 'A fekvés helye a nyakon',
		region: 'Régió',
		regionOnNeck: 'Régió a nyakon',
		open: 'Nyitott',
		tempo: 'Tempó',
		slow: 'Lassú',
		medium: 'Közepes',
		fast: 'Gyors',
		play: 'Lejátszás',
		pause: 'Szünet',
		sound: 'Hang',
		mute: 'Hang kikapcsolása',
		unmute: 'Hang bekapcsolása',
		key: 'Hangnem',
		keyWheel: 'Hangnem (kvintkör)',
		scale: 'Skála',
		scaleType: 'Skálatípus',
		scaleDegrees: 'Skálafokok',
		chord: 'Akkord',
		chordType: 'Akkordtípus',
		chordTones: 'Akkordhangok',
		degreeN: (n) => `${n}. fok`,
		frets: (min, max) => `${min}–${max}. bund`
	},
	tuning: {
		label: 'Hangolás',
		settings: 'Hangolás beállításai',
		preset: 'Előre beállított',
		names: HU_TUNINGS,
		noteName: huLetter,
		group: (n) => `${n} húr`,
		strings: 'Húrok, a legmélyebbtől',
		up: (s) => `${capitalized(huArticle(s))} fél hanggal feljebb`,
		down: (s) => `${capitalized(huArticle(s))} fél hanggal lejjebb`,
		addLow: 'Mély húr hozzáadása',
		removeLow: 'A legmélyebb húr elvétele',
		reset: 'Vissza a standardra',
		hint: 'Minden húr fél hangonként hangolható fel vagy le. Két húr nem lehet ugyanazon a hangon.'
	},
	positions: {
		legend: 'Fekvés',
		wholeNeck: 'Teljes nyak',
		everyNote: 'minden hang',
		name: (p) => {
			if (p.kind === 'pattern') return `${p.n}. fekvés`;
			if (p.kind === 'symmetric')
				return `${p.of > 1 ? `${p.n}. forma` : 'Forma'} · ${p.from === '1' ? 'alaphang' : p.from}`;
			if (p.kind === 'shape') return `${p.shape} forma`;
			if (p.kind === 'grid') return `A ${p.label} helyéről`;
			return HU_FROM[p.interval] ?? `${p.interval}. hangról`;
		}
	},
	practice: {
		title: 'Gyakorlás',
		exercise: 'Gyakorlat',
		off: 'Kikapcsolva',
		octave: 'Teljes hangterjedelem',
		alternate: 'Váltott irány fekvésenként',
		up: 'Felfelé',
		down: 'Lefelé',
		triples: 'Hármas hangcsoportok',
		quads: 'Négyes hangcsoportok',
		turns: 'Felcserélt szomszédok (2-1-4-3)',
		sixes: 'Hatos hangcsoportok',
		skips: 'Fokpárok egy fok kihagyásával',
		sixths: 'Fokpárok négy fok kihagyásával (szextek)',
		fourths: 'Tiszta kvartok párban',
		nine: 'Gördülő kilences hangcsoportok',
		missingRun: 'Itt nincs teljes minta. Próbálj másik fekvést vagy skálát.',
		loop: 'Ismétlés',
		silent: 'Néma gyakorlás · a hang nem érhető el',
		tempo: 'Gyakorlási tempó',
		steps: 'A gyakorlat hangjai sorrendben',
		missing: 'Kevés a hang ebben a fekvésben.',
		use: 'Kipróbálom',
		hint: 'Ütésenként egy hang szól. A lüktetéshez kapcsold be a metronómot a fejlécben.'
	},
	scales: {
		eyebrow: 'Skála',
		frets: 'Bundok',
		fretCount: 'Bundok száma',
		system: 'Rendszer',
		systemName: 'Fekvésrendszer',
		window: '5 bund',
		box: '2 hang/húr',
		hand: 'Javasolt ujjrend',
		openPosition: 'Nyitott fekvés',
		easeHint: 'Felfelé játszva várhatóan ez a legkényelmesebb',
		index: 'Mutatóujjas nyújtás',
		little: 'Kisujjas nyújtás',
		shift: 'váltás a két magas húron',
		threeNps: '3 hang/húr',
		hoverHint: 'Vidd az egeret egy hangra: az összes ugyanilyen hang kiemelődik.',
		picker: {
			family: 'Csoport',
			branch: 'Alcsoport',
			item: 'Skála',
			quick: 'Gyakori',
			back: 'Vissza',
			close: 'Bezárás',
			details: 'Skála részletei',
			title: 'Hangnem és skála',
			families: {
				foundations: 'Alapskálák',
				pentas: 'Pentatonok',
				expanded: 'Bővített hangkészletek',
				dominants: 'Mixolíd és domináns',
				symmetry: 'Szimmetrikus',
				bright: 'Dúr és líd',
				minors: 'Moll és rokonai',
				locrians: 'Lokriszi'
			},
			branches: {
				core: 'Dúr és moll',
				modes: 'További móduszok',
				sixNine: '6/9 változatok',
				eleven: '7/11 és 7/♯11',
				dominantNine: 'Domináns 9 és sus',
				minorMajorNine: 'Moll és dúr 9',
				sevenSix: '7/6 változatok',
				blues: '6 hang · blues és rokonai',
				sixEleven: '6 hang · 11 és ♯11',
				nineSix: '6 hang · 9/6',
				added: '7 hang · pentaton alap',
				flatTwo: '♭2 változatok',
				sharpTwo: '♯2 változatok',
				fourth: 'Módosított 4. fok',
				fifthSixth: '5. és 6. fok',
				six: '6 hang',
				eight: '8 hang',
				twelve: '12 hang',
				majorFlat: 'Dúr · ♭2',
				majorSharp: 'Dúr · ♯2',
				majorOther: 'Dúr · egyéb',
				lydianFlat: 'Líd · ♭2',
				lydianSharp: 'Líd · ♯2',
				lydianOther: 'Líd · egyéb',
				dorian: 'Dór',
				aeolian: 'Eol és fríg',
				melodic: 'Melodikus moll',
				perfect: 'Tiszta 4. fok',
				lowered: 'Leszállított 4. fok'
			}
		},
		search: 'Skálakeresés',
		placeholder: 'Név, másik elnevezés vagy képlet',
		empty: 'Nincs a szűrésnek megfelelő skála.',
		clear: 'Szűrés törlése',
		matches: 'Találatok',
		aliases: 'Más néven',
		contains: 'Tartalmazza az akkordot',
		any: 'Bármely akkord',
		chordTones: 'Akkordhangok',
		usage: {
			chart: 'Ezekre az akkordokra játszhatod',
			practice: 'Gyakorlóakkordok a skála hangjaiból',
			line: 'Próbáld ki az első akkord fölött',
			passing: 'Köss össze két skála- vagy arpeggióhangot egy kromatikus átmenőhanggal.',
			symmetric: (frets, roots) =>
				`Szimmetrikus skála · ugyanaz a forma ${frets} bundonként ismétlődik. Ugyanezek a hangok adják a skálát innen is: ${roots}.`,
			mode: (name, degree) => `Anyaskála és fok · ${name}, ${degree}. fok`,
			dorian: (root) =>
				`Bluesban próbáld ki ${root}7 fölött is. A skála kis terce feszültséget teremt az akkord nagy tercével.`,
			lydian: (root) =>
				`${root}6 fölött tartsd ki az emelt negyedik fokot. A #11 világosabbá teszi a hangzást.`,
			mixolydian: (root) =>
				`${root}6 fölött emeld ki a kis szeptimet a sötétebb, domináns hangzáshoz.`,
			altered: 'A domináns akkord feloldása előtt emeld ki a módosított nónákat és kvinteket.',
			sharpFour: 'Az emelt negyedik fok a domináns szeptimakkord fölött #11-ként szól.'
		},
		names: {
			...scaleNames('hu'),
			major: { label: 'Dúr (ión)', title: 'dúr' },
			aeolian: { label: 'Természetes moll (eol)', title: 'természetes moll' },
			'harmonic minor': { label: 'Harmonikus moll', title: 'harmonikus moll' },
			'melodic minor': { label: 'Melodikus moll', title: 'melodikus moll' },
			dorian: { label: 'Dór', title: 'dór' },
			phrygian: { label: 'Fríg', title: 'fríg' },
			lydian: { label: 'Líd', title: 'líd' },
			mixolydian: { label: 'Mixolíd', title: 'mixolíd' },
			locrian: { label: 'Lokriszi', title: 'lokriszi' },
			'major pentatonic': { label: 'Dúr pentaton', title: 'dúr pentaton' },
			'dominant ninth pentatonic': { label: 'Domináns 9 pentaton', title: 'domináns 9 pentaton' },
			'major ninth pentatonic': { label: 'Dúr 9 pentaton', title: 'dúr 9 pentaton' },
			'minor blues': { label: 'Moll blues', title: 'moll blues' },
			'phrygian dominant': { label: 'Fríg domináns', title: 'fríg domináns' },
			'whole tone': { label: 'Egészhangú', title: 'egészhangú' },
			'half whole diminished': { label: 'Szűkített (fél–egész)', title: 'szűkített (fél–egész)' },
			'whole half diminished': { label: 'Szűkített (egész–fél)', title: 'szűkített (egész–fél)' },
			chromatic: { label: 'Kromatikus', title: 'kromatikus' },
			'minor pentatonic': { label: 'Moll pentaton', title: 'moll pentaton' }
		}
	},
	qualities: {
		search: 'Akkordkeresés',
		empty: 'Nincs megfelelő akkordtípus.',
		families: {
			three: 'Háromhangú akkordok',
			sevenths: 'Szeptimakkordok',
			colors: 'Szextek és más színezések'
		},
		branches: {
			basic: 'Dúr és moll',
			fifths: 'Módosított kvint',
			suspended: 'Felfüggesztett',
			shell: 'Kihagyott kvint',
			major: 'Nagy szeptim · 7',
			minor: 'Kis szeptim · b7',
			diminished: 'Szűkített szeptim · bb7',
			sixths: 'Szextakkordok',
			fourths: 'Kvartot tartalmazó',
			ninths: 'Hozzáadott nóna',
			dominant: 'Bővített dominánsok'
		},
		groups: { triads: 'Hármashangzatok', fourNote: 'Négyeshangzatok', more: 'Továbbiak' },
		names: {
			maj: 'Dúr',
			m: 'Moll',
			'7': 'Domináns szeptim (7)',
			maj7: 'Nagy szeptim (maj7)',
			m7: 'Moll szeptim (m7)',
			mMaj7: 'Moll nagy szeptim',
			m7b5: 'Félszűkített (m7b5)',
			dim: 'Szűkített',
			dim7: 'Szűkített szeptim',
			aug: 'Bővített',
			'maj7#5': 'Bővített nagy szeptim (maj7#5)',
			'6': 'Dúr szext (6)',
			m6: 'Moll szext (m6)',
			sus2: 'sus2',
			sus4: 'sus4'
		}
	},
	voicings: {
		legend: 'Fogások',
		rootPosition: 'Alaphelyzet',
		bass: (note) => `Basszus: ${note}`,
		inversion: (n) => `${['', 'Terc', 'Kvint', 'Szeptim'][n] ?? ''} fordítás`
	},
	chords: {
		title: 'Akkordok',
		eyebrow: 'Akkord',
		optional: 'elhagyható',
		notInVoicing: 'nem része a fogásnak',
		notInVoicingLegend: 'Nem része a fogásnak',
		mutedString: 'Nem szóló húr',
		boardName: (symbol, voicing) =>
			`Gitár fogólap, ${symbol}${voicing ? `, fogás: ${voicing}` : ''}`,
		view: 'Nézet',
		viewName: 'Fogások keresése',
		byRegion: 'Fekvés szerint',
		byString: 'Húr szerint',
		bassString: 'Basszushúr',
		voicing: 'Fogás',
		voicingType: 'Fogás típusa',
		close: (n) => `Szűk (${n} hang)`,
		full: 'Teljes fordítás',
		voicingOnNeck: 'A fogás helye a nyakon',
		inversion: 'Fordítás',
		inversionName: 'Fordítás szerinti szűrés',
		inversions: { all: 'Mind', '0': 'Alap', '1': 'Terc', '2': 'Kvint', '3': 'Szeptim' },
		openPosition: 'nyitott fekvés (0–4. bund)',
		addedTones: 'Hozzáadott hangok',
		closeHint: (tones) =>
			`Szűk fogásban csak az alapakkord hangjai szólnak (${tones}), egy-egy szomszédos húron. A hozzáadott hangokhoz válts teljes fordításra.`,
		chipsHint: (byString) =>
			`A szaggatott keretes hangokkal ${byString ? 'ezen a basszushúron' : 'ebben a régióban'} nincs lefogható fogás; vidd fölé az egeret, és megmutatja, hol van.`,
		notOnString: (others) =>
			`Ezen a húron nem fogható le. Próbáld: ${others.map(huArticle).join(', ')}.`,
		notOnAnyString: 'Ezzel a hanggal egyik basszushúron sem fogható le.',
		nowhere: 'Ezzel a hanggal sehol nem fogható le.',
		notHere: (nearest) => `Itt nem fogható le. Legközelebb: ${nearest}.`,
		voicingsOnString: (s) => `Fogások · basszus ${huArticle(s)}on`,
		voicingsIn: (range) => `Fogások · ${range}`,
		strum: 'Pengetés',
		noSuchInversion: (byString) =>
			`${byString ? 'Ezen a húron' : 'Ebben a régióban'} nincs ilyen fordítás. Válaszd a „Mind” szűrőt.`,
		noneFromString: (s, symbol) => `${capitalized(huArticle(s))}ról nincs lefogható ${symbol}.`,
		bassOn: (s) => `Basszus ${huArticle(s)}on`,
		noneOnAnyString:
			'Egyik basszushúron sem fogható le 4 bundos fesztávval: próbálj kevesebb hozzáadott hangot.',
		noneInRegion: (symbol) => `Ebben a régióban nincs lefogható ${symbol}.`,
		goTo: (range) => `Ugrás ide: ${range}`,
		noneAnywhere: 'Sehol nem fogható le 4 bundos fesztávval: próbálj kevesebb hozzáadott hangot.'
	},
	arpeggios: {
		boardName: (symbol, position) =>
			`Gitár fogólap, ${symbol} arpeggio${position ? `, ${position}` : ''}`,
		route: 'Bejárás',
		previousNote: 'Előző hang',
		nextNote: 'Következő hang',
		restart: 'Vissza az elejére',
		steps: 'A bejárás hangjai sorrendben',
		where: (string, fret) => `${huShort(string)} húr, ${fret === 0 ? 'üres' : `${fret}. bund`}`,
		step: (n, what) => `${n}. hang: ${what}`,
		walkHint:
			'Felfelé a felfelé menő ujjrenddel, majd vissza a lefelé menővel. A kis számok a bund és az ujj.',
		empty: 'Válassz egy mintát, és lépésenként végigvezet rajta.',
		family: 'Mintatípus',
		families: {
			position: 'Fekvések',
			caged: 'CAGED',
			'two-string': 'Két húros',
			tapping: 'Tapping'
		},
		familyHints: {
			position: 'Akkordhangonként egy ötbundos ablak, a legmélyebb húrtól indulva.',
			caged: 'Az öt CAGED forma, mindegyik egy barréakkord-forma köré épül.',
			'two-string': 'Húronként két hang végig a húrokon: két húronként egy oktáv, összesen három.',
			tapping:
				'Az akkord egy húron, minden akkordhang egyszer, a kezdőhangtól indulva. Hogy mit fogsz le és mit tappelsz, rád van bízva; húrváltáskor a nyak ugyanazon részén maradsz.'
		},
		version: 'Változat',
		onLowString: (group) => `${group} a mély húron`,
		string: 'Húr',
		stringLabel: huNote,
		onString: (s) => `${capitalized(huArticle(s))}on`,
		startOn: 'Kezdőhang',
		noPatterns: 'Ehhez az akkordhoz nincs játszható minta ebben a típusban. Próbálj másik típust.',
		finger: 'Ujj',
		fingerN: (n) => (n === 0 ? 'üres húr' : `${n}. ujj`),
		symmetricHint: (_symbol, frets) =>
			`Ez az akkord ${frets} bundonként (${frets === 3 ? 'kis' : 'nagy'} tercenként) ismétlődik: ugyanez a forma mindegyik helyen működik, csak másik akkordhangról indul.`
	},
	progressions: {
		title: 'Progressziók',
		chooseChord: 'A fogólapon mozgatott akkord',
		mode: 'Gyakorlás',
		modes: { arpeggios: 'Arpeggiók', chords: 'Akkordok' },
		common: 'Gyakori menetek',
		useCommon: (numerals) => `${numerals}: a progresszió lecserélése`,
		rounds: {
			chooseChord: 'Akkordok ebben a fekvésben',
			position: (n, count) => `${n}. fekvés / ${count}`,
			hint: 'Akkordonként egy ütem. Minden ismétlés a következő fekvésben szól a nyakon fölfelé, a végén a legalsótól kezdi újra. Az akkordok egymáshoz közel maradnak, abban a fordításban, amelyik épp kézre esik.',
			tight:
				'Három húron nem fér el a szeptimakkord minden hangja: az alaphang vagy a kvint kimarad.'
		},
		previousChord: 'Előző akkord',
		nextChord: 'Következő akkord',
		lane: 'Progresszió',
		clear: 'Ürítés',
		laneName: 'A progresszió akkordjai',
		item: (n, numeral, symbol) => `${n}. akkord: ${numeral}, ${symbol}`,
		removeItem: (n, symbol) => `${n}. akkord (${symbol}) törlése`,
		placeholder: 'Húzd ide a lenti akkordokat, vagy kattints rájuk: a sorrend a progresszió.',
		palette: 'A skála fokaira épülő akkordok',
		add: (numeral, symbol) => `${numeral}, ${symbol}: hozzáadás a progresszióhoz`,
		paletteHint:
			'Húzd a blokkokat a progresszió sávba (oda, ahová szeretnéd), vagy kattints rájuk, és a végére kerülnek. A sávban húzással átrendezhetők; billentyűzettel Shift + nyilak mozgatnak, a Delete töröl. Hogy egy akkord hogyan szóljon, azt a fogólap fölött állítod: válaszd ki ott vagy a sávban, és ott a fekvése, a húrjai, a hossza és az iránya.',
		summary: (count, value, strings) => `${count} × ${value}${strings ? ` · ${strings}` : ''}`,
		stringRange: (high, low) => (high === low ? `${high}. húr` : `${high}–${low}. húr`),
		tempoHint: 'A metronóm tempójára szól; a fejlécben bekapcsolt metronómmal az ütés is hallható.',
		run: {
			title: (n, numeral, symbol) => `${n}. akkord: ${numeral}, ${symbol}`,
			notes: 'Hangok száma',
			value: 'Ritmusérték',
			values: {
				quarter: '1/4',
				eighth: '1/8',
				sixteenth: '1/16',
				quarterTriplet: '1/4 triola',
				eighthTriplet: '1/8 triola',
				sixteenthTriplet: '1/16 triola'
			},
			lasts: (beats) =>
				`${Number.isInteger(beats) ? beats : beats.toFixed(2).replace(/0$/, '').replace('.', ',')} negyed`,
			strings: 'Húrok',
			allStrings: 'Minden húr',
			topStrings: (n) => `Felső ${n}`,
			highest: 'Legmagasabb húr',
			lowest: 'Legmélyebb húr',
			moveStrings: 'Mozgatás a húrokon',
			higherStrings: 'Egy húrral feljebb',
			lowerStrings: 'Egy húrral lejjebb',
			direction: 'Irány',
			directions: { updown: 'Fel és le', downup: 'Le és fel', up: 'Fel', down: 'Le' },
			applyAll: 'Mindegyik akkordra',
			applyAllHint: 'A hossz, a húrok és az irány átmásolása minden akkordra (a fekvések maradnak).'
		},
		generator: {
			title: 'Véletlen progresszió',
			chords: 'Akkordok',
			fewer: 'Eggyel kevesebb akkord',
			more: 'Eggyel több akkord',
			sevenths: 'Szeptimakkordok',
			seventhModes: { none: 'Nincs', some: 'Néhány', all: 'Mind' },
			variation: 'Arpeggio-változatosság',
			variations: { none: 'Egyforma', some: 'Kevés', lots: 'Sok' },
			generate: 'Generálás',
			undo: 'Visszavonás',
			meter: (beats: number) =>
				beats >= 3
					? `${beats}/4 a metronómból: akkordonként egy ütem. Lecseréli a progressziót; minden akkord szerkeszthető marad.`
					: `${beats}/4 a metronómból: akkordonként négy negyed. Lecseréli a progressziót; minden akkord szerkeszthető marad.`
		}
	}
};

export const LOCALES = ['en', 'hu'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export const MESSAGES: Readonly<Record<Locale, Messages>> = { en, hu };

export function isLocale(value: unknown): value is Locale {
	return LOCALES.includes(value as Locale);
}
