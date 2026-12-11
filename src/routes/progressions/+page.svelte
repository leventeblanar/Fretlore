<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import VolumeX from '@lucide/svelte/icons/volume-x';
	import { play, preload, stopAll, strum } from '#lib/audio/guitar.ts';
	import { SCALE_GROUPS, SCALES } from '#lib/catalog.ts';
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import {
		DEFAULT_PROGRESSION_SELECTION,
		PROGRESSION_SCALES,
		parseProgressionSelection,
		serializeProgressionSelection,
		type ProgressionSelection
	} from '#lib/state/progression-selection.ts';
	import { arpeggioPositions } from '#lib/theory/arpeggios.ts';
	import { chordOnBoard } from '#lib/theory/chords.ts';
	import { diatonicChords } from '#lib/theory/diatonic.ts';
	import { midiAt, type FretPos } from '#lib/theory/notes.ts';
	import { PROGRESSIONS, nearestPosition } from '#lib/theory/progressions.ts';
	import { tonicName } from '#lib/theory/scales.ts';
	import { STANDARD } from '#lib/theory/tuning.ts';
	import { REGIONS } from '#lib/theory/voicings.ts';
	import Card from '#lib/ui/Card.svelte';
	import KeyWheel from '#lib/ui/KeyWheel.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import Select from '#lib/ui/Select.svelte';

	const FRETS = 24;
	const ALL = PROGRESSIONS[0] ?? { id: 'all', degrees: [1, 2, 3, 4, 5, 6, 7] };

	let sel = $state<ProgressionSelection>({ ...DEFAULT_PROGRESSION_SELECTION });

	const info = $derived(SCALES.find((s) => s.id === sel.scale) ?? SCALES[0]);
	const tonic = $derived(tonicName(sel.tonicPc, sel.scale));
	const chords = $derived(diatonicChords(tonic, sel.scale, sel.sevenths));
	const progression = $derived(PROGRESSIONS.find((p) => p.id === sel.progression) ?? ALL);
	const steps = $derived(progression.degrees.flatMap((d) => chords[d - 1] ?? []));
	const current = $derived(steps[sel.step] ?? steps[0] ?? null);
	const region = $derived(REGIONS[sel.region] ?? { minFret: 5, maxFret: 9 });

	// Each chord as an arpeggio, in the position nearest the chosen region: the hand stays put.
	const positionOf = (c: (typeof chords)[number]) =>
		nearestPosition(arpeggioPositions(c.chord, STANDARD), region.minFret, FRETS);
	const active = $derived(current ? positionOf(current) : null);
	const route = $derived(active?.notes ?? []);
	const notes = $derived(current ? chordOnBoard(current.chord, STANDARD, FRETS) : []);

	// Playback: up through each chord's arpeggio, then on to the next chord.
	let note = $state(0);
	let playing = $state(false);
	let sound = $state(true);
	let tempo = $state<'slow' | 'medium' | 'fast'>('medium');
	const MS = { slow: 700, medium: 450, fast: 280 } as const;
	const routeKey = $derived(route.map((n) => `${n.string}-${n.fret}`).join(','));

	$effect(() => {
		void routeKey;
		note = 0;
	});

	// Fetch every note of the progression ahead, so playback does not stall at a chord change.
	$effect(() =>
		preload(steps.flatMap((c) => positionOf(c)?.notes.map((n) => midiAt(STANDARD, n)) ?? []))
	);

	const sing = (n: FretPos | undefined) => {
		if (sound && n)
			void play(midiAt(STANDARD, n), { length: Math.max(1, (MS[tempo] / 1000) * 2.5) });
	};

	$effect(() => {
		if (!playing) return;
		const timer = setInterval(() => {
			if (note + 1 < route.length) {
				note += 1;
			} else {
				sel.step = (sel.step + 1) % Math.max(1, steps.length);
				note = 0;
			}
			sing(route[note]);
		}, MS[tempo]);
		return () => clearInterval(timer);
	});

	function toggle() {
		playing = !playing;
		if (playing) sing(route[note]);
		else stopAll();
	}

	/** Jump to a chord of the progression and strum it. */
	function goTo(i: number) {
		playing = false;
		stopAll();
		sel.step = (i + steps.length) % Math.max(1, steps.length);
		note = 0;
		const c = steps[sel.step];
		const shape = c ? positionOf(c) : null;
		if (sound && shape) strum(shape.notes.map((n) => midiAt(STANDARD, n)));
	}

	onDestroy(stopAll);

	// Keep the step inside the progression when it gets shorter.
	$effect(() => {
		if (sel.step >= steps.length) sel.step = 0;
	});

	// URL state: read once in the browser (the page is prerendered), then keep the URL in step.
	let ready = false;
	onMount(() => {
		sel = parseProgressionSelection(page.url.searchParams);
		ready = true;
	});
	$effect(() => {
		const query = serializeProgressionSelection(sel).toString();
		if (!ready) return;
		const search = query ? `?${query}` : '';
		if (search === location.search) return;
		// Same page, only the query changes (shallow: no navigation, no load, no scroll);
		// page.url.pathname already includes the base path.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(`${page.url.pathname}${search}`, { shallow: true, replace: true });
	});

	const nameFor = (pc: number) => tonicName(pc, sel.scale);

	const progressionOptions = $derived(
		PROGRESSIONS.map((p) => ({
			value: p.id,
			label:
				p.id === 'all'
					? 'Minden fok'
					: p.degrees.map((d) => chords[d - 1]?.numeral ?? '?').join(' – ')
		}))
	);

	const regionOptions = REGIONS.map((r, i) => ({
		value: i,
		label: r.minFret === 0 ? 'Nyitott' : `${r.minFret}–${r.maxFret}`
	}));

	const chordSizeOptions = [
		{ value: 3, label: 'Hármashangzat' },
		{ value: 4, label: 'Négyeshangzat' }
	];
	const chordSize = {
		get value() {
			return sel.sevenths ? 4 : 3;
		},
		set value(n: number) {
			sel.sevenths = n === 4;
		}
	};

	const scaleGroups = SCALE_GROUPS.map((g) => ({
		label: g.label,
		options: g.options
			.filter((s) => PROGRESSION_SCALES.includes(s))
			.map((s) => ({ value: s.id, label: s.label }))
	})).filter((g) => g.options.length);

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
		{ family: 'other', text: 'Többi akkordhang' },
		{ family: 'out', text: 'Fekvésen kívül' }
	] as const;
