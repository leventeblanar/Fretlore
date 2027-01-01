<script lang="ts">
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { stringNames } from '#lib/i18n/strings.ts';
	import { createPlayer, playNote, startLesson } from '#lib/state/lesson.svelte.ts';
	import {
		DEFAULT_INTERVAL,
		parseInterval,
		serializeInterval
	} from '#lib/state/theory-selection.ts';
	import { tuning } from '#lib/state/tuning.svelte.ts';
	import {
		chromaticLabel,
		chromaticName,
		foldOctave,
		intervalBetween,
		intervalName,
		intervalShapes,
		noteAway,
		parseIntervalName
	} from '#lib/theory/intervals.ts';
	import { fretRange, type Position } from '#lib/theory/positions.ts';
	import { tonesOnBoard, tonicName, type BoardNote } from '#lib/theory/scales.ts';
	import Challenge from '#lib/ui/lesson/Challenge.svelte';
	import ChromaticRing from '#lib/ui/lesson/ChromaticRing.svelte';
	import LessonShell from '#lib/ui/lesson/LessonShell.svelte';
	import NotePicker from '#lib/ui/lesson/NotePicker.svelte';
	import Stepper from '#lib/ui/lesson/Stepper.svelte';
	import PositionPager from '#lib/ui/PositionPager.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';

	const FRETS = 24;

	let sel = $state({ ...DEFAULT_INTERVAL });
	let beyond = $state(false);
	let shapeIndex = $state(0);
	const player = createPlayer();

	startLesson(
		'intervals',
		(params) => {
			sel = parseInterval(params);
			beyond = sel.semitones > 12;
		},
		() => serializeInterval(sel)
	);

	const text = $derived(t().theory.lessons.intervals);
	const signed = $derived(sel.direction === 'up' ? sel.semitones : -sel.semitones);
	const from = $derived(tonicName(sel.fromPc, 'major'));
	/** Written in a fixed octave: only the letters and the distance matter here. */
	const to = $derived(
		noteAway(`${from}4`, intervalName(sel.semitones, sel.respelled), sel.direction)
	);
	const toName = $derived(to.replace(/-?\d+$/, ''));
	const info = $derived(intervalBetween(`${from}4`, to));
	const toPc = $derived(foldOctave(sel.fromPc + signed));
	const noteName = $derived((pc: number) =>
		pc === toPc && pc !== sel.fromPc
			? toName
			: pc === sel.fromPc
				? from
				: chromaticName(pc, from.includes('b') ? 'flat' : 'sharp')
	);

	const shapes = $derived(intervalShapes(sel.fromPc, signed, tuning.current, FRETS));
	const shape = $derived(shapes[Math.min(shapeIndex, shapes.length - 1)]);
	const notes = $derived(
		tonesOnBoard(
			[
				{ degree: 1, note: from, interval: '1' },
				{ degree: info.number, note: toName, interval: chromaticLabel(signed) }
			],
			tuning.current,
			FRETS
		)
	);
	const active = $derived.by((): Position | null => {
		if (!shape) return null;
		const pair = [shape.from, shape.to];
		return { id: 'shape', notes: pair, ...fretRange(pair) };
	});
	const midis = $derived(shape ? [shape.from.midi, shape.to.midi] : []);

	$effect(() => {
		void midis;
		return () => player.stop();
	});

	function moveEnd(pc: number) {
		const distance = foldOctave(sel.direction === 'up' ? pc - sel.fromPc : sel.fromPc - pc);
		sel.semitones = distance + (beyond ? 12 : 0);
	}

	/** Dragging the first note leaves the second where it is. */
	function moveStart(pc: number) {
		const end = toPc;
		sel.fromPc = pc;
		moveEnd(end);
	}

	function setBeyond(next: boolean) {
		beyond = next;
		if (next && sel.semitones <= 12) sel.semitones = Math.min(24, sel.semitones + 12);
		if (!next && sel.semitones > 12) sel.semitones -= 12;
	}

	/** Every interval within an octave, the tritone under both its names. */
	const rows = Array.from({ length: 13 }, (_, semitones) => semitones)
		.flatMap((semitones) =>
			(semitones === 6 ? [false, true] : [false]).map((other) => ({
				semitones,
				name: intervalName(semitones, other)
			}))
		)
		.map((row) => ({ ...row, note: noteAway('C4', row.name, 'up').replace(/\d+$/, '') }));

	const isFifth = () =>
		sel.fromPc === 0 && sel.direction === 'up' && info.number === 5 && info.quality === 'P';
