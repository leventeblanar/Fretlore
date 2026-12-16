<script lang="ts">
	import { onMount } from 'svelte';
	import Play from '@lucide/svelte/icons/play';
	import { preload, strum } from '#lib/audio/guitar.ts';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { QUALITY_GROUPS } from '#lib/catalog.ts';
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import {
		BASS_STRINGS,
		DEFAULT_CHORD_SELECTION,
		parseChordSelection,
		rootName,
		serializeChordSelection,
		type ChordSelection,
		type ChordView,
		type InversionFilter,
		type StringMode
	} from '#lib/state/chord-selection.ts';
	import { ADDED_TONES, buildChord, chordOnBoard } from '#lib/theory/chords.ts';
	import type { Position } from '#lib/theory/positions.ts';
	import { midiAt } from '#lib/theory/notes.ts';
	import { STANDARD } from '#lib/theory/tuning.ts';
	import {
		REGIONS,
		closeVoicings,
		nearestRegion,
		shiftVoicing,
		voicingRange,
		voicingTones,
		voicings,
		voicingsOnString,
		type Voicing
	} from '#lib/theory/voicings.ts';
	import Card from '#lib/ui/Card.svelte';
	import KeyWheel from '#lib/ui/KeyWheel.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import Select from '#lib/ui/Select.svelte';
	import ToneChips from '#lib/ui/ToneChips.svelte';
	import VoicingPicker from '#lib/ui/VoicingPicker.svelte';

	const FRETS = 24;

	let sel = $state<ChordSelection>({ ...DEFAULT_CHORD_SELECTION, added: [] });

	const root = $derived(rootName(sel.rootPc, sel.quality));
	const byString = $derived(sel.view === 'string');
	// Close shapes (1-3-5, 3-5-1, 5-1-3 on adjacent strings) use the basic chord, without added tones.
	const close = $derived(byString && sel.mode === 'close');
	const chord = $derived(buildChord(root, sel.quality, close ? [] : sel.added));
	const region = $derived(REGIONS[sel.region] ?? REGIONS[0] ?? { minFret: 0, maxFret: 4 });
	const all = $derived(
		close
			? closeVoicings(chord, { tuning: STANDARD, string: sel.bass, maxFret: FRETS })
			: byString
				? voicingsOnString(chord, { tuning: STANDARD, string: sel.bass, maxFret: FRETS })
				: voicings(chord, { tuning: STANDARD, ...region })
	);
	const shown = $derived(
		sel.inversion === 'all' ? all : all.filter((v) => String(v.inversion) === sel.inversion)
	);
	const chosen = $derived(shown.find((v) => v.id === sel.voicing) ?? shown[0] ?? null);

	// The string view can show a shape an octave up, when it fits on the neck.
	const fitsHigher = (v: Voicing) => voicingRange(v).maxFret + 12 <= FRETS;
	const lift = (v: Voicing) => (byString && sel.octave && fitsHigher(v) ? shiftVoicing(v, 12) : v);
	const listed = $derived(shown.map(lift));
	const played = $derived(chosen && lift(chosen));
	const elsewhere = $derived(
		all.length || byString ? null : nearestRegion(chord, sel.region, STANDARD)
	);
	const otherStrings = $derived(
		all.length || !byString
			? []
			: BASS_STRINGS.filter(
					(s) =>
						s !== sel.bass &&
						voicingsOnString(chord, { tuning: STANDARD, string: s, perInversion: 1 }).length
				)
	);

	// What the board shows: the voicing in color, the other chord tones faded. The band marks
	// the region, or in the string view the voicing itself, so it jumps along with it.
	const active = $derived<Position | null>(
		played && {
			id: played.id,
			label: chord.symbol,
			...(byString ? voicingRange(played) : region),
			notes: played.frets.flatMap((fret, string) => (fret === null ? [] : [{ string, fret }]))
		}
	);
	const muted = $derived(played ? played.frets.flatMap((f, s) => (f === null ? [s] : [])) : []);
	const notes = $derived(
		chordOnBoard(chord, STANDARD, FRETS).filter((n) => !(n.fret === 0 && muted.includes(n.string)))
	);

	// The chosen voicing's notes, low to high: fetched ahead, strummed on demand.
	const chosenMidis = $derived(
		played
			? played.frets.flatMap((fret, string) =>
					fret === null ? [] : [midiAt(STANDARD, { string, fret })]
				)
			: []
	);
	$effect(() => preload(chosenMidis));
	const strumChosen = () => strum(chosenMidis);

	const roles = (v: (typeof all)[number]) =>
		voicingTones(chord, v, STANDARD).map((t) => t?.role ?? null);

	// With the Hungarian article: 'az A (5.) húr', 'a mély E (6.) húr'.
	const STRING_NAMES = ['a mély E (6.)', 'az A (5.)', 'a D (4.)', 'a G (3.)'];
	const stringText = (s: number) => `${STRING_NAMES[s] ?? ''} húr`;
	const capitalized = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

	const rangeText = (i: number) => {
		const r = REGIONS[i];
		return r
			? r.minFret === 0
				? 'nyitott fekvés (0–4. bund)'
				: `${r.minFret}–${r.maxFret}. bund`
			: '';
	};

	// Added-tone chips: faded when the chord with that tone has no voicing in this region.
	const chips = $derived(
		(close ? [] : ADDED_TONES).map((t) => {
			if (sel.added.includes(t.id)) return { id: t.id };
			const withIt = buildChord(root, sel.quality, [...sel.added, t.id]);
			if (byString) {
				const on = (s: number) =>
					voicingsOnString(withIt, { tuning: STANDARD, string: s, perInversion: 1 }).length > 0;
				if (on(sel.bass)) return { id: t.id };
				const others = BASS_STRINGS.filter((s) => s !== sel.bass && on(s));
				return {
					id: t.id,
					unavailable: others.length
						? `Ezen a húron nem fogható le. Próbáld: ${others.map(stringText).join(', ')}.`
						: 'Ezzel a hanggal egyik basszushúron sem fogható le.'
				};
			}
			if (voicings(withIt, { tuning: STANDARD, ...region, limit: 1 }).length) return { id: t.id };
			const near = nearestRegion(withIt, sel.region, STANDARD);
			return {
				id: t.id,
				unavailable:
					near === null
						? 'Ezzel a hanggal sehol nem fogható le.'
						: `Itt nem fogható le. Legközelebb: ${rangeText(near)}.`
			};
		})
	);

	// Keep the selection consistent: drop a voicing id that is no longer in the list.
	// A close shape needs as many strings above the bass as it has notes; the octave only if it fits.
	$effect(() => {
		if (sel.voicing && !shown.some((v) => v.id === sel.voicing)) sel.voicing = '';
		if (close && sel.bass + chord.tones.length > STANDARD.strings.length) {
			sel.bass = STANDARD.strings.length - chord.tones.length;
		}
		if (sel.octave && !(byString && chosen && fitsHigher(chosen))) sel.octave = false;
	});

	// URL state: read once in the browser (the page is prerendered), then keep the URL in step.
	let ready = false;
	onMount(() => {
		sel = parseChordSelection(page.url.searchParams);
		ready = true;
	});
	$effect(() => {
		const query = serializeChordSelection(sel).toString();
		if (!ready) return;
		const search = query ? `?${query}` : '';
		if (search === location.search) return;
		// Same page, only the query changes (shallow: no navigation, no load, no scroll);
		// page.url.pathname already includes the base path.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(`${page.url.pathname}${search}`, { shallow: true, replace: true });
	});

	const voicingChoice = {
		get value() {
			return played?.id ?? '';
		},
		// The picker lists the shapes where they are shown (maybe 12 frets up); keep the base id.
		set value(id: string) {
			sel.voicing = shown[listed.findIndex((v) => v.id === id)]?.id ?? '';
		}
	};

	const fretText = (v: Voicing) => {
		const { minFret, maxFret } = voicingRange(v);
		return `${minFret}–${maxFret}. bund`;
	};
	const octaveOptions = $derived(
		byString && chosen && fitsHigher(chosen)
			? [
					{ value: 'low', label: fretText(chosen) },
					{ value: 'high', label: fretText(shiftVoicing(chosen, 12)) }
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

	const modeOptions = $derived<{ value: StringMode; label: string }[]>([
		{ value: 'close', label: `Szűk (${buildChord(root, sel.quality).tones.length} hang)` },
		{ value: 'full', label: 'Teljes fordítás' }
	]);

	const nameFor = (pc: number) => rootName(pc, sel.quality);

	const viewOptions: { value: ChordView; label: string }[] = [
		{ value: 'region', label: 'Fekvés szerint' },
		{ value: 'string', label: 'Húr szerint' }
	];

	const bassOptions = $derived(
		BASS_STRINGS.filter((s) => !close || s + chord.tones.length <= STANDARD.strings.length).map(
			(s) => ({
				value: s,
				label: ['E (6.)', 'A (5.)', 'D (4.)', 'G (3.)'][s] ?? ''
			})
		)
	);

	const regionOptions = REGIONS.map((r, i) => ({
		value: i,
		label: r.minFret === 0 ? 'Nyitott' : `${r.minFret}–${r.maxFret}`
	}));

	const inversionOptions = $derived<{ value: InversionFilter; label: string }[]>([
		{ value: 'all', label: 'Mind' },
		{ value: '0', label: 'Alap' },
		{ value: '1', label: 'Terc' },
		{ value: '2', label: 'Kvint' },
		...(chord.tones.some((t) => t.role === 'seventh')
			? [{ value: '3' as const, label: 'Szeptim' }]
			: [])
	]);

	const labelOptions = [
		{ value: 'name', label: 'Hang' },
		{ value: 'interval', label: 'Intervallum' }
	] as const;

	const legend = [
		{ family: 'root', text: 'Alaphang' },
		{ family: 'third', text: 'Terc' },
		{ family: 'seventh', text: 'Szeptim' },
		{ family: 'other', text: 'Többi akkordhang' },
		{ family: 'out', text: 'Nem része a fogásnak' }
	] as const;
</script>

<svelte:head><title>{chord.symbol} · Akkordok · FretNoesis</title></svelte:head>

<div class="page">
	<Card variant="panel">
		<div class="hero">
			<div>
				<p class="eyebrow">Akkord</p>
				<h1>{chord.symbol}</h1>
				<p class="formula">
					{#each chord.tones as t (t.label)}
						<span class:optional={!t.required} title={t.required ? undefined : 'elhagyható'}>
							{t.label}<small>{t.name}</small>
						</span>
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
			{muted}
			outText="nem része a fogásnak"
			describeAs="chord"
			name="Gitár fogólap, {chord.symbol}{played ? `, fogás: ${played.id}` : ''}"
		/>

		<ul class="legend" aria-label="Jelmagyarázat">
			{#each legend as item (item.family)}
				<li><span class="swatch {item.family}" aria-hidden="true"></span>{item.text}</li>
			{/each}
			<li><span class="mute" aria-hidden="true">×</span>Nem szóló húr</li>
		</ul>

		<div class="filters">
			<div class="control">
				<span aria-hidden="true">Nézet</span>
				<SegmentedControl label="Fogások keresése" options={viewOptions} bind:value={sel.view} />
			</div>
			{#if byString}
				<div class="control">
					<span aria-hidden="true">Basszushúr</span>
					<SegmentedControl label="Basszushúr" options={bassOptions} bind:value={sel.bass} />
				</div>
				<div class="control">
					<span aria-hidden="true">Fogás</span>
					<SegmentedControl label="Fogás típusa" options={modeOptions} bind:value={sel.mode} />
				</div>
				{#if octaveOptions.length}
					<div class="control">
						<span aria-hidden="true">Hol a nyakon</span>
						<SegmentedControl
							label="A fogás helye a nyakon"
							options={octaveOptions}
							bind:value={octaveChoice.value}
						/>
					</div>
				{/if}
			{:else}
				<div class="control">
					<span aria-hidden="true">Régió</span>
					<SegmentedControl
						label="Régió a nyakon"
						options={regionOptions}
						bind:value={sel.region}
					/>
				</div>
			{/if}
			<div class="control">
				<span aria-hidden="true">Fordítás</span>
				<SegmentedControl
					label="Fordítás szerinti szűrés"
					options={inversionOptions}
					bind:value={sel.inversion}
				/>
			</div>
		</div>
	</Card>

	<div class="grid">
		<Card title="Alaphang">
			<KeyWheel bind:value={sel.rootPc} name={nameFor} />
		</Card>

		<Card title="Akkord">
			<div class="chord-controls">
				<Select label="Akkordtípus" groups={QUALITY_GROUPS} bind:value={sel.quality} />
				<div class="field">
					<span class="field-label" id="added-label">Hozzáadott hangok</span>
					{#if close}
						<p class="hint">
							Szűk fogásban csak az alapakkord hangjai szólnak ({chord.tones
								.map((t) => t.label)
								.join('–')}), egy-egy szomszédos húron. A hozzáadott hangokhoz válts teljes
							fordításra.
						</p>
						<button type="button" class="primary" onclick={() => (sel.mode = 'full')}>
							Teljes fordítás
						</button>
					{:else}
						<ToneChips
							label="Hozzáadott hangok"
							{chips}
							bind:value={sel.added}
							order={ADDED_TONES.map((t) => t.id)}
						/>
						<p class="hint">
							A szaggatott keretes hangokkal {byString ? 'ezen a basszushúron' : 'ebben a régióban'} nincs
							lefogható fogás; vidd fölé az egeret, és megmutatja, hol van.
						</p>
					{/if}
				</div>
			</div>
		</Card>
	</div>

	<Card title="Fogások · {byString ? `basszus ${stringText(sel.bass)}on` : rangeText(sel.region)}">
		{#if shown.length}
			<div class="voicing-list">
				<button type="button" class="strum" onclick={strumChosen}>
					<Play size={16} /> Pengetés
				</button>
				<VoicingPicker voicings={listed} {roles} bind:value={voicingChoice.value} />
			</div>
		{:else if all.length}
			<p class="empty">
				{byString ? 'Ezen a húron' : 'Ebben a régióban'} nincs ilyen fordítás. Válaszd a „Mind” szűrőt.
			</p>
		{:else if byString}
			<div class="empty">
				<p>{capitalized(stringText(sel.bass))}ról nincs lefogható {chord.symbol}.</p>
				{#each otherStrings as s (s)}
					<button type="button" class="primary" onclick={() => (sel.bass = s)}>
						Basszus {stringText(s)}on
					</button>
				{:else}
					<p>
						Egyik basszushúron sem fogható le 4 bundos fesztávval: próbálj kevesebb hozzáadott
						hangot.
					</p>
				{/each}
			</div>
		{:else}
			<div class="empty">
				<p>Ebben a régióban nincs lefogható {chord.symbol}.</p>
				{#if elsewhere !== null}
					<button type="button" class="primary" onclick={() => (sel.region = elsewhere ?? 0)}>
						Ugrás ide: {rangeText(elsewhere)}
					</button>
				{:else}
					<p>Sehol nem fogható le 4 bundos fesztávval: próbálj kevesebb hozzáadott hangot.</p>
				{/if}
			</div>
		{/if}
	</Card>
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

	.formula .optional {
		text-decoration: underline dotted;
		text-underline-offset: 3px;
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

	.mute {
		font-weight: 700;
		color: var(--color-text-muted);
	}

	.filters {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3) var(--space-6);
		margin-top: var(--space-5);
		padding-top: var(--space-4);
		border-top: 1px solid var(--color-border);
	}

	.grid {
		display: grid;
		grid-template-columns: minmax(280px, 1fr) minmax(0, 2fr);
		gap: var(--space-4);
	}

	.chord-controls {
		display: grid;
		gap: var(--space-5);
	}

	.field {
		display: grid;
		gap: var(--space-2);
	}

	.field-label {
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.field .primary {
		justify-self: start;
	}

	.hint {
		font-size: 12px;
		color: var(--color-text-muted);
	}

	.voicing-list {
		display: grid;
		gap: var(--space-3);
	}

	.strum {
		justify-self: start;
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: 36px;
		padding: var(--space-1) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		color: var(--color-text);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
		transition: background-color var(--duration);
	}

	.strum:hover {
		background: var(--color-surface-hover);
	}

	.strum:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}

	.empty {
		display: grid;
		gap: var(--space-3);
		justify-items: start;
		color: var(--color-text-secondary);
	}

	.primary {
		min-height: 40px;
		padding: var(--space-2) var(--space-4);
		border: 0;
		border-radius: var(--radius-md);
		background: var(--color-primary);
		color: var(--color-on-primary);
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

	@media (max-width: 900px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
