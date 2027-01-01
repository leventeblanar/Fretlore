/** Texts of the Music Theory Basics course. Note names are written as on the fretboard: B, not H. */
import type { IntervalInfo } from '../theory/intervals.ts';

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

const semitonesEn = (n: number) => `${n} ${n === 1 ? 'semitone' : 'semitones'}`;

export const theoryEn = {
	nav: 'Music Theory Basics',
	title: 'What You Need to Know',
	lead: 'Learn why scales, chords and arpeggios work, not just where to put your fingers.',
	how: 'Short lessons you can play with: change something, hear it, and see it on the neck. You do not need to read music.',
	path: 'Lessons',
	lesson: (n: number) => `Lesson ${n}`,
	soon: 'soon',
	progress: (done: number, all: number) => `${done} of ${all} lessons completed`,
	status: { explored: 'Started', completed: 'Completed' },
	home: {
		title: 'New to music theory?',
		start: 'Start with the basics',
		continue: (title: string) => `Continue: ${title}`,
		again: 'Revisit the lessons'
	},
	shell: {
		why: 'Why?',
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
		open: 'Open in the Scales page'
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
	interval: ({ quality, number }: Pick<IntervalInfo, 'quality' | 'number'>) => {
		const times = quality.length > 1 ? 'doubly ' : '';
		const name = EN_NUMBERS[number] ?? String(number);
		if (quality === 'P' && (number === 1 || number === 8)) return name;
		return `${times}${EN_QUALITIES[quality[0] ?? 'P'] ?? ''} ${name}`;
	},
	lessons: {
		notes: {
			title: 'Notes & Semitones',
			description:
				'Why there are twelve notes and what one fret is worth, on a guitar string and a piano side by side.',
			question: 'Why are there twelve notes, and what is one fret worth?',
			explanation:
				'The smallest step on the guitar is one fret. That distance is a semitone. Climb one string fret by fret and after twelve semitones you are back at the note you started from, only higher: that is the octave, and from there the names repeat. So there are twelve different notes. On the piano the next key, black or white, is also one semitone away. Between E and F, and between B and C, there is no black key, because those pairs are only a semitone apart.',
			why: 'In today’s usual tuning system the octave is divided into twelve equal semitones. The notes between the plain letters have two names: the one between C and D is C# when you see it as a raised C, and Db when you see it as a lowered D. They are the same fret and the same sound. Which name is right depends on the scale or chord around it.',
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
			why: 'The number in the name counts letters, including both ends: C–D–E–F–G is five letters, so C to G is a fifth. The semitones then decide the kind. That is why six semitones have two names: C–F# spans four letters and is an augmented fourth, C–Gb spans five and is a diminished fifth. They sound the same. Intervals wider than an octave go on counting: an octave plus a third is a tenth.',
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
			why: 'The seven steps add up to twelve semitones, so the last one lands on the tonic an octave higher. Each note gets its own letter, which is why F major has a Bb and not an A#: A is already taken. Other orders that add up to twelve give other scales. If the total is not twelve, the pattern misses the octave: you can listen to it, but it does not repeat as a seven-note scale does.',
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
		}
	},
	coming: {
		degrees: 'Scale Degrees & Functions',
		triads: 'Building Triads',
		sevenths: 'Seventh Chords',
		arpeggios: 'Arpeggios & Chord Tones',
		keys: 'Keys & Diatonic Harmony',
		playground: 'Put It Together'
	}
};

export const theoryHu: typeof theoryEn = {
	nav: 'Zeneelméleti alapok',
	title: 'Amit tudnod kell',
	lead: 'Értsd meg, miért működnek a skálák, akkordok és arpeggiók, ne csak azt, hová tedd az ujjad.',
	how: 'Rövid, kipróbálható leckék: változtass valamin, hallgasd meg, és nézd meg a nyakon. Kottát olvasni nem kell hozzá.',
	path: 'Leckék',
	lesson: (n) => `${n}. lecke`,
	soon: 'hamarosan',
	progress: (done, all) => `${done} / ${all} lecke kész`,
	status: { explored: 'Elkezdve', completed: 'Kész' },
	home: {
		title: 'Új neked a zeneelmélet?',
		start: 'Kezdd az alapokkal',
		continue: (title) => `Folytatás: ${title}`,
		again: 'Leckék átismétlése'
	},
	shell: {
		why: 'Miért?',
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
		open: 'Megnyitás a Skálák oldalon'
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
	interval: ({ quality, number }) => {
		const times = quality.length > 1 ? 'kétszeresen ' : '';
		const name = HU_NUMBERS[number] ?? String(number);
		return `${times}${HU_QUALITIES[quality[0] ?? 'P'] ?? ''} ${name}`;
	},
	lessons: {
		notes: {
			title: 'Hangok és félhangok',
			description:
				'Miért van tizenkét hang, és mennyit ér egy bund? Gitárhúron és zongorán egymás mellett.',
			question: 'Miért van tizenkét hang, és mennyit ér egy bund?',
			explanation:
				'A gitáron a legkisebb lépés egy bund. Ez a távolság a félhang. Ha egy húron bundonként haladsz felfelé, tizenkét félhang után ugyanahhoz a hanghoz érsz, csak magasabban: ez az oktáv, és innen a nevek ismétlődnek. Ezért van tizenkét különböző hang. A zongorán is egy félhangra van a következő billentyű, akár fekete, akár fehér. Az E és az F, valamint a B és a C között nincs fekete billentyű, mert ezek csak egy félhangra vannak egymástól.',
			why: 'A ma megszokott hangolásban az oktáv tizenkét egyenlő félhangra oszlik. A betűk közötti hangoknak két nevük van: a C és a D közötti hang C#, ha felemelt C-nek, és Db, ha leszállított D-nek tekinted. Ugyanaz a bund, ugyanaz a hang. Hogy melyik név a helyes, az a körülötte lévő skálától vagy akkordtól függ. A fogólapon és a leckékben nemzetközi hangnevek állnak: a B a magyar H, a Bb a magyar B.',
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
			why: 'A név első fele a betűket számolja, mindkét véget beleértve: C–D–E–F–G öt betű, ezért a C–G kvint, vagyis ötös. A fajtáját a félhangok döntik el. Ezért van a hat félhangnak két neve: a C–F# négy betűt fog át, és bővített kvart, a C–Gb ötöt, és szűkített kvint. Ugyanúgy szólnak. Az oktávnál nagyobb hangközöknél tovább számolunk: egy oktáv meg egy terc a decima, vagyis tizes.',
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
			why: 'A hét lépés összege tizenkét félhang, ezért az utolsó egy oktávval feljebb érkezik vissza a tonikára. Minden hang külön betűt kap, ezért van az F-dúrban Bb és nem A#: az A már foglalt. Más sorrendek, ha kijön a tizenkettő, más skálákat adnak. Ha nem jön ki, a minta elvéti az oktávot: meghallgatni lehet, de nem ismétlődik úgy, mint egy hétfokú skála.',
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
		}
	},
	coming: {
		degrees: 'Skálafokok és szerepük',
		triads: 'Hármashangzatok építése',
		sevenths: 'Szeptimakkordok',
		arpeggios: 'Arpeggiók és akkordhangok',
		keys: 'Hangnemek és diatonikus akkordok',
		playground: 'Rakd össze'
	}
};
