<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import Trash from '@lucide/svelte/icons/trash';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import VolumeX from '@lucide/svelte/icons/volume-x';
	import X from '@lucide/svelte/icons/x';
	import { audioContext } from '#lib/audio/context.ts';
	import { play, prepare, preload, stopAll, strum } from '#lib/audio/guitar.ts';
	import { COMMON_PROGRESSIONS } from '#lib/catalog.ts';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { stringNames } from '#lib/i18n/strings.ts';
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import {
		DEFAULT_PROGRESSION_SELECTION,
		MAX_ITEMS,
		encodeItems,
		PROGRESSION_SCALES,
		insertItem,
		moveItem,
		newItem,
		parseProgressionSelection,
		serializeProgressionSelection,
		type ProgressionItem,
		type ProgressionMode,
		type ProgressionSelection
	} from '#lib/state/progression-selection.ts';
	import { arpeggioPositions } from '#lib/theory/arpeggios.ts';
	import { chordRounds } from '#lib/theory/chord-rounds.ts';
	import {
		chordBeats,
		generateProgression,
		type GenerateRequest
	} from '#lib/theory/progression-generator.ts';
	import { chordOnBoard } from '#lib/theory/chords.ts';
	import { diatonicChords, type DiatonicChord } from '#lib/theory/diatonic.ts';
	import { midiAt, type FretPos } from '#lib/theory/notes.ts';
	import type { Position } from '#lib/theory/positions.ts';
	import {
		NOTE_TICKS,
		TICKS_PER_BEAT,
		eventsBetween,
		nearestPosition,
		positionsOnNeck,
		routeOnStrings,
		runNotes,
		runTimeline,
		type StringRange
	} from '#lib/theory/progressions.ts';
	import { voicingRange, voicingTones, type Voicing } from '#lib/theory/voicings.ts';
	import { scaleDegrees, scaleOnBoard, tonicName } from '#lib/theory/scales.ts';
	import { MAX_BPM, MIN_BPM } from '#lib/state/metronome.ts';
	import { tempo } from '#lib/state/tempo.svelte.ts';
	import { restoreTuning, tuning, withTuning } from '#lib/state/tuning.svelte.ts';
	import BoardToolbar from '#lib/ui/BoardToolbar.svelte';
	import Card from '#lib/ui/Card.svelte';
	import ChordDiagram from '#lib/ui/ChordDiagram.svelte';
	import PositionPager from '#lib/ui/PositionPager.svelte';
	import ProgressionGenerator from '#lib/ui/ProgressionGenerator.svelte';
	import ProgressionItemEditor from '#lib/ui/ProgressionItemEditor.svelte';
	import ScaleFinder from '#lib/ui/ScaleFinder.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import StringMover from '#lib/ui/StringMover.svelte';
	import ToneStrip from '#lib/ui/ToneStrip.svelte';

	const FRETS = 24;
	/** Where the first chord of a progression goes by default: around the 5th fret. */
	const ANCHOR = 5;

	let sel = $state<ProgressionSelection>({ ...DEFAULT_PROGRESSION_SELECTION, items: [] });

	const scaleTitle = $derived(t().scales.names[sel.scale]?.title ?? sel.scale);
	const tonic = $derived(tonicName(sel.tonicPc, sel.scale));
	const degrees = $derived(scaleDegrees(tonic, sel.scale));
	const triads = $derived(diatonicChords(tonic, sel.scale, false));
	const sevenths = $derived(diatonicChords(tonic, sel.scale, true));
	const chordOf = (item: Pick<ProgressionItem, 'degree' | 'seventh'>): DiatonicChord | undefined =>
		(item.seventh ? sevenths : triads)[item.degree - 1];
	const strings = $derived(stringNames(tuning.current));

	// The arpeggio positions of a chord, worked out once per chord and tuning.
	const basePositions = $derived.by(() => {
		const current = tuning.current;
		// A plain cache, rebuilt with the tuning: nothing reads it reactively.
		// eslint-disable-next-line svelte/prefer-svelte-reactivity
		const cache = new Map<string, Position[]>();
		return (c: DiatonicChord): Position[] => {
			let found = cache.get(c.chord.symbol);
			if (!found) {
				found = arpeggioPositions(c.chord, current);
				cache.set(c.chord.symbol, found);
			}
			return found;
		};
	});

	/**
	 * Each chord of the progression as it is played: its position (the one set on it, or the
	 * one nearest the previous chord's, so the hand stays put), the notes of that position on
	 * the chosen strings, and the run through them.
	 */
	const lane = $derived.by(() => {
		let anchor = ANCHOR;
		return sel.items.flatMap((item) => {
			const chord = chordOf(item);
			if (!chord) return [];
			const base = basePositions(chord);
			const position = nearestPosition(base, item.fret ?? anchor, FRETS);
			if (position) anchor = position.minFret;
			const route = routeOnStrings(position?.notes ?? [], strings.length, item.strings);
			return [
				{
					item,
					chord,
					positions: positionsOnNeck(base, FRETS),
					position,
					route,
					run: runNotes(route, item.count, item.direction)
				}
			];
		});
	});
	// Strings set on a guitar with more of them are moved onto this one.
	const chordStrings = $derived.by<StringRange | null>(() => {
		if (!sel.chordStrings) return null;
		const over = Math.max(0, sel.chordStrings.low - strings.length);
		const high = Math.max(1, sel.chordStrings.high - over);
		return { high, low: sel.chordStrings.low - over };
	});
	const current = $derived(lane[sel.step] ?? null);

	// Chords mode: the whole progression held down in one place on the neck, once per round.
	const chordMode = $derived(sel.mode === 'chords');
	const rounds = $derived(
		chordMode
			? chordRounds(
					lane.map((c) => c.chord.chord),
					{ tuning: tuning.current, strings: chordStrings }
				)
			: []
	);
	const roundIndex = $derived(Math.max(0, Math.min(sel.round, rounds.length - 1)));
	const round = $derived(rounds[roundIndex] ?? null);
	const voicing = $derived(round?.voicings[sel.step] ?? null);
	const voicingNotes = (v: Voicing): FretPos[] =>
		v.frets.flatMap((fret, string) => (fret === null ? [] : [{ string, fret }]));
	const voicingMidis = (v: Voicing) => voicingNotes(v).map((n) => midiAt(tuning.current, n));
	const inversionText = (v: Voicing) =>
		v.inversion === 0
			? t().voicings.rootPosition
			: v.inversion === null
				? t().voicings.bass(v.bass)
				: t().voicings.inversion(v.inversion);
	/** Three strings have no room for a whole seventh chord. */
	const tight = $derived(
		chordStrings !== null &&
			lane.some((c) => c.chord.chord.tones.length > chordStrings.low - chordStrings.high + 1)
	);
	const muted = $derived(voicing ? voicing.frets.flatMap((f, s) => (f === null ? [s] : [])) : []);

	const active = $derived.by<Position | null>(() => {
		if (chordMode) {
			return voicing && { id: voicing.id, ...voicingRange(voicing), notes: voicingNotes(voicing) };
		}
		return current?.position ? { ...current.position, notes: current.route } : null;
	});
	// No chord in focus: the whole scale.
	const notes = $derived(
		current
			? chordOnBoard(current.chord.chord, tuning.current, FRETS).filter(
					(n) => !(n.fret === 0 && muted.includes(n.string))
				)
			: scaleOnBoard(tonic, sel.scale, tuning.current, FRETS)
	);

	// Playback: each chord's run in time with the metronome clock, then on to the next chord.
	let playing = $state(false);
	let sound = $state(true);
	let sounding = $state<FretPos | null>(null);
	const timeline = $derived(
		runTimeline(lane.map((c) => ({ notes: c.run, ticks: NOTE_TICKS[c.item.value] })))
	);
	// Chords mode: one strum per chord, each lasting a bar.
	const strums = $derived(
		runTimeline(
			lane.map((_, i) => ({ notes: [i], ticks: chordBeats(tempo.beats) * TICKS_PER_BEAT }))
		)
	);
	const midis = $derived([
		...new Set(
			chordMode
				? rounds.flatMap((r) => r.voicings.flatMap((v) => (v ? voicingMidis(v) : [])))
				: lane.flatMap((c) => c.route.map((n) => midiAt(tuning.current, n)))
		)
	]);

	// Fetch every note of the progression ahead, so playback does not stall at a chord change.
	$effect(() => preload(midis));

	let unsubscribe: (() => void) | undefined;
	// Pending UI updates of the playback, cleared on pause: not state.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const timers = new Set<ReturnType<typeof setTimeout>>();
	let run = 0;
	// The round being booked on the clock, a moment ahead of the one shown.
	let bookedRound = 0;

	/** Run `update` when the audio clock reaches `at`, unless playback has stopped by then. */
	function showAt(at: number, token: number, update: () => void) {
		const id = setTimeout(
			() => {
				timers.delete(id);
				if (token === run) update();
			},
			Math.max(0, (at - audioContext().currentTime) * 1000)
		);
		timers.add(id);
	}

	/** Book the chords that start in [from, to) ticks; each repeat is one round further up. */
	function bookChords(from: number, to: number, time: number, seconds: number, token: number) {
		for (const e of eventsBetween(strums, from, to)) {
			if (e.chord === 0 && from > 0) bookedRound = (bookedRound + 1) % Math.max(1, rounds.length);
			const at = time + ((e.at - from) / TICKS_PER_BEAT) * seconds;
			const length = (e.length / TICKS_PER_BEAT) * seconds;
			const shown = bookedRound;
			const v = rounds[shown]?.voicings[e.chord];
			if (sound && v) strum(voicingMidis(v), { at, length });
			showAt(at, token, () => {
				sel.step = e.chord;
				sel.round = shown;
			});
		}
	}

	function pause() {
		run++;
		playing = false;
		unsubscribe?.();
		unsubscribe = undefined;
		for (const id of timers) clearTimeout(id);
		timers.clear();
		sounding = null;
		stopAll();
	}

	async function start() {
		const clock = tempo.clock;
		if (!clock || !lane.length) return;
		const token = ++run;
		playing = true;
		if (sound) {
			await prepare(midis);
			if (token !== run) return;
		}
		// Start from the beginning of the chord in focus.
		let tick = (chordMode ? strums : timeline).starts[sel.step] ?? 0;
		bookedRound = roundIndex;
		unsubscribe = clock.follow(
			(time, seconds) => {
				const from = tick;
				tick += TICKS_PER_BEAT;
				if (chordMode) {
					bookChords(from, tick, time, seconds, token);
					return;
				}
				for (const e of eventsBetween(timeline, from, tick)) {
					const at = time + ((e.at - from) / TICKS_PER_BEAT) * seconds;
					const length = (e.length / TICKS_PER_BEAT) * seconds;
					if (sound)
						void play(midiAt(tuning.current, e.note), { at, length: Math.max(0.5, length * 2) });
					showAt(at, token, () => {
						sel.step = e.chord;
						sounding = e.note;
					});
				}
			},
			{ onBar: true }
		);
	}

	// Nothing left to play: stop.
	$effect(() => {
		if (!lane.length && playing) pause();
	});

	function toggle() {
		if (playing) pause();
		else void start();
	}

	const strumChord = (i: number) => {
		const c = lane[i];
		const v = round?.voicings[i];
		if (!sound) return;
		if (chordMode) {
			if (v) strum(voicingMidis(v));
		} else if (c) strum(c.route.map((n) => midiAt(tuning.current, n)));
	};

	/** Focus a chord of the progression and strum it. */
	function focus(i: number) {
		if (!lane.length) return;
		pause();
		sel.step = (i + lane.length) % lane.length;
		strumChord(sel.step);
	}

	// Building the progression. A new chord gets the default run, in the position nearest
	// the chord before it (or after it, at the front): from then on that is set on it.
	function add(degree: number, seventh: boolean, at = sel.items.length) {
		if (sel.items.length >= MAX_ITEMS) return;
		const item = newItem(degree, seventh);
		const chord = chordOf(item);
		const anchor = (lane[at - 1] ?? lane[at])?.position?.minFret ?? ANCHOR;
		item.fret = chord
			? (nearestPosition(basePositions(chord), anchor, FRETS)?.minFret ?? null)
			: null;
		sel.items = insertItem(sel.items, item, at);
		focus(at);
	}

	/** Change how the chord in focus is played. */
	function update(patch: Partial<ProgressionItem>) {
		sel.items = sel.items.map((item, k) => (k === sel.step ? { ...item, ...patch } : item));
	}

	const positionIndex = $derived(
		current?.positions.findIndex((p) => p.minFret === current.position?.minFret) ?? -1
	);
	/** The previous (-1) or next (1) position along the neck, round from the end to the start. */
	function turn(delta: 1 | -1) {
		if (chordMode) {
			if (!rounds.length) return;
			sel.round = (roundIndex + delta + rounds.length) % rounds.length;
			bookedRound = sel.round;
			if (!playing) strumChord(sel.step);
			return;
		}
		const positions = current?.positions ?? [];
		const n = positions.length;
		const from = positionIndex < 0 && delta < 0 ? 0 : positionIndex;
		const next = positions[(from + delta + n) % n];
		if (next) update({ fret: next.minFret });
	}

	const modeChoice = {
		get value() {
			return sel.mode;
		},
		set value(mode: ProgressionMode) {
			pause();
			sel.mode = mode;
		}
	};
	const modeOptions = $derived<{ value: ProgressionMode; label: string }[]>([
		{ value: 'arpeggios', label: t().progressions.modes.arpeggios },
		{ value: 'chords', label: t().progressions.modes.chords }
	]);

	/** Chords mode: other strings give other rounds, so start from the nut again. */
	function setChordStrings(range: StringRange | null) {
		pause();
		sel.chordStrings = range;
		sel.round = 0;
		strumChord(sel.step);
	}

	/** Copy the focused chord's length, strings and direction to every chord. */
	function applyToAll() {
		const from = sel.items[sel.step];
		if (!from) return;
		const { count, value, strings, direction } = from;
		sel.items = sel.items.map((item) => ({ ...item, count, value, strings, direction }));
	}

	function remove(i: number) {
		sel.items = sel.items.filter((_, k) => k !== i);
		if (sel.step >= sel.items.length) sel.step = Math.max(0, sel.items.length - 1);
		else if (i < sel.step) sel.step -= 1;
	}

	function move(from: number, to: number) {
		const focused = sel.items[sel.step];
		sel.items = moveItem(sel.items, from, to);
		if (focused) sel.step = sel.items.indexOf(focused);
	}

	// A random or common progression replaces the lane; until the lane changes it can be taken back.
	let undo = $state<{ before: ProgressionItem[]; after: string } | null>(null);
	const canUndo = $derived(undo !== null && encodeItems(sel.items) === undo.after);

	function replaceItems(items: ProgressionItem[]) {
		undo = { before: $state.snapshot(sel.items), after: encodeItems(items) };
		sel.items = items;
		sel.round = 0;
		focus(0);
	}

	const common = $derived(
		COMMON_PROGRESSIONS.map(({ degrees, seventh }) => ({
			items: degrees.map((degree) => newItem(degree, seventh)),
			numerals: degrees.map((degree) => chordOf({ degree, seventh })?.numeral ?? '').join(' – ')
		}))
	);

	function generate({ chords, sevenths, variation }: GenerateRequest) {
		const items: ProgressionItem[] = generateProgression(
			{
				chords,
				beats: tempo.beats,
				sevenths,
				variation,
				stringCount: strings.length,
				maxFret: FRETS,
				anchor: ANCHOR,
				positions: (degree, seventh) => {
					const chord = chordOf({ degree, seventh });
					return chord ? basePositions(chord) : [];
				}
			},
			Math.random
		);
		replaceItems(items);
	}

	function undoGenerate() {
		if (!undo) return;
		sel.items = undo.before;
		undo = null;
		pause();
		sel.step = 0;
	}

	function clear() {
		pause();
		sel.items = [];
		sel.step = 0;
		sel.round = 0;
	}

	// Drag and drop: blocks from the palette are copied into the lane, lane items are moved.
	const DRAG_TYPE = 'application/x-fretnoesis-chord';
	type Dragged =
		{ from: 'palette'; degree: number; seventh: boolean } | { from: 'lane'; index: number };
	let laneEl = $state<HTMLOListElement>();
	let dropAt = $state<number | null>(null);

	function dragStart(e: DragEvent, data: Dragged) {
		if (!e.dataTransfer) return;
		e.dataTransfer.setData(DRAG_TYPE, JSON.stringify(data));
		e.dataTransfer.effectAllowed = data.from === 'palette' ? 'copy' : 'move';
	}

	/** Where a drop at the pointer would land: before the first item after the pointer. */
	function insertionIndex(e: DragEvent): number {
		const items = laneEl ? [...laneEl.querySelectorAll<HTMLElement>('[data-lane-item]')] : [];
		for (const [i, el] of items.entries()) {
			const r = el.getBoundingClientRect();
			if (e.clientY < r.top) return i;
			if (e.clientY <= r.bottom && e.clientX < r.left + r.width / 2) return i;
		}
		return items.length;
	}

	function dragOver(e: DragEvent) {
		if (!e.dataTransfer?.types.includes(DRAG_TYPE)) return;
		e.preventDefault();
		e.dataTransfer.dropEffect = e.dataTransfer.effectAllowed === 'move' ? 'move' : 'copy';
		dropAt = insertionIndex(e);
	}

	function drop(e: DragEvent) {
		const raw = e.dataTransfer?.getData(DRAG_TYPE);
		const at = dropAt ?? sel.items.length;
		dropAt = null;
		if (!raw) return;
		e.preventDefault();
		const data = JSON.parse(raw) as Dragged;
		if (data.from === 'palette') add(data.degree, data.seventh, at);
		else move(data.index, at);
	}

	/** Keyboard on a lane item: Delete removes it, Shift + arrows move it. */
	function laneKey(e: KeyboardEvent, i: number) {
		if (e.key === 'Delete' || e.key === 'Backspace') {
			e.preventDefault();
			remove(i);
		} else if (e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
			e.preventDefault();
			const to = e.key === 'ArrowLeft' ? i - 1 : i + 2;
			if (to < 0 || to > sel.items.length) return;
			move(i, to);
		}
	}

	onDestroy(pause);

	// URL state: read once in the browser (the page is prerendered), then keep the URL in step.
	let ready = false;
	onMount(() => {
		restoreTuning(page.url.searchParams);
		sel = parseProgressionSelection(page.url.searchParams);
		ready = true;
	});
	$effect(() => {
		const query = withTuning(serializeProgressionSelection(sel)).toString();
		if (!ready) return;
		const search = query ? `?${query}` : '';
		if (search === location.search) return;
		// Same page, only the query changes (shallow: no navigation, no load, no scroll);
		// page.url.pathname already includes the base path.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(`${page.url.pathname}${search}`, { shallow: true, replace: true });
	});

	const nameFor = (pc: number) => tonicName(pc, sel.scale);

	const labelOptions = $derived([
		{ value: 'name', label: t().common.note },
		{ value: 'interval', label: t().common.interval }
	] as const);

	const rangeText = (range: StringRange) =>
		t().progressions.stringRange(
			Math.min(range.high, strings.length),
			Math.min(range.low, strings.length)
		);

	const runSummary = (item: ProgressionItem) =>
		t().progressions.summary(
			item.count,
			t().progressions.run.values[item.value],
			item.strings ? rangeText(item.strings) : null
		);

	const legend = $derived([
		{ family: 'root', text: t().common.root },
		{ family: 'third', text: t().common.third },
		{ family: 'seventh', text: t().common.seventh },
		{ family: 'other', text: current ? t().common.otherChordTones : t().common.otherScaleNotes }
	]);

	const palette = $derived([
		{ title: t().qualities.groups.triads, seventh: false, chords: triads },
		{ title: t().qualities.groups.fourNote, seventh: true, chords: sevenths }
	]);
