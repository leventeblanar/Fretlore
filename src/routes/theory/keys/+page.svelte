<script lang="ts">
	import Play from '@lucide/svelte/icons/play';
	import Square from '@lucide/svelte/icons/square';
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { defaultKey, parseKeyLesson, serializeKeyLesson } from '#lib/state/harmony-selection.ts';
	import { createPlayer, playNote, startLesson } from '#lib/state/lesson.svelte.ts';
	import {
		DEFAULT_PROGRESSION_SELECTION,
		newItem,
		serializeProgressionSelection
	} from '#lib/state/progression-selection.ts';
	import { tuning } from '#lib/state/tuning.svelte.ts';
	import { chordOnBoard } from '#lib/theory/chords.ts';
	import { diatonicChords } from '#lib/theory/diatonic.ts';
	import { smoothChords } from '#lib/theory/harmony.ts';
	import type { Position } from '#lib/theory/positions.ts';
	import { scaleDegrees, scaleOnBoard, tonicName, type BoardNote } from '#lib/theory/scales.ts';
	import Challenge from '#lib/ui/lesson/Challenge.svelte';
	import DegreePicker from '#lib/ui/lesson/DegreePicker.svelte';
	import LessonShell from '#lib/ui/lesson/LessonShell.svelte';
	import NotePicker from '#lib/ui/lesson/NotePicker.svelte';
	import PickMany from '#lib/ui/lesson/PickMany.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import Select from '#lib/ui/Select.svelte';

	const FRETS = 24;
	/** Each chord lasts a half note. */
	const BEATS = 2;

	let sel = $state(defaultKey());
	let bpm = $state(90);
	const player = createPlayer();
	/** The four slots are playing, not a single chord. */
	let inProgression = $state(false);

	startLesson(
		'keys',
		(params) => (sel = parseKeyLesson(params)),
		() => serializeKeyLesson(sel)
	);

	const text = $derived(t().theory.lessons.keys);
	const tonic = $derived(tonicName(sel.tonicPc, 'major'));
	const chords = $derived(diatonicChords(tonic, 'major', sel.sevenths));
	const pcs = (degree: number) => chords[degree - 1]?.chord.tones.map((tone) => tone.pc) ?? [];

	/** The slot being played leads the picture; otherwise the chosen degree. */
	const sounding = $derived(inProgression && player.playing ? player.index : -1);
	const degree = $derived(sel.progression[sounding] ?? sel.degree);
	const shown = $derived(chords[degree - 1]);

	/** Two octaves of the scale: a chord on the 7th degree reaches into the second one. */
	const ladder = $derived.by(() => {
		const notes = scaleDegrees(tonic, 'major').map((d) => d.note);
		const size = sel.sevenths ? 4 : 3;
		return [...notes, ...notes].slice(0, 13).map((note, i) => {
			const above = i - (degree - 1);
			return {
				note,
				degree: (i % 7) + 1,
				picked: above >= 0 && above % 2 === 0 && above / 2 < size
			};
		});
	});

	/** The scale, with the chord's own notes in it coloured by their place in the chord. */
	const notes = $derived.by((): BoardNote[] => {
		const at = (n: { string: number; fret: number }) => `${n.string}.${n.fret}`;
		const inChord = new Map(
			(shown ? chordOnBoard(shown.chord, tuning.current, FRETS) : []).map((n) => [at(n), n])
		);
		return scaleOnBoard(tonic, 'major', tuning.current, FRETS).map((n) => inChord.get(at(n)) ?? n);
	});
	const bright = $derived.by((): Position => {
		const inside = new Set(pcs(degree));
		return {
			id: 'chord',
			minFret: 0,
			maxFret: FRETS,
			notes: notes.filter((n) => inside.has(n.pc))
		};
	});

	function playChord(n: number) {
		inProgression = false;
		void player.start(smoothChords([pcs(n)]), 1200);
	}

	function playProgression() {
		inProgression = true;
		void player.start(smoothChords(sel.progression.map(pcs)), (60_000 / bpm) * BEATS);
	}

	$effect(() => {
		void [chords, sel.progression.join()];
		return () => player.stop();
	});

	function fill(slot: number, n: number) {
		if (n >= 1 && n <= 7) sel.progression[slot] = n;
	}
	function ondrop(event: DragEvent, slot: number) {
		event.preventDefault();
		fill(slot, Number(event.dataTransfer?.getData('text/plain')));
	}

	const chordGroups = $derived([
		{
			label: text.degree,
			options: chords.map((c) => ({
				value: String(c.degree),
				label: `${c.numeral} · ${c.chord.symbol}`
			}))
		}
	]);

	let picked = $state<string[]>([]);
</script>

<LessonShell
	id="keys"
	prediction={0}
	explorer={{
		page: 'progressions',
		params: serializeProgressionSelection({
			...DEFAULT_PROGRESSION_SELECTION,
			mode: 'chords',
			tonicPc: sel.tonicPc,
			items: sel.progression.map((n) => newItem(n, sel.sevenths))
		})
	}}
