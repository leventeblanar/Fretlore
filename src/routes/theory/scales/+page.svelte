<script lang="ts">
	import Play from '@lucide/svelte/icons/play';
	import Square from '@lucide/svelte/icons/square';
	import { SCALES } from '#lib/catalog.ts';
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { createPlayer, playNote, startLesson } from '#lib/state/lesson.svelte.ts';
	import { DEFAULT_SELECTION, serializeSelection } from '#lib/state/selection.ts';
	import {
		defaultSteps,
		parseSteps,
		serializeSteps,
		stepsTonic
	} from '#lib/state/theory-selection.ts';
	import { tuning } from '#lib/state/tuning.svelte.ts';
	import { chromaticName } from '#lib/theory/intervals.ts';
	import { pitchClass } from '#lib/theory/notes.ts';
	import {
		buildScale,
		findScaleBySteps,
		midiFrom,
		pathOnNeck,
		scaleSteps
	} from '#lib/theory/scale/steps.ts';
	import { scaleDegrees, tonesOnBoard, tonicName, type BoardNote } from '#lib/theory/scales.ts';
	import Challenge from '#lib/ui/lesson/Challenge.svelte';
	import LessonShell from '#lib/ui/lesson/LessonShell.svelte';
	import NotePicker from '#lib/ui/lesson/NotePicker.svelte';
	import PianoKeyboard, { type KeyMark } from '#lib/ui/lesson/PianoKeyboard.svelte';
	import StepBuilder from '#lib/ui/lesson/StepBuilder.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';

	const FRETS = 24;
	const PRESETS = ['major', 'aeolian'] as const;
	type Preset = (typeof PRESETS)[number] | 'custom';

	let sel = $state(defaultSteps());
	let label = $state<'name' | 'interval'>('name');
	const player = createPlayer();

	startLesson(
		'scales',
		(params) => (sel = parseSteps(params)),
		() => serializeSteps(sel)
	);

	const text = $derived(t().theory.lessons.scales);
	const tonic = $derived(stepsTonic(sel));
	const built = $derived(buildScale(tonic, sel.steps));
	const scale = $derived(findScaleBySteps(sel.steps, SCALES));
	const preset = $derived<Preset>(PRESETS.find((p) => p === scale) ?? 'custom');

	const base = $derived(midiFrom(sel.tonicPc, 48));
	const midis = $derived(built.offsets.map((n) => base + n));
	const path = $derived(pathOnNeck(midis, tuning.current, FRETS));
	const notes = $derived(tonesOnBoard(built.tones, tuning.current, FRETS));

	/** What the last step lands on: the tonic again, or whatever note is there. */
	const landing = $derived(
		built.closes
			? { note: tonic, interval: '1' }
			: { note: chromaticName(sel.tonicPc + built.total, 'sharp'), interval: '?' }
	);
	const labels = $derived(
		[...built.tones, landing].map((tone) => (label === 'name' ? tone.note : tone.interval))
	);
	const marks = $derived(
		new Map<number, KeyMark>(
			midis.map((midi, i) => [
				midi,
				{ label: labels[i] ?? '', root: (midi - base) % 12 === 0 && (i === 0 || built.closes) }
			])
		)
	);

	/** Index in the scale of the note sounding now; a run down counts backwards. */
	let falling = $state(false);
	const sounding = $derived(player.playing ? (falling ? 7 - player.index : player.index) : -1);

	function playScale(down: boolean) {
		falling = down;
		void player.start(down ? midis.toReversed() : midis);
	}

	// A changed scale would no longer be what is playing.
	$effect(() => {
		void midis;
		return () => player.stop();
	});

	function pickPreset(next: Preset) {
		if (next !== 'custom') sel.steps = scaleSteps(next);
	}

	const presetOptions = $derived(
		([...PRESETS, ...(preset === 'custom' ? (['custom'] as const) : [])] as Preset[]).map(
			(value) => ({ value, label: text.presets[value] })
		)
	);
	const labelOptions = $derived([
		{ value: 'name' as const, label: text.labels.name },
		{ value: 'interval' as const, label: text.labels.interval }
	]);
	const verdict = $derived(
		scale
			? text.isScale(`${tonic} ${t().scales.names[scale]?.title ?? scale}`)
			: built.closes
				? text.unnamed
				: built.total < 12
					? text.short(12 - built.total)
					: text.long(built.total - 12)
	);
	const keyName = (midi: number) =>
		built.tones.find((tone) => pitchClass(tone.note) === midi % 12)?.note ??
		chromaticName(midi, 'sharp');

	/** The major scales around the circle of fifths, with their relative minors. */
	const rows = Array.from({ length: 12 }, (_, i) => {
		const tonic = tonicName(i * 7, 'major');
		const notes = scaleDegrees(tonic, 'major').map((d) => d.note);
		return { tonic, notes, minor: notes[5] };
	});

	let attempt = $state([2, 2, 2, 2, 2, 2, 2]);
