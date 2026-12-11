<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { replaceState } from '$app/navigation';
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import {
		DEFAULT_CHORD_SELECTION,
		parseChordSelection,
		rootName,
		serializeChordSelection,
		type ChordSelection,
		type InversionFilter
	} from '#lib/state/chord-selection.ts';
	import { ADDED_TONES, QUALITIES, buildChord, chordOnBoard } from '#lib/theory/chords.ts';
	import type { Position } from '#lib/theory/positions.ts';
	import { STANDARD } from '#lib/theory/tuning.ts';
	import { REGIONS, nearestRegion, voicingTones, voicings } from '#lib/theory/voicings.ts';
	import Card from '#lib/ui/Card.svelte';
	import KeyWheel from '#lib/ui/KeyWheel.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import Select from '#lib/ui/Select.svelte';
	import ToneChips from '#lib/ui/ToneChips.svelte';
	import VoicingPicker from '#lib/ui/VoicingPicker.svelte';

	const FRETS = 24;

	let sel = $state<ChordSelection>({ ...DEFAULT_CHORD_SELECTION, added: [] });

	const root = $derived(rootName(sel.rootPc, sel.quality));
	const chord = $derived(buildChord(root, sel.quality, sel.added));
	const region = $derived(REGIONS[sel.region] ?? REGIONS[0] ?? { minFret: 0, maxFret: 4 });
	const all = $derived(voicings(chord, { tuning: STANDARD, ...region }));
	const shown = $derived(
		sel.inversion === 'all' ? all : all.filter((v) => String(v.inversion) === sel.inversion)
	);
	const chosen = $derived(shown.find((v) => v.id === sel.voicing) ?? shown[0] ?? null);
	const elsewhere = $derived(all.length ? null : nearestRegion(chord, sel.region, STANDARD));

	// What the board shows: the voicing in color, the region's other chord tones grey.
	const active = $derived<Position | null>(
		chosen && {
			id: chosen.id,
			label: chord.symbol,
			minFret: region.minFret,
			maxFret: region.maxFret,
			notes: chosen.frets.flatMap((fret, string) => (fret === null ? [] : [{ string, fret }]))
		}
	);
	const muted = $derived(chosen ? chosen.frets.flatMap((f, s) => (f === null ? [s] : [])) : []);
	const notes = $derived(
		chordOnBoard(chord, STANDARD, FRETS).filter((n) => !(n.fret === 0 && muted.includes(n.string)))
	);

	const roles = (v: (typeof all)[number]) =>
		voicingTones(chord, v, STANDARD).map((t) => t?.role ?? null);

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
		ADDED_TONES.map((t) => {
			if (sel.added.includes(t.id)) return { id: t.id };
			const withIt = buildChord(root, sel.quality, [...sel.added, t.id]);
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
	$effect(() => {
		if (sel.voicing && !shown.some((v) => v.id === sel.voicing)) sel.voicing = '';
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
		if (search === page.url.search) return;
		// Same page, only the query changes; page.url.pathname already includes the base path.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void replaceState(`${page.url.pathname}${search}`, {});
	});

	const voicingChoice = {
		get value() {
			return chosen?.id ?? '';
		},
		set value(id: string) {
			sel.voicing = id;
		}
	};

	const nameFor = (pc: number) => rootName(pc, sel.quality);

	const qualityGroups = [
		{ label: 'Hármashangzatok', ids: ['maj', 'm', 'dim', 'aug', 'sus2', 'sus4'] },
		{ label: 'Négyeshangzatok', ids: ['7', 'maj7', 'm7', 'mMaj7', 'm7b5', 'dim7', '6', 'm6'] }
	].map((g) => ({
		label: g.label,
		options: g.ids.flatMap((id) => {
			const q = QUALITIES.find((x) => x.id === id);
			return q ? [{ value: q.id, label: q.label }] : [];
		})
	}));

	const regionOptions = REGIONS.map((r, i) => ({
		value: i,
		label: r.minFret === 0 ? 'Nyitott' : `${r.minFret}–${r.maxFret}`
	}));

	const inversionOptions = $derived<{ value: InversionFilter; label: string }[]>([
		{ value: 'all', label: 'Mind' },
		{ value: '0', label: 'Alap' },
		{ value: '1', label: '1. ford.' },
		{ value: '2', label: '2. ford.' },
		...(chord.tones.some((t) => t.role === 'seventh')
			? [{ value: '3' as const, label: '3. ford.' }]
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

<svelte:head><title>{chord.symbol} · Akkordok · Fretlore</title></svelte:head>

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
			name="Gitár fogólap, {chord.symbol}{chosen ? `, fogás: ${chosen.id}` : ''}"
		/>

		<ul class="legend" aria-label="Jelmagyarázat">
			{#each legend as item (item.family)}
				<li><span class="swatch {item.family}" aria-hidden="true"></span>{item.text}</li>
			{/each}
			<li><span class="mute" aria-hidden="true">×</span>Nem szóló húr</li>
		</ul>

		<div class="filters">
			<div class="control">
				<span aria-hidden="true">Régió</span>
				<SegmentedControl label="Régió a nyakon" options={regionOptions} bind:value={sel.region} />
			</div>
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
				<Select label="Akkordtípus" groups={qualityGroups} bind:value={sel.quality} />
				<div class="field">
					<span class="field-label" id="added-label">Hozzáadott hangok</span>
					<ToneChips
						label="Hozzáadott hangok"
						{chips}
						bind:value={sel.added}
						order={ADDED_TONES.map((t) => t.id)}
					/>
					<p class="hint">
						A szaggatott keretes hangokkal ebben a régióban nincs lefogható fogás; vidd fölé az
						egeret, és megmutatja, hol van.
					</p>
				</div>
			</div>
		</Card>
	</div>

	<Card title="Fogások · {rangeText(sel.region)}">
		{#if shown.length}
			<VoicingPicker voicings={shown} {roles} bind:value={voicingChoice.value} />
		{:else if all.length}
			<p class="empty">Ebben a régióban nincs ilyen fordítás. Válaszd a „Mind” szűrőt.</p>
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

	.hint {
		font-size: 12px;
		color: var(--color-text-muted);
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
