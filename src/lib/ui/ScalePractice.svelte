<script lang="ts">
	import { onDestroy } from 'svelte';
	import Play from '@lucide/svelte/icons/play';
	import Pause from '@lucide/svelte/icons/pause';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { tempo } from '#lib/state/tempo.svelte.ts';
	import { MIN_BPM, MAX_BPM } from '#lib/state/metronome.ts';
	import { audioContext } from '#lib/audio/context.ts';
	import { LOWEST, HIGHEST, play, preload, prepare, stopAll } from '#lib/audio/guitar.ts';
	import type { ExerciseStep } from '#lib/theory/scale/exercises.ts';

	let {
		steps,
		index = $bindable(),
		sound = $bindable(),
		repeat = $bindable(),
		strings
	}: {
		steps: ExerciseStep[];
		sound: boolean;
		repeat: boolean;
		index: number;
		strings: number;
	} = $props();
	let playing = $state(false);

	let unavailable = $state(false);
	const current = $derived(steps[index]);
	const visiblePosition = $derived(current?.position);
	const groups = $derived.by(() => {
		const rows: { first: number; notes: ExerciseStep[] }[] = [];
		steps.forEach((note, i) => {
			if (note.position !== visiblePosition) return;
			const row = rows.at(-1);
			if (row && row.notes[0]?.group === note.group) row.notes.push(note);
			else rows.push({ first: i, notes: [note] });
		});
		return rows;
	});
	const midis = $derived(steps.map((n) => n.midi));
	const silent = $derived(unavailable || midis.some((m) => m < LOWEST || m > HIGHEST));
	$effect(() => {
		if (!silent) preload(midis);
	});
	let unsubscribe: (() => void) | undefined;
	let pending: ReturnType<typeof setTimeout> | undefined;
	let run = 0;
	let finished = false;

	function pause() {
		run++;
		playing = false;
		unsubscribe?.();
		unsubscribe = undefined;
		clearTimeout(pending);
		stopAll();
	}
	onDestroy(() => {
		pause();
		index = 0;
	});
	function seek(i: number, hear = true) {
		pause();
		finished = false;
		index = (i + steps.length) % steps.length;
		const note = steps[index];
		if (hear && note && sound && !silent) void play(note.midi);
	}
	async function start() {
		const clock = tempo.clock;
		if (!clock) return;
		const ctx = audioContext();
		const token = ++run;
		playing = true;
		if (finished) index = 0;
		finished = false;
		let next = index;
		if (sound && !silent) {
			const ready = await prepare(midis);
			if (token !== run) return;
			unavailable = !ready;
		}
		unsubscribe = clock.follow((time, seconds) => {
			if (next === steps.length) {
				if (!repeat) {
					pending = setTimeout(
						() => {
							finished = true;
							pause();
						},
						Math.max(0, (time - ctx.currentTime) * 1000)
					);
					return;
				}
				next = steps[0]?.midi === steps.at(-1)?.midi ? 1 : 0;
			}
			const at = next++;
			const note = steps[at];
			if (!note) return;
			if (sound && !silent) void play(note.midi, { at: time, length: seconds * note.beats });
			pending = setTimeout(
				() => {
					if (token === run) index = at;
				},
				Math.max(0, (time - ctx.currentTime) * 1000)
			);
		});
	}
</script>

<div class="practice">
	<div class="row">
		<button aria-label={t().arpeggios.previousNote} onclick={() => seek(index - 1)}>
			<ChevronLeft size={18} />
		</button>
		<button class="play" onclick={() => (playing ? pause() : start())}>
			{#if playing}<Pause size={16} />{t().common.pause}{:else}<Play size={16} />{t().common
					.play}{/if}
		</button>
		<button aria-label={t().arpeggios.nextNote} onclick={() => seek(index + 1)}>
			<ChevronRight size={18} />
		</button>
		<button aria-label={t().arpeggios.restart} onclick={() => seek(0, false)}>
			<RotateCcw size={17} />
		</button>
		<label><input type="checkbox" bind:checked={repeat} />{t().practice.loop}</label>
		{#if silent}<span>{t().practice.silent}</span>{:else}
			<label>
				<input
					type="checkbox"
					checked={sound}
					onchange={() => {
						sound = !sound;
						if (!sound) stopAll();
					}}
				/>{t().common.sound}
			</label>
		{/if}
		<label>
			{tempo.bpm} BPM<input
				type="range"
				aria-label={t().practice.tempo}
				min={MIN_BPM}
				max={MAX_BPM}
				bind:value={tempo.bpm}
			/>
		</label>
	</div>
	{#if current}
		<p aria-live={playing ? 'off' : 'polite'}>
			<strong>{current.descending ? '↓ ' + t().practice.down : '↑ ' + t().practice.up}</strong>
			{#if current.position}
				· {current.position.name
					? t().positions.name(current.position.name) + ' · '
					: ''}{t().common.frets(current.position.minFret, current.position.maxFret)}
			{/if}
			· {index + 1} / {steps.length} · <strong>{current.name}</strong> ({current.interval}) · {t().board.string(
				strings - current.string
			)} · {current.fret ? t().board.fret(current.fret) : t().board.openString}{current.finger
				? ' · ' + t().arpeggios.fingerN(current.finger)
				: ''}
		</p>
	{/if}
	<div class="row notes">
		{#each groups as group (group.first)}
			<div class="group">
				{#each group.notes as n, j (j)}
					{@const i = group.first + j}
					<button
						aria-current={index === i ? 'step' : undefined}
						aria-label={`${i + 1}. ${n.name}, ${t().board.string(strings - n.string)}, ${t().board.fret(n.fret)}`}
						onclick={() => seek(i)}
					>
						{n.name}
					</button>
				{/each}
			</div>
		{/each}
	</div>
</div>

<style>
	.practice {
		display: grid;
		gap: var(--space-3);
		font-size: 14px;
		min-width: 0;
	}
	.row,
	label,
	button {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}
	.row {
		flex-wrap: wrap;
	}
	button {
		justify-content: center;
		min-height: 40px;
		min-width: 40px;
		padding: var(--space-2);
		background: var(--color-surface-raised);
		color: var(--color-text);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-sm);
		cursor: pointer;
	}
	button:hover {
		border-color: var(--color-text);
	}
	button[aria-current],
	.play {
		background: var(--color-primary-soft);
		color: var(--color-primary);
		border-color: var(--color-primary);
	}
	.play {
		min-width: 100px;
	}
	input {
		accent-color: var(--color-primary);
	}
	label {
		cursor: pointer;
	}
	.notes {
		gap: var(--space-3);
	}
	.group {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1);
	}
	.notes button {
		min-height: 34px;
		min-width: 34px;
		font-family: var(--font-mono);
	}
	p {
		font-variant-numeric: tabular-nums;
		color: var(--color-text-secondary);
	}
</style>
