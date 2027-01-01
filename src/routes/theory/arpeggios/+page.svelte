<script lang="ts">
	import Play from '@lucide/svelte/icons/play';
	import Square from '@lucide/svelte/icons/square';
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import {
		DEFAULT_ARPEGGIO_SELECTION,
		serializeArpeggioSelection
	} from '#lib/state/arpeggio-selection.ts';
	import {
		DEFAULT_ARPEGGIO,
		LESSON_CHORDS,
		MAX_START_FRET,
		parseArpeggio,
		serializeArpeggio
	} from '#lib/state/harmony-selection.ts';
	import { createPlayer, playNote, startLesson } from '#lib/state/lesson.svelte.ts';
	import { tuning } from '#lib/state/tuning.svelte.ts';
	import { buildChord, chordOnBoard } from '#lib/theory/chords.ts';
	import { ARPEGGIO_ORDERS, arpeggioRun } from '#lib/theory/harmony.ts';
	import type { Position } from '#lib/theory/positions.ts';
	import { scaleOnBoard, tonicName, type BoardNote } from '#lib/theory/scales.ts';
	import Challenge from '#lib/ui/lesson/Challenge.svelte';
	import LessonShell from '#lib/ui/lesson/LessonShell.svelte';
	import NotePicker from '#lib/ui/lesson/NotePicker.svelte';
	import PickMany from '#lib/ui/lesson/PickMany.svelte';
	import PositionPager from '#lib/ui/PositionPager.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import Select from '#lib/ui/Select.svelte';
	import ToneStrip from '#lib/ui/ToneStrip.svelte';

	const FRETS = 24;

	let sel = $state({ ...DEFAULT_ARPEGGIO });
	const player = createPlayer();

	startLesson(
		'arpeggios',
		(params) => (sel = parseArpeggio(params)),
		() => serializeArpeggio(sel)
	);

	const text = $derived(t().theory.lessons.arpeggios);
	const scale = $derived(LESSON_CHORDS[sel.quality] ?? 'major');
	const rootOf = $derived((pc: number) => tonicName(pc, scale));
	const root = $derived(rootOf(sel.rootPc));
	const chord = $derived(buildChord(root, sel.quality));
	const from = $derived(Math.min(sel.from, chord.tones.length - 1));

	const chordNotes = $derived(chordOnBoard(chord, tuning.current, FRETS));
	const notes = $derived(sel.scale ? scaleOnBoard(root, scale, tuning.current, FRETS) : chordNotes);
	const ringed = $derived(sel.scale ? new Set(chord.tones.map((tone) => tone.pc)) : undefined);

	/** The chord tones in the window going up, from the first one it should start on. */
	const rising = $derived.by(() => {
		const inside = chordNotes
			.filter((n) => n.fret >= sel.fret && n.fret <= sel.fret + 4)
			.sort((a, b) => a.midi - b.midi || b.string - a.string)
			// The same pitch on two strings is played once.
			.filter((n, i, all) => n.midi !== all[i - 1]?.midi);
		const start = inside.findIndex((n) => n.pc === chord.tones[from]?.pc);
		return start < 0 ? [] : inside.slice(start);
	});
	const run = $derived(arpeggioRun(rising, sel.order));
	const position = $derived<Position>({
		id: 'window',
		minFret: sel.fret,
		maxFret: sel.fret + 4,
		notes: sel.scale ? notes.filter((n) => n.fret >= sel.fret && n.fret <= sel.fret + 4) : rising
	});

	$effect(() => {
		void run;
		return () => player.stop();
	});

	const turn = (delta: number) =>
		(sel.fret = (sel.fret + delta + MAX_START_FRET + 1) % (MAX_START_FRET + 1));

	const chordGroups = $derived([
		{
			label: t().theory.chord.quality,
			options: Object.keys(LESSON_CHORDS).map((q) => ({
				value: q,
				label: t().qualities.names[q] ?? q
			}))
		}
	]);
	const orderOptions = $derived(
		ARPEGGIO_ORDERS.map((value) => ({ value, label: text.orders[value] }))
	);
	const startOptions = $derived(
		chord.tones.map((tone, i) => ({ value: i, label: `${tone.label} · ${tone.name}` }))
	);

	let picked = $state<string[]>([]);
</script>

<LessonShell
	id="arpeggios"
	prediction={0}
	explorer={{
		page: 'arpeggios',
		params: serializeArpeggioSelection({
			...DEFAULT_ARPEGGIO_SELECTION,
			rootPc: sel.rootPc,
			quality: sel.quality
		})
	}}
>
	{#snippet experiment()}
		<div class="controls">
			<NotePicker label={t().theory.chord.root} bind:value={sel.rootPc} name={rootOf} />
			<Select label={t().theory.chord.quality} groups={chordGroups} bind:value={sel.quality} />
			<ToneStrip
				label={chord.symbol}
				tones={chord.tones.map((tone) => ({
					note: tone.name,
					interval: tone.label,
					root: tone.role === 'root'
				}))}
			/>
		</div>
		<div class="controls">
			<SegmentedControl label={text.order} options={orderOptions} bind:value={sel.order} />
			<SegmentedControl
				label={text.start}
				options={startOptions}
				bind:value={() => from, (next) => (sel.from = next)}
			/>
			<SegmentedControl
				label={text.show}
				options={[
					{ value: 'chord', label: text.views.chord },
					{ value: 'scale', label: text.views.scale }
				]}
				bind:value={() => (sel.scale ? 'scale' : 'chord'), (next) => (sel.scale = next === 'scale')}
			/>
		</div>
		<div class="controls">
			{#if player.playing}
				<button type="button" class="button primary" onclick={player.stop}>
					<Square size={16} aria-hidden="true" />
					{t().theory.stop}
				</button>
			{:else}
				<button
					type="button"
					class="button primary"
					disabled={!run.length}
					onclick={() => player.start(run.map((n) => n.midi))}
				>
					<Play size={16} aria-hidden="true" />
					{t().theory.chord.apart}
				</button>
			{/if}
			<button
				type="button"
				class="button"
				disabled={!rising.length}
				onclick={() => player.together(rising.slice(0, chord.tones.length).map((n) => n.midi))}
			>
				{t().theory.chord.together}
			</button>
		</div>

		<div class="wide">
			<PositionPager count={MAX_START_FRET + 1} {turn}>
				{text.window(sel.fret, sel.fret + 4)}
				{#if !run.length}· {text.nothing}{/if}
			</PositionPager>
			<Fretboard
				frets={FRETS}
				tuning={tuning.current}
				{notes}
				label="interval"
				active={position}
				outText={t().theory.otherNotes}
				describeAs="chord"
				chordPitches={ringed}
				route={player.playing ? run : []}
				step={run[player.index] ?? null}
				onselect={(n: BoardNote) => playNote(n.midi)}
			/>
			{#if sel.scale}
				<p class="around">{text.around(root, t().scales.names[scale]?.title ?? scale)}</p>
			{/if}
		</div>
	{/snippet}

	{#snippet challenge()}
		<Challenge {...text.challenge} check={() => picked.toSorted().join() === 'B,F'}>
			<PickMany
				label={text.challenge.notes}
				options={['G', 'A', 'B', 'C', 'D', 'E', 'F', 'F#']}
				bind:picked
			/>
		</Challenge>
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

	.around {
		margin-top: var(--space-3);
		color: var(--color-text-secondary);
	}
</style>
