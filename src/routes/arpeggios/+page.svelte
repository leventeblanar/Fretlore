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
	import { arpeggioQualityOptions } from '#lib/catalog.ts';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import {
		DEFAULT_ARPEGGIO_SELECTION,
		parseArpeggioSelection,
		serializeArpeggioSelection,
		type ArpeggioSelection
	} from '#lib/state/arpeggio-selection.ts';
	import { rootName } from '#lib/state/chord-selection.ts';
	import {
		FAMILIES,
		PROFILE_IDS,
		generateArpeggios,
		shiftPattern,
		type ArpeggioPattern,
		type Family,
		type ProfileId
	} from '#lib/theory/arpeggio/index.ts';
	import { patternPosition, walkRoute } from '#lib/theory/arpeggios.ts';
	import { buildChord, chordOnBoard } from '#lib/theory/chords.ts';
	import { midiAt } from '#lib/theory/notes.ts';
	import { STANDARD } from '#lib/theory/tuning.ts';
	import Card from '#lib/ui/Card.svelte';
	import KeyWheel from '#lib/ui/KeyWheel.svelte';
	import PositionPicker from '#lib/ui/PositionPicker.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import Select from '#lib/ui/Select.svelte';

	const FRETS = 24;
	/** The chosen hand size, kept in the browser like the language. */
	const HAND_KEY = 'fretnoesis-hand';

	let sel = $state<ArpeggioSelection>({ ...DEFAULT_ARPEGGIO_SELECTION });
	let hand = $state<ProfileId>('standard');

	const root = $derived(rootName(sel.rootPc, sel.quality));
	const chord = $derived(buildChord(root, sel.quality));
	const notes = $derived(chordOnBoard(chord, STANDARD, FRETS));
	// Every pattern of every family for this chord and hand (src/lib/theory/arpeggio).
	const result = $derived(generateArpeggios({ root, type: sel.quality, profile: hand }));
	const families = $derived(FAMILIES.filter((f) => result.patterns.some((p) => p.family === f)));
	const inFamily = $derived(result.patterns.filter((p) => p.family === sel.family));
	const pattern = $derived(inFamily.find((p) => p.id === sel.position) ?? null);
	// The same pattern an octave up, fingered again (open strings become fretted notes).
	const upper = $derived(
		pattern && patternPosition(pattern).maxFret + 12 <= FRETS ? shiftPattern(pattern, 12) : null
	);
	const shown = $derived(sel.octave && upper ? upper : pattern);
	const active = $derived(shown ? patternPosition(shown) : null);

	// The route: up with the ascending fingering, back down with the descending one.
	const walk = $derived(shown ? walkRoute(shown) : []);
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

	// Fingers on the board follow the direction being played.
	const fingers = $derived.by(() => {
		if (!shown) return undefined;
		const going = step < shown.up.notes.length ? shown.up : shown.down;
		return new Map(going.notes.map((n) => [`${n.string}-${n.fret}`, n.finger as number]));
	});

	const go = (delta: number) => {
		playing = false;
		if (!walk.length) return;
		step = (step + delta + walk.length) % walk.length;
		sing(step);
	};

	// Keep the selection consistent: a family this chord has, a pattern of that family,
	// an octave only if it fits.
	$effect(() => {
		if (!families.includes(sel.family)) sel.family = 'position';
		if (sel.position && !pattern) sel.position = inFamily[0]?.id ?? '';
		if (sel.octave && !upper) sel.octave = false;
	});

	// URL state: read once in the browser (the page is prerendered), then keep the URL in step.
	let ready = false;
	onMount(() => {
		sel = parseArpeggioSelection(page.url.searchParams);
		const stored = localStorage.getItem(HAND_KEY);
		if (stored && (PROFILE_IDS as readonly string[]).includes(stored)) hand = stored as ProfileId;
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
	$effect(() => {
		const value = hand;
		if (ready) localStorage.setItem(HAND_KEY, value);
	});

	const nameFor = (pc: number) => rootName(pc, sel.quality);
	const range = (p: { minFret: number; maxFret: number }) => t().common.frets(p.minFret, p.maxFret);
	const where = (n: { string: number; fret: number }) => t().arpeggios.where(n.string, n.fret);

	/** A pattern's name in the current language: 'From the 3rd', 'E shape', 'From the A (5th) string · 1st inversion'. */
	function title(p: ArpeggioPattern): string {
		const m = t().arpeggios;
		const n = p.name;
		if (n.kind === 'from' || n.kind === 'shape') return t().positions.name(n);
		if (n.kind === 'sweep')
			return `${m.families.sweep} · ${m.strings(n.strings)} · ${m.inversion(n.inversion)}`;
		return `${m.fromString(n.string)} · ${m.inversion(n.inversion)} · ${m.octaves(n.octaves)}`;
	}
	const shownName = $derived(shown ? title(shown) : null);

	/** The picker for the families with many patterns: grouped by start string or string count. */
	const patternGroups = $derived.by(() => {
		const m = t().arpeggios;
		const groups: { label: string; options: { value: string; label: string }[] }[] = [];
		for (const p of inFamily) {
			const n = p.name;
			let group = '';
			let label = '';
			if (n.kind === 'sweep') {
				group = m.strings(n.strings);
				label = `${m.fromString(n.from)} · ${m.inversion(n.inversion)}`;
			} else if (n.kind === 'string') {
				group = m.fromString(n.string);
				label = `${m.inversion(n.inversion)} · ${m.octaves(n.octaves)}`;
			}
			let target = groups.find((g) => g.label === group);
			if (!target) groups.push((target = { label: group, options: [] }));
			target.options.push({ value: p.id, label: `${label} · ${range(p)}` });
		}
		return [
			{ label: t().positions.legend, options: [{ value: '', label: t().positions.wholeNeck }] },
			...groups
		];
	});
	const windowFamily = $derived(sel.family === 'position' || sel.family === 'caged');

	const familyOptions = $derived(
		families.map((f) => ({ value: f, label: t().arpeggios.families[f] ?? f }))
	);
	const familyChoice = {
		get value(): string {
			return sel.family;
		},
		set value(v: string) {
			const family = v as Family;
			sel.family = family;
			sel.octave = false;
			sel.position = result.patterns.find((p) => p.family === family)?.id ?? '';
		}
	};

	const octaveOptions = $derived(
		pattern && upper
			? [
					{ value: 'low', label: range(patternPosition(pattern)) },
					{ value: 'high', label: range(patternPosition(upper)) }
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

	const handOptions = $derived(
		PROFILE_IDS.map((id) => ({ value: id, label: t().arpeggios.hands[id] ?? id }))
	);

	const labelOptions = $derived([
		{ value: 'name', label: t().common.note },
		{ value: 'interval', label: t().common.interval },
		{ value: 'finger', label: t().arpeggios.finger }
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

	/** What makes the shown pattern hard, for the difficulty line. */
	const facts = $derived.by(() => {
		if (!shown) return [];
		const m = t().arpeggios;
		const x = shown.difficulty.features;
		return [
			m.handFrets(x.handFrets),
			...(x.shifts ? [m.shifts(x.shifts)] : []),
			...(x.stretches ? [m.stretches(x.stretches)] : []),
			...(x.rolls ? [m.rolls(x.rolls)] : [])
		];
	});

	const qualityGroups = $derived(arpeggioQualityOptions(t()));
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
			{fingers}
			describeAs="chord"
			name={t().arpeggios.boardName(chord.symbol, shownName)}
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
			<div class="control">
				<span aria-hidden="true">{t().arpeggios.family}</span>
				<SegmentedControl
					label={t().arpeggios.family}
					options={familyOptions}
					bind:value={familyChoice.value}
				/>
			</div>
			<p class="family-hint">{t().arpeggios.familyHints[sel.family]}</p>
			{#if windowFamily}
				<PositionPicker positions={inFamily.map(patternPosition)} bind:value={sel.position} />
			{:else if inFamily.length}
				<Select label={t().arpeggios.pattern} groups={patternGroups} bind:value={sel.position} />
			{:else}
				<p class="family-hint">{t().arpeggios.noPatterns}</p>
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
			{#if shown}
				<p class="difficulty">
					<span class="caption">{t().arpeggios.difficulty}</span>
					<span class="dots" aria-hidden="true">
						{#each [1, 2, 3, 4, 5] as level (level)}
							<span class:on={level <= shown.difficulty.level}></span>
						{/each}
					</span>
					<strong>{t().arpeggios.levels[shown.difficulty.level - 1]}</strong>
					<span>{facts.join(' · ')}</span>
				</p>
			{/if}
			<div class="control">
				<span aria-hidden="true">{t().arpeggios.hand}</span>
				<SegmentedControl label={t().arpeggios.handName} options={handOptions} bind:value={hand} />
				<span class="family-hint">{t().arpeggios.handHint}</span>
			</div>
		</div>
	</Card>

	<Card title={t().arpeggios.route}>
		{#if active && current}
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
					<span>{where(current)}, {t().arpeggios.fingerN(current.finger)}</span>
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
									`${note?.name} (${note?.interval}), ${where(n)}, ${t().arpeggios.fingerN(n.finger)}`
								)}
								onclick={() => {
									playing = false;
									step = i;
									sing(i);
								}}
							>
								<span class="tone">{sel.label === 'name' ? note?.name : note?.interval}</span>
								<span class="pos">{n.fret}</span>
								<span class="finger">{n.finger === 0 ? '○' : n.finger}</span>
							</button>
						</li>
					{/each}
				</ol>
				<p class="hint">{t().arpeggios.walkHint}</p>
			</div>
		{:else}
			<p class="empty">{t().arpeggios.empty}</p>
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

	.family-hint {
		max-width: 60ch;
		font-size: 13px;
		color: var(--color-text-muted);
	}

	.difficulty {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-3);
		font-size: 13px;
		color: var(--color-text-secondary);
	}

	.difficulty .caption {
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.dots {
		display: inline-flex;
		gap: 4px;
	}

	.dots span {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--color-border);
	}

	.dots span.on {
		background: var(--color-text-secondary);
	}

	.difficulty strong {
		color: var(--color-text);
	}

	.finger {
		font-family: var(--font-mono);
		font-size: 11px;
		color: var(--color-text-secondary);
	}

	@media (max-width: 900px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