</script>

<LessonShell id="intervals" prediction={0}>
	{#snippet experiment()}
		<div class="row">
			<ChromaticRing
				startPc={sel.fromPc}
				distance={signed}
				name={noteName}
				center={String(sel.semitones)}
				onend={moveEnd}
				onstart={moveStart}
			/>
			<div class="side">
				<p class="result" role="status">
					<strong>{from} → {toName}: {t().theory.interval(info)}</strong>
					<span>{t().theory.semitones(sel.semitones)}</span>
				</p>
				<div class="controls">
					<NotePicker
						label={text.from}
						bind:value={sel.fromPc}
						name={(pc: number) => tonicName(pc, 'major')}
					/>
					<Stepper label={text.distance} bind:value={sel.semitones} max={beyond ? 24 : 12} />
				</div>
				<div class="controls">
					<SegmentedControl
						label={text.direction}
						options={[
							{ value: 'up', label: text.up },
							{ value: 'down', label: text.down }
						]}
						bind:value={sel.direction}
					/>
					<SegmentedControl
						label={text.range}
						options={[
							{ value: 'within', label: text.within },
							{ value: 'beyond', label: text.beyond }
						]}
						bind:value={
							() => (beyond ? 'beyond' : 'within'), (next) => setBeyond(next === 'beyond')
						}
					/>
				</div>
				<div class="controls">
					<button
						type="button"
						class="button primary"
						disabled={!shape}
						onclick={() => player.start(midis, 700)}
					>
						{text.apart}
					</button>
					<button
						type="button"
						class="button"
						disabled={!shape}
						onclick={() => player.together(midis)}
					>
						{text.together}
					</button>
					<button
						type="button"
						class="button toggle"
						aria-pressed={sel.respelled}
						onclick={() => (sel.respelled = !sel.respelled)}
					>
						{text.spelling}
					</button>
				</div>
			</div>
		</div>

		<div class="wide">
			<PositionPager
				count={shapes.length}
				turn={(delta) =>
					(shapeIndex =
						(Math.min(shapeIndex, shapes.length - 1) + delta + shapes.length) % shapes.length)}
			>
				{#if shape}
					{text.shape(
						shapes.indexOf(shape) + 1,
						shapes.length,
						t().board.stringShort(stringNames(tuning.current)[shape.from.string]!)
					)}
				{/if}
			</PositionPager>
			<Fretboard
				frets={FRETS}
				tuning={tuning.current}
				{notes}
				label="name"
				{active}
				outText={t().theory.otherNotes}
				describeAs="chord"
				step={player.index === 0 ? shape?.from : player.index === 1 ? shape?.to : null}
				onselect={(n: BoardNote) => playNote(n.midi)}
			/>
		</div>
	{/snippet}

	{#snippet challenge()}
		<Challenge {...text.challenge} check={isFifth} />
	{/snippet}

	{#snippet reference()}
		<table>
			<thead>
				<tr>
					<th scope="col">{t().theory.table.semitones}</th>
					<th scope="col">{t().theory.table.interval}</th>
					<th scope="col">{t().theory.table.fromC}</th>
				</tr>
			</thead>
			<tbody>
				{#each rows as row (row.name)}
					<tr>
						<td>{row.semitones}</td>
						<td>{t().theory.interval(parseIntervalName(row.name))}</td>
						<td>{row.note}</td>
					</tr>
				{/each}
			</tbody>
		</table>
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
		align-items: end;
		gap: var(--space-4);
	}

	.result {
		display: grid;
		font-size: 18px;
	}

	.result span {
		font-size: 14px;
		color: var(--color-text-muted);
	}

	.toggle[aria-pressed='true'] {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
		color: var(--color-primary);
	}

	.wide {
		width: 100%;
	}
</style>