</script>

<svelte:head>
	<title>{tonic} {scaleTitle} · {t().progressions.title} · FretNoesis</title>
</svelte:head>

{#snippet block(c: DiatonicChord)}
	<span class="block-numeral">{c.numeral}</span>
	<span class="block-symbol">{c.chord.symbol}</span>
	<span class="block-notes">{c.chord.tones.map((tone) => tone.name).join(' ')}</span>
{/snippet}

<div class="page">
	<Card variant="panel">
		<BoardToolbar {labelOptions} bind:label={sel.label}>
			<ScaleFinder
				bind:value={sel.scale}
				bind:pc={sel.tonicPc}
				{nameFor}
				only={PROGRESSION_SCALES}
			/>
		</BoardToolbar>
		<div class="strip">
			<ToneStrip
				label={t().common.scaleDegrees}
				tones={degrees.map((d) => ({
					note: d.note,
					interval: d.interval,
					root: d.degree === 1,
					name: t().common.degreeN(d.degree)
				}))}
			/>
		</div>

		<div class="mode">
			<span aria-hidden="true">{t().progressions.mode}</span>
			<SegmentedControl
				label={t().progressions.mode}
				options={modeOptions}
				bind:value={modeChoice.value}
			/>
		</div>

		{#if lane.length}
			<ol
				class="chords"
				aria-label={chordMode ? t().progressions.rounds.chooseChord : t().progressions.chooseChord}
			>
				{#each lane as { chord: c, position }, i (i)}
					<li>
						<button
							type="button"
							class="chord"
							class:held={chordMode}
							aria-current={i === sel.step ? 'step' : undefined}
							onclick={() => focus(i)}
						>
							<strong>{c.numeral}</strong>
							<span>{c.chord.symbol}</span>
							{#if chordMode}
								{@const v = round?.voicings[i]}
								{#if v}
									<ChordDiagram
										frets={v.frets}
										roles={voicingTones(c.chord, v, tuning.current).map((x) => x?.role ?? null)}
										barre={v.barre}
									/>
									<small>{v.id}</small>
								{/if}
							{:else if position}<small>{position.minFret}–{position.maxFret}</small>{/if}
						</button>
					</li>
				{/each}
			</ol>
		{/if}
		{#if current}
			<div class="focused">
				<h1><span class="numeral">{current.chord.numeral}</span> {current.chord.chord.symbol}</h1>
				<ToneStrip
					label={t().common.chordTones}
					tones={current.chord.chord.tones.map((tone) => ({
						note: tone.name,
						interval: tone.label,
						root: tone.role === 'root'
					}))}
				/>
			</div>
		{:else}
			<h1 class="visually-hidden">{tonic} {scaleTitle}</h1>
		{/if}

		<PositionPager count={chordMode ? rounds.length : (current?.positions.length ?? 0)} {turn}>
			{#snippet controls()}
				<StringMover
					range={chordMode ? chordStrings : (current?.item.strings ?? null)}
					stringCount={strings.length}
					disabled={!current}
					onchange={(range: StringRange | null) =>
						chordMode ? setChordStrings(range) : update({ strings: range })}
				/>
				{#if current && !chordMode}
					<ProgressionItemEditor
						title={t().progressions.run.title(
							sel.step + 1,
							current.chord.numeral,
							current.chord.chord.symbol
						)}
						item={current.item}
						{strings}
						onchange={update}
						onapplyall={applyToAll}
					/>
				{/if}
			{/snippet}
			{#if chordMode && round}
				<strong>{t().progressions.rounds.position(roundIndex + 1, rounds.length)}</strong>
				<span>
					{t().common.frets(round.minFret, round.maxFret)}{voicing
						? ` · ${current?.chord.chord.symbol}: ${inversionText(voicing)}`
						: ''}
				</span>
			{:else if !chordMode && current?.position}
				{@const { name, minFret, maxFret } = current.position}
				<strong>{name ? t().positions.name(name) : t().common.frets(minFret, maxFret)}</strong>
				<span>
					{name ? `${t().common.frets(minFret, maxFret)} · ` : ''}{positionIndex + 1} / {current
						.positions.length} · {current.item.strings
						? rangeText(current.item.strings)
						: t().progressions.run.allStrings} · {t().progressions.run.lasts(
						(current.item.count * NOTE_TICKS[current.item.value]) / TICKS_PER_BEAT
					)}
				</span>
			{:else}
				<strong>{t().positions.wholeNeck}</strong>
			{/if}
		</PositionPager>

		<Fretboard
			tuning={tuning.current}
			frets={FRETS}
			{notes}
			label={sel.label}
			{active}
			{muted}
			outText={chordMode ? t().chords.notInVoicing : undefined}
			route={chordMode ? [] : (current?.route ?? [])}
			step={current && !chordMode ? sounding : null}
			describeAs={current ? 'chord' : 'scale'}
			name={current
				? t().arpeggios.boardName(current.chord.chord.symbol, null)
				: `${t().board.name}, ${tonic} ${scaleTitle}`}
		/>

		<ul class="legend" aria-label={t().common.legend}>
			{#each legend as item (item.family)}
				<li><span class="swatch {item.family}" aria-hidden="true"></span>{item.text}</li>
			{/each}
			{#if current && chordMode}
				<li>
					<span class="swatch out" aria-hidden="true"></span>{t().chords.notInVoicingLegend}
				</li>
				<li><span aria-hidden="true">×</span>{t().chords.mutedString}</li>
			{:else if current}
				<li><span class="swatch out" aria-hidden="true"></span>{t().common.outside}</li>
				<li><span class="line" aria-hidden="true"></span>{t().common.route}</li>
				<li><span class="ring" aria-hidden="true"></span>{t().common.sounding}</li>
			{/if}
		</ul>

		<div class="transport">
			<button
				type="button"
				class="icon"
				aria-label={t().progressions.previousChord}
				disabled={!lane.length}
				onclick={() => focus(sel.step - 1)}
			>
				<ChevronLeft size={20} />
			</button>
			<button
				type="button"
				class="primary"
				aria-pressed={playing}
				disabled={!lane.length}
				onclick={toggle}
			>
				{#if playing}<Pause size={18} /> {t().common.pause}{:else}<Play size={18} />
					{t().common.play}{/if}
			</button>
			<button
				type="button"
				class="icon"
				aria-label={t().progressions.nextChord}
				disabled={!lane.length}
				onclick={() => focus(sel.step + 1)}
			>
				<ChevronRight size={20} />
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
			<label class="control">
				<span>{tempo.bpm} BPM</span>
				<input
					type="range"
					aria-label={t().common.tempo}
					min={MIN_BPM}
					max={MAX_BPM}
					bind:value={tempo.bpm}
				/>
			</label>
			<p class="hint transport-hint">{t().progressions.tempoHint}</p>
			{#if chordMode}
				<p class="hint transport-hint">
					{t().progressions.rounds.hint}
					{#if tight}{t().progressions.rounds.tight}{/if}
				</p>
			{/if}
		</div>
		<section class="lane-section" aria-labelledby="lane-title">
			<div class="lane-head">
				<h2 id="lane-title">{t().progressions.lane}</h2>
				{#if lane.length}
					<button type="button" class="secondary" onclick={clear}>
						<Trash size={16} />
						{t().progressions.clear}
					</button>
				{/if}
			</div>
			<div class="common" role="group" aria-label={t().progressions.common}>
				<span aria-hidden="true">{t().progressions.common}</span>
				{#each common as { items, numerals } (numerals)}
					<button
						type="button"
						class="secondary"
						aria-label={t().progressions.useCommon(numerals)}
						onclick={() => replaceItems(items)}
					>
						{numerals}
					</button>
				{/each}
			</div>
			<ProgressionGenerator
				arpeggios={!chordMode}
				beats={tempo.beats}
				{canUndo}
				ongenerate={generate}
				onundo={undoGenerate}
			/>
			<ol
				class="lane"
				class:drop-end={dropAt !== null && dropAt >= lane.length}
				class:empty={!lane.length}
				bind:this={laneEl}
				aria-label={t().progressions.laneName}
				ondragover={dragOver}
				ondragleave={(e) => {
					if (!laneEl?.contains(e.relatedTarget as Node | null)) dropAt = null;
				}}
				ondrop={drop}
			>
				{#each lane as { chord: c, item, position }, i (i)}
					<li
						class="lane-item"
						class:drop-before={dropAt === i}
						data-lane-item
						draggable="true"
						ondragstart={(e) => dragStart(e, { from: 'lane', index: i })}
						ondragend={() => (dropAt = null)}
					>
						<button
							type="button"
							class="block"
							class:current={i === sel.step}
							aria-current={i === sel.step ? 'step' : undefined}
							aria-label={t().progressions.item(i + 1, c.numeral, c.chord.symbol)}
							aria-keyshortcuts="Delete Shift+ArrowLeft Shift+ArrowRight"
							onclick={() => focus(i)}
							onkeydown={(e) => laneKey(e, i)}
						>
							{@render block(c)}
							<span class="block-run">
								{#if chordMode}
									{round?.voicings[i]?.id ?? ''}
								{:else}
									{runSummary(item)}{position ? ` · ${position.minFret}–${position.maxFret}` : ''}
								{/if}
							</span>
						</button>
						<button
							type="button"
							class="remove"
							aria-label={t().progressions.removeItem(i + 1, c.chord.symbol)}
							onclick={() => remove(i)}
						>
							<X size={14} />
						</button>
					</li>
				{:else}
					<li class="placeholder">
						{t().progressions.placeholder}
					</li>
				{/each}
			</ol>
		</section>

		<section class="palette-section" aria-labelledby="palette-title">
			<h2 id="palette-title">{t().progressions.palette}</h2>
			<div class="palette">
				{#each palette as row (row.title)}
					<div class="palette-row">
						<h3>{row.title}</h3>
						<ul class="blocks" aria-label={row.title}>
							{#each row.chords as c (c.degree)}
								<li
									draggable="true"
									ondragstart={(e) =>
										dragStart(e, { from: 'palette', degree: c.degree, seventh: row.seventh })}
								>
									<button
										type="button"
										class="block"
										aria-label={t().progressions.add(c.numeral, c.chord.symbol)}
										onclick={() => add(c.degree, row.seventh)}
									>
										<span class="degree">{t().common.degreeN(c.degree)}</span>
										{@render block(c)}
									</button>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
				<p class="hint">{t().progressions.paletteHint}</p>
			</div>
		</section>
	</Card>
</div>

<style>
	.page {
		display: grid;
		gap: var(--space-4);
		max-width: 1600px;
	}

	.strip {
		margin-bottom: var(--space-4);
	}

	.mode,
	.common {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-3);
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.mode {
		margin-bottom: var(--space-4);
	}

	/* The chords of the progression above the neck: pick one, then move it with the pager. */
	.chords {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin: 0 0 var(--space-3);
		padding: 0;
		list-style: none;
	}

	.chord {
		display: inline-flex;
		align-items: baseline;
		gap: var(--space-2);
		min-height: 40px;
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		color: var(--color-text);
		font: inherit;
		font-size: 14px;
		cursor: pointer;
		transition: background-color var(--duration);
	}

	/* Chords mode: the chord diagram under the name. */
	.chord.held {
		display: grid;
		justify-items: center;
		gap: var(--space-1);
	}

	.chord:hover {
		background: var(--color-surface-hover);
	}

	.chord[aria-current] {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
	}

	.chord[aria-current] strong,
	h1 .numeral {
		color: var(--color-primary);
	}

	.chord span,
	.chord small {
		font-family: var(--font-mono);
		color: var(--color-text-secondary);
	}

	.chord small {
		font-size: 12px;
	}

	.focused {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-4);
		margin-bottom: var(--space-3);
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

	/* The progression lane */
	.lane-section {
		display: grid;
		gap: var(--space-3);
		margin-top: var(--space-5);
	}

	.lane-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		min-height: 32px;
	}

	.lane-head h2 {
		font-size: 15px;
	}

	.lane {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		min-height: 104px;
		margin: 0;
		padding: var(--space-3);
		border: 1px dashed var(--color-border);
		border-radius: var(--radius-md);
		list-style: none;
		transition: border-color var(--duration);
	}

	.lane.empty {
		align-items: center;
		justify-content: center;
	}

	.lane:has(.drop-before),
	.lane.drop-end {
		border-color: var(--color-focus);
	}

	.placeholder {
		font-size: 13px;
		color: var(--color-text-muted);
		text-align: center;
	}

	.lane-item {
		position: relative;
		width: 148px;
		cursor: grab;
	}

	/* Where a dragged block would land: a bar before the item, or after the last one. */
	.lane-item.drop-before::before,
	.lane.drop-end .lane-item:last-child::after {
		content: '';
		position: absolute;
		top: 0;
		bottom: 0;
		width: 3px;
		border-radius: 2px;
		background: var(--color-focus);
	}

	.lane-item.drop-before::before {
		left: calc(-1 * var(--space-2) / 2 - 1.5px);
	}

	.lane.drop-end .lane-item:last-child::after {
		right: calc(-1 * var(--space-2) / 2 - 1.5px);
	}

	.remove {
		position: absolute;
		top: 4px;
		right: 4px;
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		padding: 0;
		border: 0;
		border-radius: var(--radius-sm);
		background: transparent;
		color: var(--color-text-muted);
		cursor: pointer;
	}

	.remove:hover {
		background: var(--color-surface-hover);
		color: var(--color-text);
	}

	/* Chord blocks: in the palette and in the lane */
	.block {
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
		cursor: grab;
		transition:
			background-color var(--duration),
			border-color var(--duration);
	}

	.block:hover {
		background: var(--color-surface-hover);
	}

	.block.current {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
	}

	.block-numeral {
		font-size: 20px;
		font-weight: 700;
	}

	.block.current .block-numeral {
		color: var(--color-primary);
	}

	.block-symbol {
		font-family: var(--font-mono);
		font-size: 14px;
		font-weight: 600;
		color: var(--color-text-secondary);
	}

	.block-notes {
		font-size: 12px;
		color: var(--color-text-muted);
	}

	.block-run {
		margin-top: var(--space-1);
		font-family: var(--font-mono);
		font-size: 11px;
		color: var(--color-text-secondary);
	}

	.transport-hint {
		flex-basis: 100%;
	}

	.palette-section {
		display: grid;
		gap: var(--space-3);
		margin-top: var(--space-5);
	}

	.palette-section h2 {
		font-size: 15px;
	}

	.palette {
		display: grid;
		gap: var(--space-4);
	}

	.palette-row {
		display: grid;
		gap: var(--space-2);
	}

	.palette-row h3 {
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.blocks {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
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

	.icon:hover:not(:disabled) {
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

	.primary:hover:not(:disabled) {
		background: var(--color-primary-hover);
	}

	.primary:active:not(:disabled) {
		background: var(--color-primary-active);
	}

	.secondary {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: 32px;
		padding: var(--space-1) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		color: var(--color-text);
		font: inherit;
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
	}

	.secondary:hover {
		background: var(--color-surface-hover);
	}

	button:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	button:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}

	.hint {
		font-size: 13px;
		color: var(--color-text-muted);
	}

	.degree {
		font-size: 12px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	@media (max-width: 480px) {
		.lane-item {
			width: calc(50% - var(--space-2) / 2);
		}
	}
</style>
