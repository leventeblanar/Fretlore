<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { page } from '$app/state';
	import { replaceState } from '$app/navigation';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import VolumeX from '@lucide/svelte/icons/volume-x';
	import { play, preload, stopAll } from '#lib/audio/guitar.ts';
	import { QUALITY_GROUPS } from '#lib/catalog.ts';
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import {
		DEFAULT_ARPEGGIO_SELECTION,
		parseArpeggioSelection,
		serializeArpeggioSelection,
		type ArpeggioSelection
	} from '#lib/state/arpeggio-selection.ts';
	import { rootName } from '#lib/state/chord-selection.ts';
	import { arpeggioPositions, upAndDown } from '#lib/theory/arpeggios.ts';
	import { buildChord, chordOnBoard } from '#lib/theory/chords.ts';
	import { midiAt } from '#lib/theory/notes.ts';
	import { shiftPosition } from '#lib/theory/positions.ts';
	import { STANDARD } from '#lib/theory/tuning.ts';
	import Card from '#lib/ui/Card.svelte';
	import KeyWheel from '#lib/ui/KeyWheel.svelte';
	import PositionPicker from '#lib/ui/PositionPicker.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import Select from '#lib/ui/Select.svelte';

	const FRETS = 24;

	let sel = $state<ArpeggioSelection>({ ...DEFAULT_ARPEGGIO_SELECTION });

	const root = $derived(rootName(sel.rootPc, sel.quality));
	const chord = $derived(buildChord(root, sel.quality));
	const notes = $derived(chordOnBoard(chord, STANDARD, FRETS));
	const positions = $derived(arpeggioPositions(chord, STANDARD));
	const base = $derived(positions.find((p) => p.id === sel.position) ?? null);
	const upper = $derived(base && base.maxFret + 12 <= FRETS ? shiftPosition(base, 12) : null);
	const active = $derived(sel.octave && upper ? upper : base);

	// The route: up through the position and back down. `step` is where we are on it.
	const walk = $derived(active ? upAndDown(active.notes) : []);
	const routeKey = $derived(walk.map((n) => `${n.string}-${n.fret}`).join(','));
	let step = $state(0);
	let playing = $state(false);
	let tempo = $state<'slow' | 'medium' | 'fast'>('medium');
	const MS = { slow: 900, medium: 600, fast: 350 } as const;

	let sound = $state(true);

	/** Sound the note at step i of the route, if sound is on. */
	const sing = (i: number) => {
		const n = walk[i];
		if (sound && n) void play(midiAt(STANDARD, n), { length: Math.max(1, (MS[tempo] / 1000) * 2) });
	};

	$effect(() => {
		void routeKey;
		step = 0;
	});

	// Fetch the route's notes ahead of time, so the first press of play is not silent.
	$effect(() => preload(walk.map((n) => midiAt(STANDARD, n))));

	$effect(() => {
		if (!playing || walk.length < 2) return;
		const length = walk.length;
		const timer = setInterval(() => {
			step = (step + 1) % length;
			sing(step);
		}, MS[tempo]);
		return () => clearInterval(timer);
	});

	const toggle = () => {
		playing = !playing;
		if (playing) sing(step);
		else stopAll();
	};

	onDestroy(stopAll);

	const current = $derived(walk[step] ?? null);
	const noteAt = (n: { string: number; fret: number }) =>
		notes.find((x) => x.string === n.string && x.fret === n.fret);

	const go = (delta: number) => {
		playing = false;
		if (!walk.length) return;
		step = (step + delta + walk.length) % walk.length;
		sing(step);
	};

	// Keep the selection consistent: a position only if this chord has it, an octave only if it fits.
	$effect(() => {
		if (sel.position && !base) sel.position = DEFAULT_ARPEGGIO_SELECTION.position;
		if (sel.octave && !upper) sel.octave = false;
	});

	// URL state: read once in the browser (the page is prerendered), then keep the URL in step.
	let ready = false;
	onMount(() => {
		sel = parseArpeggioSelection(page.url.searchParams);
		ready = true;
	});
	$effect(() => {
		const query = serializeArpeggioSelection(sel).toString();
		if (!ready) return;
		const search = query ? `?${query}` : '';
		if (search === page.url.search) return;
		// Same page, only the query changes; page.url.pathname already includes the base path.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void replaceState(`${page.url.pathname}${search}`, {});
	});

	const nameFor = (pc: number) => rootName(pc, sel.quality);
	const range = (p: { minFret: number; maxFret: number }) => `${p.minFret}–${p.maxFret}. bund`;
	// Guitarist string numbers: 6 = low E … 1 = high E.
	const STRING_LABELS = ['E (6.)', 'A (5.)', 'D (4.)', 'G (3.)', 'H (2.)', 'e (1.)'];
	const where = (n: { string: number; fret: number }) =>
		`${STRING_LABELS[n.string] ?? ''} húr, ${n.fret === 0 ? 'üres' : `${n.fret}. bund`}`;

	const octaveOptions = $derived(
		base && upper
			? [
					{ value: 'low', label: range(base) },
					{ value: 'high', label: range(upper) }
				]
			: []
	);
	const octaveChoice = {
		get value() {
			return sel.octave ? 'high' : 'low';
		},
		set value(v: string) {
			sel.octave = v === 'high';
		}
	};

	const labelOptions = [
		{ value: 'name', label: 'Hang' },
		{ value: 'interval', label: 'Intervallum' }
	] as const;

	const tempoOptions = [
		{ value: 'slow', label: 'Lassú' },
		{ value: 'medium', label: 'Közepes' },
		{ value: 'fast', label: 'Gyors' }
	] as const;

	const legend = [
		{ family: 'root', text: 'Alaphang' },
		{ family: 'third', text: 'Terc' },
		{ family: 'seventh', text: 'Szeptim' },
		{ family: 'other', text: 'Többi akkordhang' }
	] as const;
