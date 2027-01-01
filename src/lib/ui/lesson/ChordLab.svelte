<script lang="ts">
	/** The experiment of the lessons on triads and seventh chords: build, invert, hear, find on the neck. */
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { stringNames } from '#lib/i18n/strings.ts';
	import { stackRoot, type StackSelection } from '#lib/state/harmony-selection.ts';
	import { createPlayer, playNote } from '#lib/state/lesson.svelte.ts';
	import { tuning } from '#lib/state/tuning.svelte.ts';
	import { chordOnBoard } from '#lib/theory/chords.ts';
	import { stackChord, stackOffsets, stackQuality, stackedThirds } from '#lib/theory/harmony.ts';
	import { chromaticName, foldOctave } from '#lib/theory/intervals.ts';
	import { midiAt } from '#lib/theory/notes.ts';
	import { fretRange, type Position } from '#lib/theory/positions.ts';
	import { midiFrom } from '#lib/theory/scale/steps.ts';
	import type { BoardNote } from '#lib/theory/scales.ts';
	import { closeVoicings } from '#lib/theory/voicings.ts';
	import PositionPager from '../PositionPager.svelte';
	import SegmentedControl from '../SegmentedControl.svelte';
	import Select from '../Select.svelte';
	import ChordStack from './ChordStack.svelte';
	import NotePicker from './NotePicker.svelte';
	import PianoKeyboard, { type KeyMark } from './PianoKeyboard.svelte';

	interface Props {
		sel: StackSelection;
		/** Quality ids to choose from. */
		qualities: readonly string[];
	}

	let { sel = $bindable(), qualities }: Props = $props();

	const FRETS = 24;
	const player = createPlayer();

	const text = $derived(t().theory.chord);
	const chord = $derived(stackChord(stackRoot(sel), sel.offsets));
	const quality = $derived(stackQuality(sel.offsets));
	const thirds = $derived(
		stackedThirds(chord).map((i) => `${t().theory.interval(i)} (${i.semitones})`)
	);

	/** The lowest string the shape is on; a chord needs as many strings as it has notes. */
	let chosenString = $state(1);
	const lastString = $derived(tuning.current.strings.length - chord.tones.length);
	const string = $derived(Math.min(chosenString, lastString));
	const voicing = $derived(
		closeVoicings(chord, { tuning: tuning.current, string, maxFret: FRETS }).find(
			(v) => v.inversion === sel.inversion
		)
	);
	const shape = $derived.by((): Position | null => {
		if (!voicing) return null;
		const notes = voicing.frets.flatMap((fret, at) =>
			fret === null ? [] : [{ string: at, fret }]
		);
		return { id: 'shape', notes, ...fretRange(notes) };
	});
	/** What sounds is what the neck shows; without a shape, the chord on the piano. */
	const midis = $derived.by(() => {
		if (shape) return shape.notes.map((p) => midiAt(tuning.current, p));
		const order = [...chord.tones.slice(sel.inversion), ...chord.tones.slice(0, sel.inversion)];
		const out: number[] = [];
		for (const tone of order) out.push(midiFrom(tone.pc, (out.at(-1) ?? 47) + 1));
		return out;
	});
	const notes = $derived(chordOnBoard(chord, tuning.current, FRETS));
	const marks = $derived(
		new Map<number, KeyMark>(
			midis.map((midi) => {
				const tone = chord.tones.find((x) => x.pc === midi % 12);
				return [midi, { label: tone?.name ?? '', root: tone?.role === 'root' }];
			})
		)
	);
	const pianoFrom = $derived(Math.floor((midis[0] ?? 48) / 12) * 12);
	const keyName = (midi: number) =>
		chord.tones.find((x) => x.pc === foldOctave(midi))?.name ?? chromaticName(midi, 'sharp');

	$effect(() => {
		void midis;
		return () => player.stop();
	});

	const qualityGroups = $derived([
		{
			label: text.quality,
			options: [
				...qualities.map((q) => ({ value: q, label: t().qualities.names[q] ?? q })),
				...(quality ? [] : [{ value: '', label: '–' }])
			]
		}
	]);
	const inversions = $derived(
		chord.tones.map((tone, i) => ({
			value: i,
			label: `${tone.name} · ${text.inversions[i]}`
		}))
	);
</script>

<div class="controls">
	<NotePicker
		label={text.root}
		bind:value={sel.rootPc}
		name={(pc: number) => stackRoot({ rootPc: pc, offsets: sel.offsets })}
	/>
	<Select
		label={text.quality}
		groups={qualityGroups}
		bind:value={() => quality ?? '', (q) => q && (sel.offsets = stackOffsets(q))}
	/>
</div>

<ChordStack {chord} bind:offsets={sel.offsets} />

<div class="result" role="status">
	<strong>
		{chord.tones.map((tone) => tone.name).join(' – ')}{quality ? ` = ${chord.symbol}` : ''}
	</strong>
	<span>{text.thirds(thirds)}</span>
	{#if quality}<span>{t().qualities.names[quality]}</span>{:else}<span>{text.unnamed}</span>{/if}
</div>

<div class="controls">
	<SegmentedControl label={text.inversion} options={inversions} bind:value={sel.inversion} />
	<button type="button" class="button primary" onclick={() => player.together(midis)}>
		{text.together}
	</button>
	<button type="button" class="button" onclick={() => player.start(midis)}>{text.apart}</button>
</div>

<div class="wide">
	<PianoKeyboard
		from={pianoFrom}
		{marks}
		name={keyName}
		sounding={midis[player.index] ?? null}
		onpress={playNote}
	/>
</div>

<div class="wide">
	<PositionPager
		count={lastString + 1}
		turn={(delta) => (chosenString = (string + delta + lastString + 1) % (lastString + 1))}
	>
		{#if shape}
			{text.shape(t().board.stringShort(stringNames(tuning.current)[string]!))}
		{:else}
			{text.noShape}
		{/if}
	</PositionPager>
	<Fretboard
		frets={FRETS}
		tuning={tuning.current}
		{notes}
		label="name"
		active={shape}
		outText={t().theory.otherNotes}
		describeAs="chord"
		step={shape?.notes[player.index] ?? null}
		onselect={(n: BoardNote) => playNote(n.midi)}
	/>
</div>

<style>
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: var(--space-4);
	}

	.result {
		display: grid;
		gap: var(--space-1);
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