</script>

<svelte:head>
	<title>{tonic} {info?.title} · Progressziók · Fretlore</title>
</svelte:head>

<div class="page">
	<Card variant="panel">
		<div class="hero">
			<div>
				<p class="eyebrow">Progresszió · {tonic} {info?.title}</p>
				<h1>
					{#if current}<span class="numeral">{current.numeral}</span>
						{current.chord.symbol}{/if}
				</h1>
				{#if current}
					<p class="formula">
						{#each current.chord.tones as t (t.label)}
							<span>{t.label}<small>{t.name}</small></span>
						{/each}
					</p>
				{/if}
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

		<ol class="tiles" aria-label="A progresszió akkordjai">
			{#each steps as s, i (i)}
				<li>
					<button
						type="button"
						class="tile"
						class:current={i === sel.step}
						aria-current={i === sel.step ? 'step' : undefined}
						aria-label="{i + 1}. akkord: {s.numeral}, {s.chord.symbol}"
						onclick={() => goTo(i)}
					>
						<span class="tile-numeral">{s.numeral}</span>
						<span class="tile-symbol">{s.chord.symbol}</span>
						<span class="tile-notes">{s.chord.tones.map((t) => t.name).join(' ')}</span>
					</button>
				</li>
			{/each}
		</ol>

		<Fretboard
			frets={FRETS}
			{notes}
			label={sel.label}
			{active}
			{route}
			step={route[note] ?? null}
			describeAs="chord"
			name="Gitár fogólap, {current?.chord.symbol ?? ''} arpeggio{active
				? `, ${active.minFret}–${active.maxFret}. bund`
				: ''}"
		/>

		<ul class="legend" aria-label="Jelmagyarázat">
			{#each legend as item (item.family)}
				<li><span class="swatch {item.family}" aria-hidden="true"></span>{item.text}</li>
			{/each}
			<li><span class="line" aria-hidden="true"></span>Bejárás</li>
			<li><span class="ring" aria-hidden="true"></span>Most szóló hang</li>
		</ul>

		<div class="transport">
			<button
				type="button"
				class="icon"
				aria-label="Előző akkord"
				onclick={() => goTo(sel.step - 1)}
			>
				<ChevronLeft size={20} />
			</button>
			<button type="button" class="primary" aria-pressed={playing} onclick={toggle}>
				{#if playing}<Pause size={18} /> Szünet{:else}<Play size={18} /> Lejátszás{/if}
			</button>
			<button
				type="button"
				class="icon"
				aria-label="Következő akkord"
				onclick={() => goTo(sel.step + 1)}
			>
				<ChevronRight size={20} />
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

		<div class="filters">
			<div class="control">
				<span aria-hidden="true">Progresszió</span>
				<SegmentedControl
					label="Progresszió"
					options={progressionOptions}
					bind:value={sel.progression}
				/>
			</div>
			<div class="control">
				<span aria-hidden="true">Hol a nyakon</span>
				<SegmentedControl label="Régió a nyakon" options={regionOptions} bind:value={sel.region} />
			</div>
		</div>
		<p class="hint">
			Minden akkord arpeggióként szól, abban a fekvésben, amelyik a választott régióhoz a
			legközelebb esik, így a kéz egy helyen marad. Egy csempére kattintva oda ugrik és megpengeti.
		</p>
	</Card>

	<div class="grid">
		<Card title="Hangnem">
			<KeyWheel bind:value={sel.tonicPc} name={nameFor} />
		</Card>

		<Card title="Skála">
			<div class="scale">
				<Select label="Skálatípus" groups={scaleGroups} bind:value={sel.scale} />
				<div class="control">
					<span aria-hidden="true">Akkordok</span>
					<SegmentedControl
						label="Akkordok mérete"
						options={chordSizeOptions}
						bind:value={chordSize.value}
					/>
				</div>
				<ol class="degrees" aria-label="A skála fokain épülő akkordok">
					{#each chords as c (c.degree)}
						<li class:root={c.degree === 1}>
							<span class="degree">{c.degree}. fok</span>
							<span class="note">{c.numeral}</span>
							<span class="symbol">{c.chord.symbol}</span>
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
		margin-bottom: var(--space-4);
	}

	.eyebrow {
		font-size: 12px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	h1 .numeral {
		margin-right: var(--space-2);
		color: var(--color-primary);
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

	.tiles {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
		gap: var(--space-2);
		margin: 0 0 var(--space-4);
		padding: 0;
		list-style: none;
	}

	.tile {
		display: grid;
		gap: 2px;
		width: 100%;
		padding: var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		color: var(--color-text);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			background-color var(--duration),
			border-color var(--duration);
	}

	.tile:hover {
		background: var(--color-surface-hover);
	}

	.tile.current {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
	}

	.tile-numeral {
		font-size: 20px;
		font-weight: 700;
	}

	.tile.current .tile-numeral {
		color: var(--color-primary);
	}

	.tile-symbol {
		font-family: var(--font-mono);
		font-size: 14px;
		font-weight: 600;
		color: var(--color-text-secondary);
	}

	.tile-notes {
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

	.transport {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
		margin-top: var(--space-5);
		padding-top: var(--space-4);
		border-top: 1px solid var(--color-border);
	}

	.transport .control {
		margin-left: var(--space-4);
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
		cursor: pointer;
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
		font: inherit;
		font-weight: 600;
		cursor: pointer;
		transition: background-color var(--duration);
	}

	.primary:hover {
		background: var(--color-primary-hover);
	}

	.primary:active {
		background: var(--color-primary-active);
	}

	button:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}

	.filters {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3) var(--space-6);
		margin-top: var(--space-4);
	}

	.hint {
		margin-top: var(--space-3);
		font-size: 13px;
		color: var(--color-text-muted);
	}

	.grid {
		display: grid;
		grid-template-columns: minmax(280px, 1fr) minmax(0, 2fr);
		gap: var(--space-4);
	}

	.scale {
		display: grid;
		gap: var(--space-4);
	}

	.degrees {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
		gap: var(--space-3);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.degrees li {
		display: grid;
		gap: 2px;
		padding: var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
	}

	.degree {
		font-size: 12px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.note {
		font-size: 20px;
		font-weight: 700;
	}

	.symbol {
		font-family: var(--font-mono);
		font-size: 13px;
		font-weight: 600;
		color: var(--color-text-secondary);
	}

	.degrees li.root {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
	}

	.degrees .root .note {
		color: var(--color-primary);
	}

	@media (max-width: 900px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
