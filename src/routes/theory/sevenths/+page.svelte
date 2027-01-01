<script lang="ts">
	import { t } from '#lib/i18n/locale.svelte.ts';
	import {
		DEFAULT_CHORD_SELECTION,
		serializeChordSelection,
		type InversionFilter
	} from '#lib/state/chord-selection.ts';
	import {
		defaultSeventh,
		parseStack,
		serializeStack,
		stackRoot
	} from '#lib/state/harmony-selection.ts';
	import { createPlayer, startLesson } from '#lib/state/lesson.svelte.ts';
	import type { Chord } from '#lib/theory/chords.ts';
	import { stackChord, stackOffsets, stackQuality } from '#lib/theory/harmony.ts';
	import { midiFrom } from '#lib/theory/scale/steps.ts';
	import Challenge from '#lib/ui/lesson/Challenge.svelte';
	import ChordLab from '#lib/ui/lesson/ChordLab.svelte';
	import LessonShell from '#lib/ui/lesson/LessonShell.svelte';
	import Select from '#lib/ui/Select.svelte';

	const QUALITIES = ['maj7', '7', 'm7', 'mMaj7', 'm7b5', 'dim7'];

	let sel = $state(defaultSeventh());
	let other = $state('7');
	const player = createPlayer();

	startLesson(
		'sevenths',
		(params) => (sel = parseStack(params, defaultSeventh())),
		() => serializeStack(sel, defaultSeventh())
	);

	const text = $derived(t().theory.lessons.sevenths);
	const quality = $derived(stackQuality(sel.offsets));
	const root = $derived(stackRoot(sel));
	/** On the same root under the same name, so only the moved notes differ. */
	const pair = $derived([stackChord(root, sel.offsets), stackChord(root, stackOffsets(other))]);
	const changed = $derived(
		pair[0]?.tones.map((tone, i) => tone.name !== pair[1]?.tones[i]?.name) ?? []
	);
	const midis = (chord: Chord) => {
		const base = midiFrom(sel.rootPc, 48);
		return chord.tones.map((tone) => midiFrom(tone.pc, base));
	};

	$effect(() => {
		void pair;
		return () => player.stop();
	});

	const groups = $derived([
		{
			label: text.compare,
			options: QUALITIES.map((q) => ({ value: q, label: t().qualities.names[q] ?? q }))
		}
	]);
</script>

<LessonShell
	id="sevenths"
	prediction={0}
	explorer={quality
		? {
				page: 'chords',
				params: serializeChordSelection({
					...DEFAULT_CHORD_SELECTION,
					rootPc: sel.rootPc,
					quality,
					inversion: sel.inversion ? (String(sel.inversion) as InversionFilter) : 'all'
				})
			}
		: null}
	noExplorer={t().theory.chord.noLink}
>
	{#snippet experiment()}
		<ChordLab bind:sel qualities={QUALITIES} />

		<div class="compare">
			<div class="controls">
				<Select label={text.compare} {groups} bind:value={other} />
				<button type="button" class="button" onclick={() => player.start(pair.map(midis), 1600)}>
					{text.hear}
				</button>
			</div>
			{#each pair as chord, row (row)}
				<p class:playing={player.index === row}>
					<strong>{chord.quality.id ? chord.symbol : chord.root}</strong>
					{#each chord.tones as tone, i (i)}
						<span class="tone" class:changed={changed[i]}>
							{tone.name} <small>{tone.label}</small>
							{#if changed[i]}<span class="visually-hidden">({text.changed})</span>{/if}
						</span>
					{/each}
				</p>
			{/each}
			{#if !changed.includes(true)}<p>{text.same}</p>{/if}
		</div>
	{/snippet}

	{#snippet challenge()}
		<Challenge {...text.challenge} check={() => sel.rootPc === 0 && quality === '7'} />
	{/snippet}
</LessonShell>

<style>
	.compare {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-3);
		width: 100%;
		padding-top: var(--space-5);
		border-top: 1px solid var(--color-border);
	}

	.controls,
	p {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: var(--space-3);
	}

	p {
		align-items: center;
	}

	p strong {
		min-width: 90px;
		padding: var(--space-1) 0;
		border-bottom: 2px solid transparent;
	}

	.playing strong {
		border-color: var(--color-focus);
	}

	.tone {
		padding: var(--space-1) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		font-weight: 600;
	}

	.tone small {
		font: 12px var(--font-mono);
		color: var(--color-text-muted);
	}

	.changed {
		border: 2px solid var(--color-text);
	}
</style>
