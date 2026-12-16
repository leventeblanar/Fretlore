<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import VolumeX from '@lucide/svelte/icons/volume-x';
	import { play, preload, stopAll } from '#lib/audio/guitar.ts';
	import { qualityOptions } from '#lib/catalog.ts';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import variantData from '#lib/data/arpeggio-variants.json';
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import {
		DEFAULT_ARPEGGIO_SELECTION,
		parseArpeggioSelection,
		serializeArpeggioSelection,
		type ArpeggioSelection
	} from '#lib/state/arpeggio-selection.ts';
	import { rootName } from '#lib/state/chord-selection.ts';
	import {
		applyVariant,
		parseVariants,
		toVariantRoute,
		variantsFor,
		type ArpeggioVariant
	} from '#lib/theory/arpeggio-variants.ts';
	import { arpeggioPositions, upAndDown } from '#lib/theory/arpeggios.ts';
	import { buildChord, chordOnBoard } from '#lib/theory/chords.ts';
	import { midiAt, type FretPos } from '#lib/theory/notes.ts';
	import type { BoardNote } from '#lib/theory/scales.ts';
	import { shiftPosition } from '#lib/theory/positions.ts';
	import { STANDARD } from '#lib/theory/tuning.ts';
	import Card from '#lib/ui/Card.svelte';
	import KeyWheel from '#lib/ui/KeyWheel.svelte';
	import PositionPicker from '#lib/ui/PositionPicker.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import Select from '#lib/ui/Select.svelte';

	const FRETS = 24;
	/** The variant editor only exists on the dev server (pnpm dev). */
	const dev = import.meta.env.DEV;

	let sel = $state<ArpeggioSelection>({ ...DEFAULT_ARPEGGIO_SELECTION });

	const root = $derived(rootName(sel.rootPc, sel.quality));
	const chord = $derived(buildChord(root, sel.quality));
	const notes = $derived(chordOnBoard(chord, STANDARD, FRETS));
	const positions = $derived(arpeggioPositions(chord, STANDARD));
	const base = $derived(positions.find((p) => p.id === sel.position) ?? null);

	// Recorded variants of this position (src/lib/data/arpeggio-variants.json), in every key.
	let allVariants = $state<ArpeggioVariant[]>(parseVariants(variantData));
	const variants = $derived(base ? variantsFor(allVariants, sel.quality, base.id) : []);
	const variant = $derived(variants[Number(sel.variant) - 1] ?? null);
	const shape = $derived(base && variant ? applyVariant(variant, base) : base);
	const upper = $derived(shape && shape.maxFret + 12 <= FRETS ? shiftPosition(shape, 12) : null);
	const shown = $derived(sel.octave && upper ? upper : shape);

	// Variant editor (dev server only): click the notes of a new route on the board.
	let recording = $state(false);
	let draft = $state<FretPos[]>([]);
	let draftName = $state('');
	let draftNote = $state('');
	let saveError = $state('');
	const editing = $derived(dev && recording && shown !== null);
	const active = $derived(editing && shown ? { ...shown, notes: draft } : shown);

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

	const current = $derived(editing ? (draft.at(-1) ?? null) : (walk[step] ?? null));
	const noteAt = (n: { string: number; fret: number }) =>
		notes.find((x) => x.string === n.string && x.fret === n.fret);

	const go = (delta: number) => {
		playing = false;
		if (!walk.length) return;
		step = (step + delta + walk.length) % walk.length;
		sing(step);
	};

	// Keep the selection consistent: a position only if this chord has it, a variant only if
	// recorded, an octave only if it fits.
	$effect(() => {
		if (sel.position && !base) sel.position = DEFAULT_ARPEGGIO_SELECTION.position;
		if (sel.variant && !variant) sel.variant = '';
		if (sel.octave && !upper) sel.octave = false;
	});

	function startRecording() {
		playing = false;
		stopAll();
		sel.variant = '';
		draft = [];
		draftName = '';
		draftNote = '';
		saveError = '';
		recording = true;
	}

	function pick(n: BoardNote) {
		if (draft.some((d) => d.string === n.string && d.fret === n.fret)) return;
		draft = [...draft, { string: n.string, fret: n.fret }];
		if (sound) void play(midiAt(STANDARD, n));
	}

	async function store(next: ArpeggioVariant[]): Promise<boolean> {
		saveError = '';
		try {
			const res = await fetch('/__fretnoesis/arpeggio-variants', {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(next)
			});
			if (!res.ok) throw new Error(await res.text());
			allVariants = next;
			return true;
		} catch (e) {
			saveError = t().arpeggios.saveFailed(e instanceof Error ? e.message : String(e));
			return false;
		}
	}

	async function save() {
		if (!base || !shown || draft.length < 2) return;
		const name = draftName.trim() || `v${variants.length + 1}`;
		const note = draftNote.trim();
		const entry: ArpeggioVariant = {
			quality: sel.quality,
			position: base.id,
			name,
			...(note ? { note } : {}),
			// Relative to the position as shown (maybe 12 frets up): the same shape in every key.
			route: toVariantRoute(draft, shown)
		};
		const next = [...allVariants, entry];
		if (!(await store(next))) return;
		recording = false;
		draft = [];
		sel.variant = String(variantsFor(next, sel.quality, base.id).length);
	}

	async function remove(v: ArpeggioVariant) {
		if (await store(allVariants.filter((x) => x !== v))) sel.variant = '';
	}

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
		if (search === location.search) return;
		// Same page, only the query changes (shallow: no navigation, no load, no scroll);
		// page.url.pathname already includes the base path.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(`${page.url.pathname}${search}`, { shallow: true, replace: true });
	});

	const nameFor = (pc: number) => rootName(pc, sel.quality);
	const range = (p: { minFret: number; maxFret: number }) => t().common.frets(p.minFret, p.maxFret);
	const where = (n: { string: number; fret: number }) => t().arpeggios.where(n.string, n.fret);
	// The shown position's name: 'From the 3rd', with the variant if one is laid on it.
	const shownName = $derived(
		shown?.name
			? `${t().positions.name(shown.name)}${shown.variant ? ` · ${shown.variant}` : ''}`
			: null
	);

	const variantOptions = $derived([
		{ value: '', label: t().arpeggios.basic },
		...variants.map((v, i) => ({ value: String(i + 1), label: v.name }))
	]);

	const octaveOptions = $derived(
		shape && upper
			? [
					{ value: 'low', label: range(shape) },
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

	const labelOptions = $derived([
		{ value: 'name', label: t().common.note },
		{ value: 'interval', label: t().common.interval }
	] as const);

	const tempoOptions = $derived([
		{ value: 'slow', label: t().common.slow },
		{ value: 'medium', label: t().common.medium },
		{ value: 'fast', label: t().common.fast }
	] as const);

	const legend = $derived([
		{ family: 'root', text: t().common.root },
		{ family: 'third', text: t().common.third },
		{ family: 'seventh', text: t().common.seventh },
		{ family: 'other', text: t().common.otherChordTones }
	]);

	const qualityGroups = $derived(qualityOptions(t()));
</script>

<svelte:head><title>{chord.symbol} arpeggio · FretNoesis</title></svelte:head>

<div class="page">
	<Card variant="panel">
		<div class="hero">
			<div>
				<p class="eyebrow">Arpeggio</p>
				<h1>{chord.symbol}</h1>
				<p class="formula">
					{#each chord.tones as tone (tone.label)}
						<span>{tone.label}<small>{tone.name}</small></span>
					{/each}
				</p>
			</div>
			<div class="control">
				<span aria-hidden="true">{t().common.labels}</span>
				<SegmentedControl
					label={t().common.labelsName}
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
			onselect={editing ? pick : undefined}
			describeAs="chord"
			name={t().arpeggios.boardName(chord.symbol, active ? shownName : null)}
		/>

		<ul class="legend" aria-label={t().common.legend}>
			{#each legend as item (item.family)}
				<li><span class="swatch {item.family}" aria-hidden="true"></span>{item.text}</li>
			{/each}
			{#if active}
				<li><span class="swatch out" aria-hidden="true"></span>{t().common.outside}</li>
				<li><span class="line" aria-hidden="true"></span>{t().common.route}</li>
				<li><span class="ring" aria-hidden="true"></span>{t().common.sounding}</li>
			{/if}
		</ul>

		<div class="positions">
			<PositionPicker {positions} bind:value={sel.position} />
			{#if variants.length && !editing}
				<div class="control">
					<span aria-hidden="true">{t().arpeggios.variant}</span>
					<SegmentedControl
						label={t().arpeggios.variants}
						options={variantOptions}
						bind:value={sel.variant}
					/>
					{#if variant?.note}<span class="variant-note">{variant.note}</span>{/if}
				</div>
			{/if}
			{#if octaveOptions.length}
				<div class="control">
					<span aria-hidden="true">{t().common.whereOnNeck}</span>
					<SegmentedControl
						label={t().common.positionOnNeck}
						options={octaveOptions}
						bind:value={octaveChoice.value}
					/>
				</div>
			{/if}
		</div>
	</Card>

	<Card title={t().arpeggios.route}>
		{#if editing}
			<p class="hint">{t().arpeggios.recordHint}</p>
		{:else if active && current}
			<div class="walk">
				<div class="transport">
					<button
						type="button"
						class="icon"
						aria-label={t().arpeggios.previousNote}
						onclick={() => go(-1)}
					>
						<ChevronLeft size={20} />
					</button>
					<button type="button" class="primary" aria-pressed={playing} onclick={toggle}>
						{#if playing}<Pause size={18} /> {t().common.pause}{:else}<Play size={18} />
							{t().common.play}{/if}
					</button>
					<button
						type="button"
						class="icon"
						aria-label={t().arpeggios.nextNote}
						onclick={() => go(1)}
					>
						<ChevronRight size={20} />
					</button>
					<button
						type="button"
						class="icon"
						aria-label={t().arpeggios.restart}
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
						aria-label={t().common.sound}
						aria-pressed={sound}
						title={sound ? t().common.mute : t().common.unmute}
						onclick={() => {
							sound = !sound;
							if (!sound) stopAll();
						}}
					>
						{#if sound}<Volume2 size={18} />{:else}<VolumeX size={18} />{/if}
					</button>
					<div class="control">
						<span aria-hidden="true">{t().common.tempo}</span>
						<SegmentedControl label={t().common.tempo} options={tempoOptions} bind:value={tempo} />
					</div>
				</div>

				<p class="now" aria-live={playing ? 'off' : 'polite'}>
					<span class="count">{step + 1} / {walk.length}</span>
					<strong>{noteAt(current)?.name} ({noteAt(current)?.interval})</strong>
					<span>{where(current)}</span>
				</p>

				<ol class="steps" aria-label={t().arpeggios.steps}>
					{#each walk as n, i (i)}
						{@const note = noteAt(n)}
						<li>
							<button
								type="button"
								class="step"
								class:current={i === step}
								aria-current={i === step ? 'step' : undefined}
								aria-label={t().arpeggios.step(
									i + 1,
									`${note?.name} (${note?.interval}), ${where(n)}`
								)}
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
				<p class="hint">{t().arpeggios.walkHint}</p>
			</div>
		{:else}
			<p class="empty">{t().arpeggios.empty}</p>
		{/if}

		{#if dev && base}
			<section class="editor" aria-label={t().arpeggios.editor}>
				<h3>{t().arpeggios.ownVariants} <span>{t().arpeggios.devOnly}</span></h3>
				{#if recording}
					<p class="count">{t().arpeggios.recorded(draft.length)}</p>
					<div class="fields">
						<label>
							<span>{t().arpeggios.name}</span>
							<input bind:value={draftName} placeholder="v{variants.length + 1}" />
						</label>
						<label class="wide">
							<span>{t().arpeggios.remark}</span>
							<input bind:value={draftNote} placeholder={t().arpeggios.remarkPlaceholder} />
						</label>
					</div>
					<div class="actions">
						<button
							type="button"
							class="secondary"
							disabled={!draft.length}
							onclick={() => (draft = draft.slice(0, -1))}
						>
							{t().arpeggios.undo}
						</button>
						<button
							type="button"
							class="secondary"
							onclick={() => {
								recording = false;
								draft = [];
							}}
						>
							{t().arpeggios.discard}
						</button>
						<button type="button" class="primary" disabled={draft.length < 2} onclick={save}>
							{t().arpeggios.save}
						</button>
					</div>
				{:else}
					<ul class="variant-list">
						{#each variants as v (v)}
							<li>
								<strong>{v.name}</strong>
								{#if v.note}<span>{v.note}</span>{/if}
								<button type="button" class="secondary" onclick={() => remove(v)}>
									{t().arpeggios.remove}
								</button>
							</li>
						{/each}
					</ul>
					<button type="button" class="secondary" onclick={startRecording}>
						{t().arpeggios.newVariant(
							base.name ? t().positions.name(base.name) : base.id,
							t().qualities.names[sel.quality] ?? sel.quality
						)}
					</button>
					<p class="hint">
						{t().arpeggios.saveHint[0]} <code>src/lib/data/arpeggio-variants.json</code>
						{t().arpeggios.saveHint[1]}
					</p>
				{/if}
				{#if saveError}<p class="error">{saveError}</p>{/if}
			</section>
		{/if}
	</Card>

	<div class="grid">
		<Card title={t().common.root}>
			<KeyWheel bind:value={sel.rootPc} name={nameFor} />
		</Card>

		<Card title={t().common.chord}>
			<div class="chord">
				<Select label={t().common.chordType} groups={qualityGroups} bind:value={sel.quality} />
				<ol class="tones" aria-label={t().common.chordTones}>
					{#each chord.tones as tone (tone.label)}
						<li class:root={tone.role === 'root'}>
							<span class="interval">{tone.label}</span>
							<span class="note">{tone.name}</span>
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

	.variant-note {
		font-weight: 400;
		color: var(--color-text-secondary);
	}

	.editor {
		display: grid;
		gap: var(--space-3);
		margin-top: var(--space-5);
		padding-top: var(--space-4);
		border-top: 1px dashed var(--color-border);
	}

	.editor h3 {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--space-3);
		font-size: 15px;
	}

	.editor h3 span {
		font-size: 12px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.editor .count {
		font-family: var(--font-ui);
	}

	.fields,
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
	}

	.fields label {
		display: grid;
		gap: var(--space-1);
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.fields .wide {
		flex: 1 1 280px;
	}

	input {
		min-height: 40px;
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		color: var(--color-text);
		font: inherit;
	}

	input:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 1px;
	}

	.secondary {
		justify-self: start;
		min-height: 36px;
		padding: var(--space-1) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		color: var(--color-text);
		font-weight: 600;
		transition: background-color var(--duration);
	}

	.secondary:hover:not(:disabled) {
		background: var(--color-surface-hover);
	}

	button:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.variant-list {
		display: grid;
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.variant-list li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3);
		color: var(--color-text-secondary);
	}

	.error {
		color: var(--color-danger);
	}

	@media (max-width: 900px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