>
	{#snippet experiment()}
		<div class="controls">
			<NotePicker
				label={t().theory.lessons.scales.tonic}
				bind:value={sel.tonicPc}
				name={(pc: number) => tonicName(pc, 'major')}
			/>
			<SegmentedControl
				label={text.size}
				options={[
					{ value: 'triads', label: text.sizes.triads },
					{ value: 'sevenths', label: text.sizes.sevenths }
				]}
				bind:value={
					() => (sel.sevenths ? 'sevenths' : 'triads'),
					(next) => (sel.sevenths = next === 'sevenths')
				}
			/>
		</div>

		<DegreePicker
			label={text.degree}
			items={chords.map((c) => ({ top: c.numeral, bottom: c.chord.symbol }))}
			bind:value={() => degree, (next) => (sel.degree = next)}
			onpick={playChord}
			draggable
		/>

		<div class="wide">
			<p class="caption">{text.stack}</p>
			<ol class="ladder">
				{#each ladder as step, i (i)}
					<li class:picked={step.picked} class:root={step.picked && i === degree - 1}>
						<strong>{step.note}</strong><small>{step.degree}</small>
						{#if step.picked}<span class="visually-hidden">({text.picked})</span>{/if}
					</li>
				{/each}
			</ol>
			{#if shown}
				<p class="result" role="status">
					{text.result(
						shown.numeral,
						shown.chord.symbol,
						shown.chord.tones.map((tone) => tone.name).join(' – ')
					)}
				</p>
			{/if}
		</div>

		<section class="progression" aria-label={text.progression}>
			<h3>{text.progression}</h3>
			<div class="slots">
				{#each sel.progression as n, slot (slot)}
					<div
						class="slot"
						class:playing={sounding === slot}
						role="group"
						aria-label={text.slot(slot + 1)}
						ondragover={(e) => e.preventDefault()}
						ondrop={(e) => ondrop(e, slot)}
					>
						<Select
							label={text.slot(slot + 1)}
							groups={chordGroups}
							bind:value={() => String(n), (next) => fill(slot, Number(next))}
						/>
					</div>
				{/each}
			</div>
			<div class="controls">
				{#if inProgression && player.playing}
					<button type="button" class="button primary" onclick={player.stop}>
						<Square size={16} aria-hidden="true" />
						{t().theory.stop}
					</button>
				{:else}
					<button type="button" class="button primary" onclick={playProgression}>
						<Play size={16} aria-hidden="true" />
						{text.play}
					</button>
				{/if}
				<label class="tempo">
					{text.tempo}
					<input type="range" min="50" max="160" step="5" bind:value={bpm} />
					<output>{bpm} BPM</output>
				</label>
			</div>
		</section>

		<div class="wide">
			<Fretboard
				frets={FRETS}
				tuning={tuning.current}
				{notes}
				label="name"
				active={bright}
				band={false}
				outText={t().theory.otherNotes}
				onselect={(n: BoardNote) => playNote(n.midi)}
			/>
		</div>
	{/snippet}

	{#snippet challenge()}
		<Challenge {...text.challenge} check={() => picked.toSorted().join() === 'C,F,G'}>
			<PickMany
				label={text.challenge.chords}
				options={['C', 'D', 'E', 'F', 'G', 'A', 'Bb', 'B']}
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

	.caption {
		margin-bottom: var(--space-2);
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.ladder {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.ladder li {
		display: grid;
		place-content: center;
		width: 48px;
		height: 52px;
		border: 1px dashed var(--color-border-strong);
		border-radius: var(--radius-md);
		color: var(--color-text-muted);
		line-height: 1.2;
		text-align: center;
		transition:
			transform var(--duration),
			background-color var(--duration);
	}

	.ladder small {
		font: 11px var(--font-mono);
	}

	.ladder .picked {
		border: 2px solid var(--color-text);
		background: var(--note-tone);
		color: var(--color-text);
		transform: translateY(-4px);
	}

	.ladder .root {
		border-color: var(--note-root);
		background: var(--note-root);
		color: var(--note-root-label);
	}

	.result {
		margin-top: var(--space-3);
		font-size: 18px;
		font-weight: 650;
	}

	.progression {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-4);
		width: 100%;
		padding: var(--space-5) 0;
		border: 1px solid var(--color-border);
		border-width: 1px 0;
	}

	.slots {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr));
		gap: var(--space-3);
		max-width: 760px;
	}

	.slot {
		padding: var(--space-3);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
	}

	.slot.playing {
		border-color: var(--color-focus);
		box-shadow: 0 0 0 1px var(--color-focus);
	}

	.tempo {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3);
		min-height: 44px;
		font-size: 14px;
	}

	.tempo input {
		width: 140px;
		height: 44px;
		accent-color: var(--color-primary);
	}

	.tempo output {
		min-width: 8ch;
		font-family: var(--font-mono);
	}
</style>