</script>

<LessonShell
	id="scales"
	prediction={0}
	explorer={scale
		? {
				page: 'scales',
				params: serializeSelection({ ...DEFAULT_SELECTION, tonicPc: sel.tonicPc, scale, label })
			}
		: null}
	noExplorer={text.noLink}
>
	{#snippet experiment()}
		<div class="controls">
			<NotePicker
				label={text.tonic}
				bind:value={sel.tonicPc}
				name={(pc: number) => tonicName(pc, preset === 'aeolian' ? 'aeolian' : 'major')}
			/>
			<SegmentedControl
				label={text.preset}
				options={presetOptions}
				bind:value={() => preset, pickPreset}
			/>
			<SegmentedControl label={t().common.labelsName} options={labelOptions} bind:value={label} />
		</div>

		<div class="wide">
			<StepBuilder bind:steps={sel.steps} {labels} {sounding} />
			<p class="verdict" role="status">{verdict}</p>
			<p class="legend">{text.legend}</p>
		</div>

		<div class="controls">
			{#if player.playing}
				<button type="button" class="button primary" onclick={player.stop}>
					<Square size={16} aria-hidden="true" />
					{t().theory.stop}
				</button>
			{:else}
				<button type="button" class="button primary" onclick={() => playScale(false)}>
					<Play size={16} aria-hidden="true" />
					{text.up}
				</button>
				<button type="button" class="button" onclick={() => playScale(true)}>
					<Play size={16} aria-hidden="true" />
					{text.down}
				</button>
			{/if}
		</div>

		<div class="wide">
			<PianoKeyboard
				from={48}
				{marks}
				name={keyName}
				sounding={midis[sounding] ?? null}
				onpress={playNote}
			/>
		</div>
		<div class="wide">
			<Fretboard
				frets={FRETS}
				tuning={tuning.current}
				{notes}
				{label}
				step={path[sounding] ?? null}
				onselect={(n: BoardNote) => playNote(n.midi)}
			/>
		</div>
	{/snippet}

	{#snippet challenge()}
		<Challenge {...text.challenge} check={() => findScaleBySteps(attempt, ['major']) !== null}>
			<StepBuilder bind:steps={attempt} />
		</Challenge>
	{/snippet}

	{#snippet reference()}
		<table>
			<thead>
				<tr>
					<th scope="col">{t().theory.table.major}</th>
					<th scope="col">{text.labels.name}</th>
					<th scope="col">{t().theory.table.minor}</th>
				</tr>
			</thead>
			<tbody>
				{#each rows as row (row.tonic)}
					<tr>
						<td>{row.tonic}</td>
						<td>{row.notes.join(' ')}</td>
						<td>{row.minor}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	{/snippet}
</LessonShell>

<style>
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: var(--space-4);
	}

	.wide {
		width: 100%;
	}

	.verdict {
		margin-top: var(--space-1);
		font-weight: 600;
	}

	.legend {
		margin-top: var(--space-2);
		font-size: 13px;
		color: var(--color-text-muted);
	}
</style>
