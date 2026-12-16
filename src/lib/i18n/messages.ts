import type { PositionName } from '../theory/positions.ts';

const ordinal = (n: number) => {
	const tens = n % 100;
	if (tens >= 11 && tens <= 13) return `${n}th`;
	return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
};

const EN_STRINGS = ['E (6th)', 'A (5th)', 'D (4th)', 'G (3rd)', 'B (2nd)', 'e (1st)'];
/** With the definite article, for running text: 'the A (5th) string'. */
const enString = (s: number) => `the ${s === 0 ? 'low ' : ''}${EN_STRINGS[s] ?? ''} string`;

const en = {
	nav: {
		label: 'Main navigation',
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
	metronome: {
		start: 'Start metronome (Space)',
		stop: 'Stop metronome (Space)',
		startShort: 'Start (Space)',
		stopShort: 'Stop (Space)',
		settings: 'Metronome settings',
		tempo: 'Tempo (BPM)',
		meter: 'Time signature',
		volume: 'Volume'
	},
	board: {
		/** Accessible name of the fretboard, prefixing what it shows. */
		name: 'Guitar fretboard',
		describe: (frets: number) => `Guitar fretboard, ${frets} frets, standard tuning`,
		outside: 'outside the position',
		clickable: 'Clickable notes',
		scaleNotes: 'Scale notes',
		openString: 'open string',
		fret: (n: number) => `fret ${n}`,
		string: (n: number) => `string ${n}`,
		degree: (n: number) => `degree ${n}`
	},
	common: {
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
	positions: {
		legend: 'Position',
		wholeNeck: 'Whole neck',
		everyNote: 'every note',
		name: (p: PositionName): string => {
			if (p.kind === 'pattern') return `Position ${p.n}`;
			if (p.kind === 'shape') return `${p.shape} shape`;
			return p.interval === 1 ? 'From the root' : `From the ${ordinal(p.interval)}`;
		}
	},
	scales: {
		eyebrow: 'Scale',
		frets: 'Frets',
		fretCount: 'Number of frets',
		system: 'System',
		systemName: 'Position system',
		threeNps: '3 notes/string',
		hoverHint: 'Hover over a note to highlight every note with the same name.',
		groups: { basic: 'Basic scales', modes: 'Modes', pentatonic: 'Pentatonics' },
		/** Tonal scale name → picker label and the title after the key ('A harmonic minor'). */
		names: {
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
			'minor pentatonic': { label: 'Minor pentatonic', title: 'minor pentatonic' }
		} as Record<string, { label: string; title: string }>
	},
	qualities: {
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
		bassOptions: EN_STRINGS.slice(0, 4),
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
		notOnString: (others: number[]) =>
			`Not playable on this string. Try ${others.map(enString).join(', ')}.`,
		notOnAnyString: 'With this note it is not playable on any bass string.',
		nowhere: 'With this note it is not playable anywhere.',
		notHere: (nearest: string) => `Not playable here. Nearest: ${nearest}.`,
		voicingsOnString: (s: number) => `Voicings · bass on ${enString(s)}`,
		voicingsIn: (range: string) => `Voicings · ${range}`,
		strum: 'Strum',
		noSuchInversion: (byString: boolean) =>
			`No such inversion ${byString ? 'on this string' : 'in this region'}. Choose the “All” filter.`,
		noneFromString: (s: number, symbol: string) => `No playable ${symbol} from ${enString(s)}.`,
		bassOn: (s: number) => `Bass on ${enString(s)}`,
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
		where: (string: number, fret: number) =>
			`${EN_STRINGS[string] ?? ''} string, ${fret === 0 ? 'open' : `fret ${fret}`}`,
		step: (n: number, what: string) => `Note ${n}: ${what}`,
		walkHint:
			'Up with the ascending fingering, then back down with the descending one. The small numbers are the fret and the finger.',
		empty: 'Pick a pattern and it walks you through it step by step.',
		family: 'Pattern type',
		families: {
			position: 'Positions',
			caged: 'CAGED',
			compact: 'Compact',
			'multi-octave': 'Multi-octave',
			sweep: 'Sweep'
		} as Record<string, string>,
		familyHints: {
			position: 'One five-fret window per chord tone, starting on the low E string.',
			caged: 'The five CAGED shapes, each built around a barre-chord shape.',
			compact: 'One or two octaves in a single hand position, from the string you choose.',
			'multi-octave': 'Two or three octaves up the neck, with position shifts.',
			sweep: 'One note per string, for sweep picking; rolls and hammer-ons at the ends.'
		} as Record<string, string>,
		pattern: 'Pattern',
		inversion: (i: number) => (i === 0 ? 'Root position' : `${ordinal(i)} inversion`),
		octaves: (n: number) => `${n} ${n === 1 ? 'octave' : 'octaves'}`,
		fromString: (s: number) => `From ${enString(s)}`,
		strings: (n: number) => `${n} strings`,
		noPatterns:
			'No playable pattern of this type for this chord. Try another type or a larger hand.',
		difficulty: 'Difficulty',
		levels: ['Beginner', 'Elementary', 'Intermediate', 'Advanced', 'Expert'],
		shifts: (n: number) => `${n} position ${n === 1 ? 'shift' : 'shifts'}`,
		stretches: (n: number) => `${n} ${n === 1 ? 'stretch' : 'stretches'}`,
		rolls: (n: number) => `${n} finger ${n === 1 ? 'roll' : 'rolls'}`,
		handFrets: (n: number) => `hand spans ${n} frets`,
		finger: 'Finger',
		fingerN: (n: number) => (n === 0 ? 'open string' : `finger ${n}`),
		hand: 'Hand',
		handName: 'Hand size',
		hands: { small: 'Small', standard: 'Medium', large: 'Large' } as Record<string, string>,
		handHint: 'How far the fingers may stretch and the hand may shift.'
	},
	progressions: {
		title: 'Progressions',
		eyebrow: 'Progression',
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
			'Drag the blocks into the progression lane (wherever you want them), or click them to add them at the end. Drag to reorder in the lane; on the keyboard, Shift + arrows move a chord and Delete removes it.'
	}
};

export type Messages = typeof en;

// Hungarian string names with the article, for running text: 'az A (5.) húr', 'a mély E (6.) húr'.
const HU_STRINGS = ['E (6.)', 'A (5.)', 'D (4.)', 'G (3.)', 'H (2.)', 'e (1.)'];
const huArticle = (s: number) =>
	`${s === 1 ? 'az' : 'a'} ${s === 0 ? 'mély ' : ''}${HU_STRINGS[s] ?? ''} húr`;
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
	nav: {
		label: 'Fő navigáció',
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
	metronome: {
		start: 'Metronóm indítása (Szóköz)',
		stop: 'Metronóm megállítása (Szóköz)',
		startShort: 'Indítás (Szóköz)',
		stopShort: 'Megállítás (Szóköz)',
		settings: 'Metronóm beállításai',
		tempo: 'Tempó (BPM)',
		meter: 'Ütemmutató',
		volume: 'Hangerő'
	},
	board: {
		name: 'Gitár fogólap',
		describe: (frets) => `Gitár fogólap, ${frets} bund, standard hangolás`,
		outside: 'fekvésen kívül',
		clickable: 'Kattintható hangok',
		scaleNotes: 'Skálahangok',
		openString: 'üres húr',
		fret: (n) => `${n}. bund`,
		string: (n) => `${n}. húr`,
		degree: (n) => `${n}. fok`
	},
	common: {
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
	positions: {
		legend: 'Fekvés',
		wholeNeck: 'Teljes nyak',
		everyNote: 'minden hang',
		name: (p) => {
			if (p.kind === 'pattern') return `${p.n}. fekvés`;
			if (p.kind === 'shape') return `${p.shape} forma`;
			return HU_FROM[p.interval] ?? `${p.interval}. hangról`;
		}
	},
	scales: {
		eyebrow: 'Skála',
		frets: 'Bundok',
		fretCount: 'Bundok száma',
		system: 'Rendszer',
		systemName: 'Fekvésrendszer',
		threeNps: '3 hang/húr',
		hoverHint: 'Vidd az egeret egy hangra: az összes ugyanilyen hang kiemelődik.',
		groups: { basic: 'Alapskálák', modes: 'Modusok', pentatonic: 'Pentatonok' },
		names: {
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
			'minor pentatonic': { label: 'Moll pentaton', title: 'moll pentaton' }
		}
	},
	qualities: {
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
		bassOptions: HU_STRINGS.slice(0, 4),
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
		where: (string, fret) =>
			`${HU_STRINGS[string] ?? ''} húr, ${fret === 0 ? 'üres' : `${fret}. bund`}`,
		step: (n, what) => `${n}. hang: ${what}`,
		walkHint:
			'Felfelé a felfelé menő ujjrenddel, majd vissza a lefelé menővel. A kis számok a bund és az ujj.',
		empty: 'Válassz egy mintát, és lépésenként végigvezet rajta.',
		family: 'Mintatípus',
		families: {
			position: 'Fekvések',
			caged: 'CAGED',
			compact: 'Kompakt',
			'multi-octave': 'Többoktávos',
			sweep: 'Sweep'
		},
		familyHints: {
			position: 'Akkordhangonként egy ötbundos ablak, a mély E húrtól indulva.',
			caged: 'Az öt CAGED forma, mindegyik egy barréakkord-forma köré épül.',
			compact: 'Egy vagy két oktáv egyetlen kéztartásban, a választott húrtól.',
			'multi-octave': 'Két vagy három oktáv a nyakon felfelé, pozícióváltással.',
			sweep: 'Húronként egy hang sweep pengetéshez; a végeken gördítés és hammer-on.'
		},
		pattern: 'Minta',
		inversion: (i) => (i === 0 ? 'Alaphelyzet' : `${i}. fordítás`),
		octaves: (n) => `${n} oktáv`,
		fromString: (s) => `${capitalized(huArticle(s))}ról`,
		strings: (n) => `${n} húr`,
		noPatterns:
			'Ehhez az akkordhoz nincs játszható minta ebben a típusban. Próbálj másik típust vagy nagyobb kezet.',
		difficulty: 'Nehézség',
		levels: ['Kezdő', 'Alapfok', 'Középhaladó', 'Haladó', 'Mester'],
		shifts: (n) => `${n} pozícióváltás`,
		stretches: (n) => `${n} nyújtás`,
		rolls: (n) => `${n} ujjgördítés`,
		handFrets: (n) => `${n} bundnyi kéztávolság`,
		finger: 'Ujj',
		fingerN: (n) => (n === 0 ? 'üres húr' : `${n}. ujj`),
		hand: 'Kéz',
		handName: 'Kézméret',
		hands: { small: 'Kicsi', standard: 'Közepes', large: 'Nagy' },
		handHint: 'Mennyit nyújthatnak az ujjak, és mekkorát válthat a kéz.'
	},
	progressions: {
		title: 'Progressziók',
		eyebrow: 'Progresszió',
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
			'Húzd a blokkokat a progresszió sávba (oda, ahová szeretnéd), vagy kattints rájuk, és a végére kerülnek. A sávban húzással átrendezhetők; billentyűzettel Shift + nyilak mozgatnak, a Delete töröl.'
	}
};

export const LOCALES = ['en', 'hu'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export const MESSAGES: Readonly<Record<Locale, Messages>> = { en, hu };

export function isLocale(value: unknown): value is Locale {
	return LOCALES.includes(value as Locale);
}