</script>

<svelte:head><title>{chord.symbol} arpeggio · Fretlore</title></svelte:head>

<div class="page">
	<Card variant="panel">
		<div class="hero">
			<div>
				<p class="eyebrow">Arpeggio</p>
				<h1>{chord.symbol}</h1>
				<p class="formula">
					{#each chord.tones as t (t.label)}
						<span>{t.label}<small>{t.name}</small></span>
					{/each}
				</p>
			</div>
			<div class="control">
				<span aria-hidden="true">Felirat</span>
				<SegmentedControl
					label="Hangpontok felirata"
					options={labelOptions}
					bind:value={sel.label}
				/>
			</div>
		</div>

		<Fretboard
			frets={FRETS}
			{notes}
			label={sel.label}
			{active}
			route={active?.notes ?? []}
			step={current}
			describeAs="chord"
			name="Gitár fogólap, {chord.symbol} arpeggio{active ? `, ${active.label}` : ''}"
		/>

		<ul class="legend" aria-label="Jelmagyarázat">
			{#each legend as item (item.family)}
				<li><span class="swatch {item.family}" aria-hidden="true"></span>{item.text}</li>
			{/each}
			{#if active}
				<li><span class="swatch out" aria-hidden="true"></span>Fekvésen kívül</li>
				<li><span class="line" aria-hidden="true"></span>Bejárás</li>
				<li><span class="ring" aria-hidden="true"></span>Most szóló hang</li>
			{/if}
		</ul>

		<div class="positions">
			<PositionPicker {positions} bind:value={sel.position} />
			{#if octaveOptions.length}
				<div class="control">
					<span aria-hidden="true">Hol a nyakon</span>
					<SegmentedControl
						label="A fekvés helye a nyakon"
						options={octaveOptions}
						bind:value={octaveChoice.value}
					/>
				</div>
			{/if}
		</div>
	</Card>

	<Card title="Bejárás">
		{#if active && current}
			<div class="walk">
				<div class="transport">
					<button type="button" class="icon" aria-label="Előző hang" onclick={() => go(-1)}>
						<ChevronLeft size={20} />
					</button>
					<button type="button" class="primary" aria-pressed={playing} onclick={toggle}>
						{#if playing}<Pause size={18} /> Szünet{:else}<Play size={18} /> Lejátszás{/if}
					</button>
					<button type="button" class="icon" aria-label="Következő hang" onclick={() => go(1)}>
						<ChevronRight size={20} />
					</button>
					<button
						type="button"
						class="icon"
						aria-label="Vissza az elejére"
						onclick={() => {
							playing = false;
							stopAll();
							step = 0;
						}}
					>
						<RotateCcw size={18} />
					</button>
					<button
						type="button"
						class="icon"
						aria-label="Hang"
						aria-pressed={sound}
						title={sound ? 'Hang kikapcsolása' : 'Hang bekapcsolása'}
						onclick={() => {
							sound = !sound;
							if (!sound) stopAll();
						}}
					>
						{#if sound}<Volume2 size={18} />{:else}<VolumeX size={18} />{/if}
					</button>
					<div class="control">
						<span aria-hidden="true">Tempó</span>
						<SegmentedControl label="Tempó" options={tempoOptions} bind:value={tempo} />
					</div>
				</div>

				<p class="now" aria-live={playing ? 'off' : 'polite'}>
					<span class="count">{step + 1} / {walk.length}</span>
					<strong>{noteAt(current)?.name} ({noteAt(current)?.interval})</strong>
					<span>{where(current)}</span>
				</p>

				<ol class="steps" aria-label="A bejárás hangjai sorrendben">
					{#each walk as n, i (i)}
						{@const note = noteAt(n)}
						<li>
							<button
								type="button"
								class="step"
								class:current={i === step}
								aria-current={i === step ? 'step' : undefined}
								aria-label="{i + 1}. hang: {note?.name} ({note?.interval}), {where(n)}"
								onclick={() => {
									playing = false;
									step = i;
									sing(i);
								}}
							>
								<span class="tone">{sel.label === 'name' ? note?.name : note?.interval}</span>
								<span class="pos">{n.fret}</span>
							</button>
						</li>
					{/each}
				</ol>
				<p class="hint">
					Felfelé a fekvés legmélyebb hangjától a legmagasabbig, majd vissza. A kis szám a bund.
				</p>
			</div>
		{:else}
			<p class="empty">Válassz egy fekvést, és lépésenként végigvezet rajta.</p>
		{/if}
	</Card>

	<div class="grid">
		<Card title="Alaphang">
			<KeyWheel bind:value={sel.rootPc} name={nameFor} />
		</Card>

		<Card title="Akkord">
			<div class="chord">
				<Select label="Akkordtípus" groups={QUALITY_GROUPS} bind:value={sel.quality} />
				<ol class="tones" aria-label="Akkordhangok">
					{#each chord.tones as t (t.label)}
						<li class:root={t.role === 'root'}>
							<span class="interval">{t.label}</span>
							<span class="note">{t.name}</span>
						</li>
					{/each}
				</ol>
			</div>
		</Card>
	</div>
</div>

<style>
	.page {
		display: grid;
		gap: var(--space-4);
		max-width: 1600px;
	}

	.hero {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: var(--space-4);
		margin-bottom: var(--space-5);
	}

	.eyebrow {
		font-size: 12px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.formula {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
		margin-top: var(--space-1);
		font-family: var(--font-mono);
		font-size: 14px;
		color: var(--color-text-secondary);
	}

	.formula span {
		display: inline-flex;
		align-items: baseline;
		gap: 4px;
	}

	.formula small {
		font-family: var(--font-ui);
		font-size: 12px;
		color: var(--color-text-muted);
	}

	.control {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		min-width: 0;
		gap: var(--space-3);
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-5);
		margin: var(--space-4) 0 0;
		padding: 0;
		list-style: none;
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-secondary);
	}

	.legend li {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
	}

	.swatch {
		width: 12px;
		height: 12px;
		border-radius: 50%;
	}

	.swatch.root {
		background: var(--note-root);
	}

	.swatch.third {
		background: var(--iv-teal);
	}

	.swatch.seventh {
		background: var(--iv-lavender);
	}

	.swatch.other {
		background: var(--note-tone);
		box-shadow: inset 0 0 0 1.5px var(--note-tone-outline);
	}

	.swatch.out {
		background: var(--note-out);
		box-shadow: inset 0 0 0 1.5px var(--note-out-outline);
		opacity: 0.6;
	}

	.line {
		width: 20px;
		border-top: 2px dotted var(--color-text-secondary);
	}

	.ring {
		width: 12px;
		height: 12px;
		border: 2px solid var(--color-focus);
		border-radius: 50%;
	}

	.positions {
		display: grid;
		gap: var(--space-4);
		justify-items: start;
		margin-top: var(--space-5);
		padding-top: var(--space-4);
		border-top: 1px solid var(--color-border);
	}

	.walk {
		display: grid;
		gap: var(--space-4);
	}

	.transport {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
	}

	.transport .control {
		margin-left: var(--space-4);
	}

	button {
		font: inherit;
		cursor: pointer;
	}

	.icon {
		display: inline-grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		color: var(--color-text);
		transition: background-color var(--duration);
	}

	.icon:hover {
		background: var(--color-surface-hover);
	}

	.primary {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-width: 132px;
		min-height: 40px;
		padding: var(--space-2) var(--space-4);
		border: 0;
		border-radius: var(--radius-md);
		background: var(--color-primary);
		color: var(--color-on-primary);
		font-weight: 600;
		transition: background-color var(--duration);
	}

	.primary:hover {
		background: var(--color-primary-hover);
	}

	.primary:active {
		background: var(--color-primary-active);
	}

	.now {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--space-2) var(--space-4);
		color: var(--color-text-secondary);
	}

	.now strong {
		font-size: 20px;
		color: var(--color-text);
	}

	.count {
		font-family: var(--font-mono);
		font-size: 13px;
		color: var(--color-text-muted);
	}

	.steps {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.step {
		display: grid;
		justify-items: center;
		min-width: 44px;
		padding: var(--space-1) var(--space-2);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		color: var(--color-text);
		transition:
			background-color var(--duration),
			border-color var(--duration);
	}

	.step:hover {
		background: var(--color-surface-hover);
	}

	.step.current {
		border-color: var(--color-focus);
		background: var(--color-primary-soft);
	}

	.tone {
		font-family: var(--font-mono);
		font-size: 14px;
		font-weight: 600;
	}

	.pos {
		font-family: var(--font-mono);
		font-size: 11px;
		color: var(--color-text-muted);
	}

	.hint,
	.empty {
		font-size: 13px;
		color: var(--color-text-muted);
	}

	button:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}

	.grid {
		display: grid;
		grid-template-columns: minmax(280px, 1fr) minmax(0, 2fr);
		gap: var(--space-4);
	}

	.chord {
		display: grid;
		gap: var(--space-4);
	}

	.tones {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
		gap: var(--space-3);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.tones li {
		display: grid;
		gap: 2px;
		padding: var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
	}

	.tones .interval {
		font-family: var(--font-mono);
		font-size: 13px;
		font-weight: 600;
		color: var(--color-text-secondary);
	}

	.tones .note {
		font-size: 22px;
		font-weight: 700;
	}

	.tones li.root {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
	}

	.tones .root .note,
	.tones .root .interval {
		color: var(--color-primary);
	}

	@media (max-width: 900px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
