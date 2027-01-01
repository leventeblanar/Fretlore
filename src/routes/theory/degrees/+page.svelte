<script lang="ts">
	import Play from '@lucide/svelte/icons/play';
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import {
		DEFAULT_DEGREE,
		parseDegree,
		serializeDegree,
		type LessonScale
	} from '#lib/state/harmony-selection.ts';
	import { createPlayer, playNote, startLesson } from '#lib/state/lesson.svelte.ts';
	import { DEFAULT_SELECTION, serializeSelection } from '#lib/state/selection.ts';
	import { tuning } from '#lib/state/tuning.svelte.ts';
	import { chromaticName, foldOctave, intervalBetween, noteAway } from '#lib/theory/intervals.ts';
	import { pitchClass } from '#lib/theory/notes.ts';
	import type { Position } from '#lib/theory/positions.ts';
	import { degreeName } from '#lib/theory/quiz.ts';
	import { resolveScale } from '#lib/theory/scale/definitions.ts';
	import { midiFrom } from '#lib/theory/scale/steps.ts';
	import { scaleDegrees, tonesOnBoard, tonicName, type BoardNote } from '#lib/theory/scales.ts';
	import Challenge from '#lib/ui/lesson/Challenge.svelte';
	import DegreePicker from '#lib/ui/lesson/DegreePicker.svelte';
	import LessonShell from '#lib/ui/lesson/LessonShell.svelte';
	import NotePicker from '#lib/ui/lesson/NotePicker.svelte';
	import PianoKeyboard, { type KeyMark } from '#lib/ui/lesson/PianoKeyboard.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';

	const FRETS = 24;

	let sel = $state({ ...DEFAULT_DEGREE });
	const player = createPlayer();

	startLesson(
		'degrees',
		(params) => (sel = parseDegree(params)),
		() => serializeDegree(sel)
	);

	const text = $derived(t().theory.lessons.degrees);
	const tonic = $derived(tonicName(sel.tonicPc, sel.scale));
	const tones = $derived(scaleDegrees(tonic, sel.scale));
	const note = $derived(tones[sel.degree - 1]?.note ?? tonic);
	const info = $derived(
		intervalBetween(
			`${tonic}4`,
			noteAway(`${tonic}4`, resolveScale(tonic, sel.scale).intervals[sel.degree - 1] ?? '1P', 'up')
		)
	);

	const base = $derived(midiFrom(sel.tonicPc, 48));
	const midis = $derived([
		...tones.map((d) => base + foldOctave(pitchClass(d.note) - base)),
		base + 12
	]);
	const chosen = $derived(midis[sel.degree - 1] ?? base);
	const marks = $derived(
		new Map<number, KeyMark>(
			midis.map((midi, i) => [
				midi,
				{ label: String((i % 7) + 1), root: i % 7 === 0, target: i === sel.degree - 1 }
			])
		)
	);

	const notes = $derived(tonesOnBoard(tones, tuning.current, FRETS));
	/** The tonic and the degree stay bright all over the neck. */
	const bright = $derived<Position>({
		id: 'degree',
		minFret: 0,
		maxFret: FRETS,
		notes: notes.filter((n) => n.degree === 1 || n.degree === sel.degree)
	});

	/** What is being played: for the key that lights up. */
	let run = $state.raw<number[]>([]);
	function play(next: number[], gap?: number) {
		run = next;
		void player.start(next, gap);
	}
	// The 7th leads up to the tonic above, the lower half of the scale down to the one below.
	const home = $derived(sel.degree > 4 ? base + 12 : base);

	$effect(() => {
		void midis;
		return () => player.stop();
	});

	const scaleOptions = $derived(
		(['major', 'aeolian'] as const).map((value: LessonScale) => ({
			value,
			label: text.scales[value]
		}))
	);
</script>

<LessonShell
	id="degrees"
	prediction={0}
	explorer={{
		page: 'scales',
		params: serializeSelection({
			...DEFAULT_SELECTION,
			tonicPc: sel.tonicPc,
			scale: sel.scale,
			label: 'degree'
		})
	}}
>
	{#snippet experiment()}
		<div class="controls">
			<NotePicker
				label={t().theory.lessons.scales.tonic}
				bind:value={sel.tonicPc}
				name={(pc: number) => tonicName(pc, sel.scale)}
			/>
			<SegmentedControl label={text.scale} options={scaleOptions} bind:value={sel.scale} />
		</div>
		<DegreePicker
			label={text.degree}
			items={tones.map((d) => ({ top: String(d.degree), bottom: d.note }))}
			bind:value={sel.degree}
			onpick={(degree) => playNote(midis[degree - 1] ?? base)}
		/>
		<div class="result" role="status">
			<strong>
				{text.result(sel.degree, tonic, note)} · {t().theory.degreeNames[
					degreeName(sel.degree, sel.scale)
				]}
			</strong>
			<span>{text.above(info.semitones, t().theory.interval(info))}</span>
		</div>
		<div class="controls">
			<button type="button" class="button primary" onclick={() => play([chosen, home], 800)}>
				<Play size={16} aria-hidden="true" />
				{text.home}
			</button>
			<button type="button" class="button" onclick={() => play(midis)}>
				<Play size={16} aria-hidden="true" />
				{text.all}
			</button>
		</div>
		<div class="wide">
			<PianoKeyboard
				from={48}
				{marks}
				name={(midi: number) =>
					tones.find((d) => pitchClass(d.note) === midi % 12)?.note ?? chromaticName(midi, 'sharp')}
				sounding={run[player.index] ?? null}
				onpress={playNote}
			/>
		</div>
		<div class="wide">
			<Fretboard
				frets={FRETS}
				tuning={tuning.current}
				{notes}
				label="degree"
				active={bright}
				band={false}
				outText={t().theory.otherNotes}
				onselect={(n: BoardNote) => {
					sel.degree = n.degree;
					playNote(n.midi);
				}}
			/>
		</div>
	{/snippet}

	{#snippet challenge()}
		<Challenge
			{...text.challenge}
			check={() => sel.tonicPc === 7 && sel.scale === 'major' && sel.degree === 3}
		/>
	{/snippet}
</LessonShell>

<style>
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: var(--space-4);
	}

	.result {
		display: grid;
		color: var(--color-text-secondary);
	}

	.result strong {
		font-size: 18px;
		color: var(--color-text);
	}

	.wide {
		width: 100%;
	}
</style>
