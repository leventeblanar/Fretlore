<script lang="ts">
	import { intervalFamily, type BoardNote } from '../../theory/scales.ts';
	import type { BoardGeometry } from '../geometry';
	import type { LabelMode } from '../types';
	import { t } from '../../i18n/locale.svelte.ts';

	interface Props {
		chordPitches?: ReadonlySet<number> | undefined;
		g: BoardGeometry;
		notes: readonly BoardNote[];
		label: LabelMode;
		/** Pitch class under the pointer: every note with it lights up. */
		highlight: number | null;
		/** Keys ('string-fret') of the active position; null = no position, all in color. */
		inPosition: ReadonlySet<string> | null;
		outText: string | undefined;
		describeAs: 'scale' | 'chord';
		onhover: (pc: number | null) => void;
		/** When set, every note is a button that calls it. */
		onselect?: ((n: BoardNote) => void) | undefined;
		/** Finger per note ('string-fret' → 0–4) for the 'finger' label. */
		fingers?: ReadonlyMap<string, number> | undefined;
	}

	let {
		chordPitches,
		g,
		notes,
		label,
		highlight,
		inPosition,
		outText,
		describeAs,
		onhover,
		onselect,
		fingers
	}: Props = $props();

	function onkeydown(e: KeyboardEvent, n: BoardNote) {
		if (e.key !== 'Enter' && e.key !== ' ') return;
		e.preventDefault();
		onselect?.(n);
	}

	const isOut = (n: BoardNote) => inPosition !== null && !inPosition.has(`${n.string}-${n.fret}`);

	const stringCount = $derived(g.strings.length);

	function text(n: BoardNote): string {
		if (label === 'name') return n.name;
		if (label === 'interval') return n.interval;
		if (label === 'degree') return String(n.degree);
		if (label === 'finger') {
			const finger = fingers?.get(`${n.string}-${n.fret}`);
			return finger === undefined ? '' : String(finger);
		}
		return '';
	}

	function describe(n: BoardNote): string {
		// Strings are numbered the guitarist's way: 1 = high E, 6 = low E.
		const m = t().board;
		const fret = n.fret === 0 ? m.openString : m.fret(n.fret);
		const where = isOut(n) ? `, ${outText ?? m.outside}` : '';
		const what =
			describeAs === 'chord'
				? `${n.name} (${n.interval})`
				: `${n.name}, ${m.degree(n.degree)} (${n.interval})`;
		return `${what}${chordPitches?.has(n.pc) ? ', ' + t().scales.chordTones : ''}, ${m.string(stringCount - n.string)}, ${fret}${where}`;
	}
</script>

{#snippet dot(n: BoardNote)}
	<circle r="17" />
	{#if chordPitches?.has(n.pc)}<circle class="chord-tone" r="20" />{/if}
	{#if label !== 'none'}
		<text dy="0.5">{text(n)}</text>
	{/if}
{/snippet}

{#if onselect}
	<!-- Editor: every note is a button. -->
	<g class="notes" class:dimmed={highlight !== null} role="group" aria-label={t().board.clickable}>
		{#each notes as n (`${n.string}-${n.fret}`)}
			<g
				class="note selectable {intervalFamily(n.interval)}"
				class:lit={n.pc === highlight}
				class:out={isOut(n)}
				transform="translate({g.noteX(n.fret)} {g.stringY(n.string)})"
				role="button"
				tabindex="0"
				aria-label={describe(n)}
				onclick={() => onselect(n)}
				onkeydown={(e) => onkeydown(e, n)}
				onpointerenter={() => onhover(n.pc)}
				onpointerleave={() => onhover(null)}
			>
				{@render dot(n)}
			</g>
		{/each}
	</g>
{:else}
	<g class="notes" class:dimmed={highlight !== null} role="list" aria-label={t().board.scaleNotes}>
		{#each notes as n (`${n.string}-${n.fret}`)}
			<g
				class="note {intervalFamily(n.interval)}"
				class:lit={n.pc === highlight}
				class:out={isOut(n)}
				transform="translate({g.noteX(n.fret)} {g.stringY(n.string)})"
				role="listitem"
				aria-label={describe(n)}
				onpointerenter={() => onhover(n.pc)}
				onpointerleave={() => onhover(null)}
			>
				{@render dot(n)}
			</g>
		{/each}
	</g>
{/if}

<style>
	.note {
		cursor: default;
		outline: none;
		transition: opacity var(--duration);
	}

	circle {
		fill: var(--note-tone);
		stroke: var(--note-tone-outline);
		stroke-width: 1.5;
		transition:
			stroke var(--duration),
			stroke-width var(--duration);
	}

	text {
		fill: var(--note-tone-label);
		font-family: var(--font-ui);
		font-size: 16px;
		font-weight: 650;
		text-anchor: middle;
		dominant-baseline: middle;
		pointer-events: none;
	}

	.root circle {
		fill: var(--note-root);
		stroke: var(--note-root);
	}

	.third circle {
		fill: var(--iv-teal);
		stroke: var(--iv-teal);
	}

	.seventh circle {
		fill: var(--iv-lavender);
		stroke: var(--iv-lavender);
	}

	.root text,
	.third text,
	.seventh text {
		fill: var(--note-on-color);
	}

	/* Outside the active position: grey and faded, so the position stands out. */
	.note.out {
		opacity: 0.4;
	}

	.note.out circle {
		fill: var(--note-out);
		stroke: var(--note-out-outline);
	}

	.note.out text {
		fill: var(--note-out-label);
	}

	/* Hover: the same note everywhere on the board lights up, the rest steps back. */
	.dimmed .note {
		opacity: 0.35;
	}

	.dimmed .note.lit {
		opacity: 1;
	}

	.lit circle {
		stroke: var(--color-focus);
		stroke-width: 3.5;
	}

	.note.selectable {
		cursor: pointer;
	}

	.note.selectable:hover circle,
	.note.selectable:focus-visible circle {
		stroke: var(--color-focus);
		stroke-width: 3.5;
	}
	.note circle.chord-tone {
		fill: none;
		stroke: var(--color-text);
		stroke-width: 1.5;
		pointer-events: none;
	}
</style>
