<script lang="ts">
	import Play from '@lucide/svelte/icons/play';
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { createPlayer, playNote, startLesson } from '#lib/state/lesson.svelte.ts';
	import { DEFAULT_SELECTION, serializeSelection } from '#lib/state/selection.ts';
	import { reach } from '#lib/state/theory-progress.svelte.ts';
	import { DEFAULT_NOTES, parseNotes, serializeNotes } from '#lib/state/theory-selection.ts';
	import { tuning } from '#lib/state/tuning.svelte.ts';
	import {
		chromaticLabel,
		chromaticName,
		foldOctave,
		type Accidentals
	} from '#lib/theory/intervals.ts';
	import { boardPositions } from '#lib/theory/notes.ts';
	import type { Position } from '#lib/theory/positions.ts';
	import type { BoardNote } from '#lib/theory/scales.ts';
	import { openMidi } from '#lib/theory/tuning.ts';
	import ChromaticRing from '#lib/ui/lesson/ChromaticRing.svelte';
	import LessonShell from '#lib/ui/lesson/LessonShell.svelte';
	import NotePicker from '#lib/ui/lesson/NotePicker.svelte';
	import PianoKeyboard, { type KeyMark } from '#lib/ui/lesson/PianoKeyboard.svelte';
	import Question from '#lib/ui/lesson/Question.svelte';
	import Stepper from '#lib/ui/lesson/Stepper.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';

	const FRETS = 24;

	let sel = $state({ ...DEFAULT_NOTES });
	/** The string that is climbed fret by fret; the lowest until a note on another is pressed. */
	let chosenString = $state(0);
	const player = createPlayer();

	startLesson(
		'notes',
		(params) => (sel = parseNotes(params)),
		() => serializeNotes(sel)
	);

	const text = $derived(t().theory.lessons.notes);
	const accidentals = $derived<Accidentals>(sel.names === 'flat' ? 'flat' : 'sharp');
	const spell = $derived((pc: number) => chromaticName(pc, accidentals));
	/** Nothing is written on the notes while the names are hidden; screen readers still hear them. */
	const shown = $derived((pc: number) => (sel.names === 'none' ? '' : spell(pc)));

	const string = $derived(Math.min(chosenString, tuning.current.strings.length - 1));
	const open = $derived(openMidi(tuning.current)[string] ?? 40);
	const startFret = $derived(foldOctave(sel.startPc - open));
	const start = $derived(open + startFret);
	const end = $derived(start + sel.up);
	const endPc = $derived(foldOctave(end));

	/** The whole chosen string, and the two selected notes wherever else they are. */
	const notes = $derived(
		boardPositions(tuning.current, FRETS)
			.filter((p) => p.string === string || p.pc === sel.startPc || p.pc === endPc)
			.map((p): BoardNote => ({
				...p,
				name: spell(p.pc),
				interval: chromaticLabel(p.pc - sel.startPc),
				degree: foldOctave(p.pc - sel.startPc) + 1
			}))
	);
	/** The band spans the frets travelled; both notes stay bright all over the neck. */
	const travelled = $derived<Position>({
		id: 'travelled',
		minFret: startFret,
		maxFret: startFret + sel.up,
		notes: notes.filter((n) => n.pc === sel.startPc || n.pc === endPc)
	});

	const pianoFrom = $derived(Math.floor(start / 12) * 12);
	const marks = $derived(
		new Map<number, KeyMark>([
			[end, { label: shown(endPc), target: true, root: endPc === sel.startPc }],
			[start, { label: shown(sel.startPc), root: true, target: sel.up === 0 }]
		])
	);
	const sounding = $derived(player.index === 0 ? start : player.index === 1 ? end : null);

	function press(midi: number) {
		player.stop();
		sel.startPc = foldOctave(midi);
		playNote(midi);
	}

	$effect(() => {
		void [start, end];
		return () => player.stop();
	});

	const nameOptions = $derived(
		(['sharp', 'flat', 'none'] as const).map((value) => ({ value, label: text.names[value] }))
	);

	let solved = $state([false, false]);
	function solve(i: number) {
		solved[i] = true;
		if (solved.every(Boolean)) reach('notes', 'completed');
	}
</script>

<LessonShell
	id="notes"
	prediction={0}
	explorer={serializeSelection({
		...DEFAULT_SELECTION,
		tonicPc: sel.startPc,
		scale: 'chromatic',
		label: 'name'
	})}
>
	{#snippet experiment()}
		<div class="row">
			<ChromaticRing
				startPc={sel.startPc}
				distance={sel.up}
				name={spell}
				center={`+${sel.up}`}
				onend={(pc) => (sel.up = foldOctave(pc - sel.startPc))}
			/>
			<div class="side">
				<div class="controls">
					<NotePicker label={text.start} bind:value={sel.startPc} name={spell} />
					<Stepper label={text.up} bind:value={sel.up} max={12} />
				</div>
				<SegmentedControl
					label={t().theory.noteNames}
					options={nameOptions}
					bind:value={sel.names}
				/>
				<p class="result" role="status">
					{text.result(spell(sel.startPc), sel.up, spell(endPc))}
				</p>
				<button
					type="button"
					class="button primary"
					onclick={() => player.start([start, end], 700)}
				>
					<Play size={16} aria-hidden="true" />
					{t().theory.play}
				</button>
			</div>
		</div>

		<div class="wide">
			<PianoKeyboard from={pianoFrom} {marks} name={spell} {sounding} onpress={press} />
		</div>
		<div class="wide">
			<Fretboard
				frets={FRETS}
				tuning={tuning.current}
				{notes}
				label={sel.names === 'none' ? 'none' : 'name'}
				active={travelled}
				outText={t().theory.otherNotes}
				describeAs="chord"
				step={sounding === null ? null : { string, fret: sounding - open }}
				onselect={(n: BoardNote) => {
					chosenString = n.string;
					press(n.midi);
				}}
			/>
		</div>
	{/snippet}

	{#snippet challenge()}
		<div class="questions">
			<Question
				prompt={text.challenge.first}
				options={['D#', 'F', 'F#']}
				answer={1}
				explain={text.challenge.firstWhy}
				onright={() => solve(0)}
			/>
			<Question
				prompt={text.challenge.second}
				options={['C', 'A#', 'C#']}
				answer={0}
				explain={text.challenge.secondWhy}
				onright={() => solve(1)}
			/>
		</div>
	{/snippet}
</LessonShell>

<style>
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-6);
	}

	.side {
		display: grid;
		justify-items: start;
		gap: var(--space-4);
		min-width: 0;
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-5);
	}

	.result {
		font-size: 18px;
		font-weight: 650;
	}

	.wide {
		width: 100%;
	}

	.questions {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
		gap: var(--space-5);
	}
</style>
