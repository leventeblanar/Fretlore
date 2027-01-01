<script lang="ts">
	import { createGeometry } from './geometry';
	import { t } from '../i18n/locale.svelte.ts';
	import Wood from './layers/Wood.svelte';
	import Inlays from './layers/Inlays.svelte';
	import Frets from './layers/Frets.svelte';
	import Nut from './layers/Nut.svelte';
	import Strings from './layers/Strings.svelte';
	import FretNumbers from './layers/FretNumbers.svelte';
	import Notes from './layers/Notes.svelte';
	import PositionBand from './layers/PositionBand.svelte';
	import Mutes from './layers/Mutes.svelte';
	import RouteMarker from './layers/RouteMarker.svelte';
	import RoutePath from './layers/RoutePath.svelte';
	import type { FretPos } from '../theory/notes.ts';
	import type { Position } from '../theory/positions.ts';
	import type { LabelMode } from './types';
	import type { BoardNote } from '../theory/scales.ts';
	import { STANDARD, type Tuning } from '../theory/tuning.ts';

	interface Props {
		chordPitches?: ReadonlySet<number> | undefined;
		/** 22 or 24 on most guitars. */
		frets?: number;
		/** Sets the string count and the accessible name. Default standard tuning. */
		tuning?: Tuning;
		/** 0 = real fret spacing, 1 = even. */
		compression?: number;
		/** The notes to show, e.g. from scaleOnBoard(). */
		notes?: readonly BoardNote[];
		label?: LabelMode;
		/** Highlighted position: its notes stay in color, the rest turns grey. */
		active?: Position | null;
		/** Frame the frets of `active`; false when its notes are all over the neck. */
		band?: boolean;
		/** Strings marked as not played (×), for chord voicings. */
		muted?: readonly number[];
		/** Read out for notes outside `active` (default: 'outside the position'). */
		outText?: string;
		/** Read out for each note: scale degree, or just the interval for chords. */
		describeAs?: 'scale' | 'chord';
		/** Accessible name of the board. */
		name?: string;
		/** Notes in playing order, joined by a line (arpeggio route). */
		route?: readonly FretPos[];
		/** The note being played now, ringed. */
		step?: FretPos | null;
		/** Makes every note a button. */
		onselect?: ((n: BoardNote) => void) | undefined;
		/** Finger per note ('string-fret' → 0–4), shown when label is 'finger'. */
		fingers?: ReadonlyMap<string, number>;
	}

	let {
		chordPitches,
		frets = 24,
		tuning = STANDARD,
		compression = 0.3,
		notes = [],
		label = 'interval',
		active = null,
		band = true,
		muted = [],
		outText,
		describeAs = 'scale',
		name,
		route = [],
		step = null,
		onselect,
		fingers
	}: Props = $props();

	const inPosition = $derived(
		active ? new Set(active.notes.map((n) => `${n.string}-${n.fret}`)) : null
	);

	let highlight = $state<number | null>(null);
	const onhover = (pc: number | null) => (highlight = pc);

	const g = $derived(createGeometry({ frets, compression, strings: tuning.strings.length }));

	// On narrow screens the board scrolls: bring the active position into view.
	let scroller = $state<HTMLDivElement>();
	$effect(() => {
		if (!scroller || !active || !band || scroller.scrollWidth <= scroller.clientWidth) return;
		const scale = scroller.scrollWidth / g.width;
		const left = active.minFret === 0 ? 0 : (g.fretX[active.minFret - 1] ?? 0);
		const right = g.fretX[active.maxFret] ?? g.width;
		const center = ((left + right) / 2) * scale;
		scroller.scrollTo({ left: center - scroller.clientWidth / 2, behavior: 'smooth' });
	});
</script>

<!-- Scrolls sideways on narrow screens instead of shrinking the board. -->
<div class="scroller" bind:this={scroller}>
	<svg
		viewBox="0 0 {g.width} {g.height}"
		data-fretboard
		data-frets={g.frets}
		data-strings={g.strings.length}
		role="group"
		aria-label={name ?? t().board.describe(g.frets, tuning)}
	>
		<Wood {g} />
		<Inlays {g} />
		<Frets {g} />
		<Nut {g} />
		<PositionBand {g} position={band ? active : null} />
		<Strings {g} />
		<FretNumbers {g} />
		<Mutes {g} strings={muted} />
		<RoutePath {g} {route} />
		<Notes
			{chordPitches}
			{g}
			{notes}
			{label}
			{highlight}
			{inPosition}
			{outText}
			{describeAs}
			{onhover}
			{onselect}
			{fingers}
		/>
		<RouteMarker {g} at={step} />
	</svg>
</div>

<style>
	.scroller {
		overflow-x: auto;
		overscroll-behavior-x: contain;
	}

	svg {
		display: block;
		width: 100%;
		min-width: 980px;
		height: auto;
	}
</style>
