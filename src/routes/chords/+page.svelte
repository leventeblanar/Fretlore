<script lang="ts">
	import { onMount } from 'svelte';
	import Play from '@lucide/svelte/icons/play';
	import { preload, strum } from '#lib/audio/guitar.ts';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import PositionPager from '#lib/ui/PositionPager.svelte';
	import {
		bassStrings,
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
	import { stringNames } from '#lib/i18n/strings.ts';
	import { restoreTuning, tuning, withTuning } from '#lib/state/tuning.svelte.ts';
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
	import { backing } from '#lib/state/backing.svelte.ts';
	import Card from '#lib/ui/Card.svelte';
	import QualityFinder from '#lib/ui/QualityFinder.svelte';
	import BoardToolbar from '#lib/ui/BoardToolbar.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import ToneStrip from '#lib/ui/ToneStrip.svelte';
	import ToneChips from '#lib/ui/ToneChips.svelte';
	import VoicingPicker from '#lib/ui/VoicingPicker.svelte';

	const stringCount = $derived(tuning.current.strings.length);
	const BASS = $derived(bassStrings(stringCount));
	const names = $derived(stringNames(tuning.current));
	const nameOf = (s: number) => names[s] ?? { note: '', number: 0, lowest: false, highest: false };

	let sel = $state<ChordSelection>({ ...DEFAULT_CHORD_SELECTION, added: [] });

	const root = $derived(rootName(sel.rootPc, sel.quality));
	const byString = $derived(sel.view === 'string');
	// Close shapes (1-3-5, 3-5-1, 5-1-3 on adjacent strings) use the basic chord, without added tones.
	const close = $derived(byString && sel.mode === 'close');
	const chord = $derived(buildChord(root, sel.quality, close ? [] : sel.added));
	// The backing track in the header plays this chord.
	$effect(() => {
		backing.source = { kind: 'chord', root, quality: sel.quality, added: [...sel.added] };
	});
	const region = $derived(REGIONS[sel.region] ?? REGIONS[0] ?? { minFret: 0, maxFret: 4 });
	const all = $derived(
		close
			? closeVoicings(chord, { tuning: tuning.current, string: sel.bass, maxFret: sel.frets })
			: byString
				? voicingsOnString(chord, { tuning: tuning.current, string: sel.bass, maxFret: sel.frets })
				: voicings(chord, { tuning: tuning.current, ...region })
	);
	const shown = $derived(
		sel.inversion === 'all' ? all : all.filter((v) => String(v.inversion) === sel.inversion)
	);
	const chosen = $derived(shown.find((v) => v.id === sel.voicing) ?? shown[0] ?? null);

	// The string view can show a shape an octave up, when it fits on the neck.
	const fitsHigher = (v: Voicing) => voicingRange(v).maxFret + 12 <= sel.frets;
	const lift = (v: Voicing) => (byString && sel.octave && fitsHigher(v) ? shiftVoicing(v, 12) : v);
	const listed = $derived(shown.map(lift));
	const played = $derived(chosen && lift(chosen));
	const elsewhere = $derived(
		all.length || byString ? null : nearestRegion(chord, sel.region, tuning.current)
	);
	const otherStrings = $derived(
		all.length || !byString
			? []
			: BASS.filter(
					(s) =>
						s !== sel.bass &&
						voicingsOnString(chord, {
							tuning: tuning.current,
							string: s,
							maxFret: sel.frets,
							perInversion: 1
						}).length
				)
	);

	// What the board shows: the voicing in color, the other chord tones faded. The band marks
	// the region, or in the string view the voicing itself, so it jumps along with it.
	const active = $derived<Position | null>(
		played && {
			id: played.id,
			...(byString ? voicingRange(played) : region),
			notes: played.frets.flatMap((fret, string) => (fret === null ? [] : [{ string, fret }]))
		}
	);
	const muted = $derived(played ? played.frets.flatMap((f, s) => (f === null ? [s] : [])) : []);
	const notes = $derived(
		chordOnBoard(chord, tuning.current, sel.frets).filter(
			(n) => !(n.fret === 0 && muted.includes(n.string))
		)
	);

	// The chosen voicing's notes, low to high: fetched ahead, strummed on demand.
	const chosenMidis = $derived(
		played
			? played.frets.flatMap((fret, string) =>
					fret === null ? [] : [midiAt(tuning.current, { string, fret })]
				)
			: []
	);
	$effect(() => preload(chosenMidis));
	const strumChosen = () => strum(chosenMidis);

	const roles = (v: (typeof all)[number]) =>
		voicingTones(chord, v, tuning.current).map((tone) => tone?.role ?? null);

	const rangeText = (i: number) => {
		const r = REGIONS[i];
		return r
			? r.minFret === 0
				? t().chords.openPosition
				: t().common.frets(r.minFret, r.maxFret)
			: '';
	};

	// Added-tone chips: faded when the chord with that tone has no voicing in this region.
	const chips = $derived(
		(close ? [] : ADDED_TONES).map((tone) => {
			if (sel.added.includes(tone.id)) return { id: tone.id };
			const withIt = buildChord(root, sel.quality, [...sel.added, tone.id]);
			if (byString) {
				const on = (s: number) =>
					voicingsOnString(withIt, {
						tuning: tuning.current,
						string: s,
						maxFret: sel.frets,
						perInversion: 1
					}).length > 0;
				if (on(sel.bass)) return { id: tone.id };
				const others = BASS.filter((s) => s !== sel.bass && on(s));
				return {
					id: tone.id,
					unavailable: others.length
						? t().chords.notOnString(others.map(nameOf))
						: t().chords.notOnAnyString
				};
			}
			if (voicings(withIt, { tuning: tuning.current, ...region, limit: 1 }).length)
				return { id: tone.id };
			const near = nearestRegion(withIt, sel.region, tuning.current);
			return {
				id: tone.id,
				unavailable: near === null ? t().chords.nowhere : t().chords.notHere(rangeText(near))
			};
		})
	);

	// Keep the selection consistent: drop a voicing id that is no longer in the list.
	// A close shape needs as many strings above the bass as it has notes; the octave only if it fits.
	$effect(() => {
		if (sel.voicing && !shown.some((v) => v.id === sel.voicing)) sel.voicing = '';
		if (!BASS.includes(sel.bass))
			sel.bass = Math.min(DEFAULT_CHORD_SELECTION.bass, BASS.length - 1);
		if (close && sel.bass + chord.tones.length > tuning.current.strings.length) {
			sel.bass = tuning.current.strings.length - chord.tones.length;
		}
		if (sel.octave && !(byString && chosen && fitsHigher(chosen))) sel.octave = false;
	});

	// URL state: read once in the browser (the page is prerendered), then keep the URL in step.
	let ready = false;
	onMount(() => {
		restoreTuning(page.url.searchParams);
		sel = parseChordSelection(page.url.searchParams);
		ready = true;
	});
	$effect(() => {
		const query = withTuning(serializeChordSelection(sel)).toString();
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

	// The pager above the neck: every listed voicing (in the string view also an octave up,
	// where it fits), from the nut up.
	const stops = $derived(
		shown
			.flatMap((v) => [
				{ id: v.id, octave: false, range: voicingRange(v) },
				...(byString && fitsHigher(v)
					? [{ id: v.id, octave: true, range: voicingRange(shiftVoicing(v, 12)) }]
					: [])
			])
			.sort((a, b) => a.range.minFret - b.range.minFret || a.range.maxFret - b.range.maxFret)
	);
	const stopIndex = $derived(
		chosen
			? stops.findIndex(
					(x) => x.id === chosen.id && x.octave === (byString && sel.octave && fitsHigher(chosen))
				)
			: -1
	);
	/** The previous (-1) or next (1) voicing along the neck, round from the end to the start. */
	const turn = (delta: 1 | -1) => {
		const n = stops.length;
		if (!n) return;
		const i = stopIndex < 0 ? (delta > 0 ? 0 : n - 1) : (stopIndex + delta + n) % n;
		const next = stops[i];
		if (!next) return;
		sel.voicing = next.id;
		sel.octave = next.octave;
	};

	const fretText = (v: Voicing) => {
		const { minFret, maxFret } = voicingRange(v);
		return t().common.frets(minFret, maxFret);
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
		{ value: 'close', label: t().chords.close(buildChord(root, sel.quality).tones.length) },
		{ value: 'full', label: t().chords.full }
	]);

	const nameFor = (pc: number) => rootName(pc, sel.quality);

	const viewOptions = $derived<{ value: ChordView; label: string }[]>([
		{ value: 'region', label: t().chords.byRegion },
		{ value: 'string', label: t().chords.byString }
	]);

	const bassOptions = $derived(
		BASS.filter((s) => !close || s + chord.tones.length <= tuning.current.strings.length).map(
			(s) => ({
				value: s,
				label: t().board.stringShort(nameOf(s))
			})
		)
	);

	const regionOptions = $derived(
		REGIONS.map((r, i) => ({
			value: i,
			label: r.minFret === 0 ? t().common.open : `${r.minFret}–${r.maxFret}`
		}))
	);

	const inversionOptions = $derived<{ value: InversionFilter; label: string }[]>([
		{ value: 'all', label: t().chords.inversions.all },
		{ value: '0', label: t().chords.inversions['0'] },
		{ value: '1', label: t().chords.inversions['1'] },
		{ value: '2', label: t().chords.inversions['2'] },
		...(chord.tones.some((tone) => tone.role === 'seventh')
			? [{ value: '3' as const, label: t().chords.inversions['3'] }]
			: [])
	]);

	const labelOptions = $derived([
		{ value: 'name', label: t().common.note },
		{ value: 'interval', label: t().common.interval }
	] as const);

	const legend = $derived([
		{ family: 'root', text: t().common.root },
		{ family: 'third', text: t().common.third },
		{ family: 'seventh', text: t().common.seventh },
		{ family: 'other', text: t().common.otherChordTones },
		{ family: 'out', text: t().chords.notInVoicingLegend }
	]);
</script>

<svelte:head><title>{chord.symbol} · {t().chords.title} · FretNoesis</title></svelte:head>

<div class="page">
	<Card variant="panel">
		<BoardToolbar {labelOptions} bind:label={sel.label} bind:frets={sel.frets}>
			<QualityFinder bind:value={sel.quality} bind:pc={sel.rootPc} {nameFor} />
		</BoardToolbar>
		<h1 class="visually-hidden">{chord.symbol}</h1>
		<div class="formula">
			<ToneStrip
				label={t().common.chordTones}
				tones={chord.tones.map((tone) => ({
					note: tone.name,
					interval: tone.label,
					root: tone.role === 'root',
					hint: tone.required ? undefined : t().chords.optional
				}))}
			/>
		</div>

		<PositionPager count={stops.length} {turn}>
			{#if played}
				<strong>{played.id}</strong>
				<span>
					{fretText(played)}{stopIndex >= 0 ? ` · ${stopIndex + 1} / ${stops.length}` : ''}
				</span>
			{:else}
				<strong>{t().positions.wholeNeck}</strong>
			{/if}
		</PositionPager>

		<Fretboard
			tuning={tuning.current}
			frets={sel.frets}
			{notes}
			label={sel.label}
			{active}
			{muted}
			outText={t().chords.notInVoicing}
			describeAs="chord"
			name={t().chords.boardName(chord.symbol, played?.id ?? null)}
		/>

		<ul class="legend" aria-label={t().common.legend}>
			{#each legend as item (item.family)}
				<li><span class="swatch {item.family}" aria-hidden="true"></span>{item.text}</li>
			{/each}
			<li><span class="mute" aria-hidden="true">×</span>{t().chords.mutedString}</li>
		</ul>

		<div class="filters">
			<div class="control">
				<span aria-hidden="true">{t().chords.view}</span>
				<SegmentedControl label={t().chords.viewName} options={viewOptions} bind:value={sel.view} />
			</div>
			{#if byString}
				<div class="control">
					<span aria-hidden="true">{t().chords.bassString}</span>
					<SegmentedControl
						label={t().chords.bassString}
						options={bassOptions}
						bind:value={sel.bass}
					/>
				</div>
				<div class="control">
					<span aria-hidden="true">{t().chords.voicing}</span>
					<SegmentedControl
						label={t().chords.voicingType}
						options={modeOptions}
						bind:value={sel.mode}
					/>
				</div>
				{#if octaveOptions.length}
					<div class="control">
						<span aria-hidden="true">{t().common.whereOnNeck}</span>
						<SegmentedControl
							label={t().chords.voicingOnNeck}
							options={octaveOptions}
							bind:value={octaveChoice.value}
						/>
					</div>
				{/if}
			{:else}
				<div class="control">
					<span aria-hidden="true">{t().common.region}</span>
					<SegmentedControl
						label={t().common.regionOnNeck}
						options={regionOptions}
						bind:value={sel.region}
					/>
				</div>
			{/if}
			<div class="control">
				<span aria-hidden="true">{t().chords.inversion}</span>
				<SegmentedControl
					label={t().chords.inversionName}
					options={inversionOptions}
					bind:value={sel.inversion}
				/>
			</div>
		</div>
	</Card>

	<Card title={t().chords.addedTones}>
		<div class="field">
			{#if close}
				<p class="hint">
					{t().chords.closeHint(chord.tones.map((tone) => tone.label).join('–'))}
				</p>
				<button type="button" class="primary" onclick={() => (sel.mode = 'full')}>
					{t().chords.full}
				</button>
			{:else}
				<ToneChips
					label={t().chords.addedTones}
					{chips}
					bind:value={sel.added}
					order={ADDED_TONES.map((tone) => tone.id)}
				/>
				<p class="hint">{t().chords.chipsHint(byString)}</p>
			{/if}
		</div>
	</Card>

	<Card
		title={byString
			? t().chords.voicingsOnString(nameOf(sel.bass))
			: t().chords.voicingsIn(rangeText(sel.region))}
	>
		{#if shown.length}
			<div class="voicing-list">
				<button type="button" class="strum" onclick={strumChosen}>
					<Play size={16} />
					{t().chords.strum}
				</button>
				<VoicingPicker voicings={listed} {roles} bind:value={voicingChoice.value} />
			</div>
		{:else if all.length}
			<p class="empty">{t().chords.noSuchInversion(byString)}</p>
		{:else if byString}
			<div class="empty">
				<p>{t().chords.noneFromString(nameOf(sel.bass), chord.symbol)}</p>
				{#each otherStrings as s (s)}
					<button type="button" class="primary" onclick={() => (sel.bass = s)}>
						{t().chords.bassOn(nameOf(s))}
					</button>
				{:else}
					<p>{t().chords.noneOnAnyString}</p>
				{/each}
			</div>
		{:else}
			<div class="empty">
				<p>{t().chords.noneInRegion(chord.symbol)}</p>
				{#if elsewhere !== null}
					<button type="button" class="primary" onclick={() => (sel.region = elsewhere ?? 0)}>
						{t().chords.goTo(rangeText(elsewhere))}
					</button>
				{:else}
					<p>{t().chords.noneAnywhere}</p>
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

	.formula {
		margin-bottom: var(--space-4);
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

	.field {
		display: grid;
		gap: var(--space-2);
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
</style>
