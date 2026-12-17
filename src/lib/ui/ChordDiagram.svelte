<script lang="ts">
	import type { ToneRole } from '../theory/chords.ts';

	interface Props {
		/** Per string, lowest first; null = muted. */
		frets: readonly (number | null)[];
		/** Role of the note on each string, for its color. */
		roles: readonly (ToneRole | null)[];
		barre?: { fret: number; from: number; to: number } | undefined;
	}

	let { frets, roles, barre }: Props = $props();

	const H = 104;
	const LEFT = 18;
	const TOP = 18;
	const ROWS = 5;
	// 84 units wide for six strings; more strings widen it at the same spacing.
	const gapX = (84 - LEFT - 8) / 5;
	const STRINGS = $derived(frets.length);
	const W = $derived(LEFT + 8 + (STRINGS - 1) * gapX);
	const rowH = (H - TOP - 6) / ROWS;

	const fretted = $derived(frets.filter((f): f is number => f !== null && f > 0));
	const maxFret = $derived(fretted.length ? Math.max(...fretted) : 0);
	// Shapes that fit under the 5th fret are drawn from the nut.
	const start = $derived(maxFret <= ROWS ? 1 : Math.min(...fretted));
	const x = (s: number) => LEFT + s * gapX;
	const y = (f: number) => TOP + (f - start + 0.5) * rowH;
</script>

<svg viewBox="0 0 {W} {H}" width={W} height={H} aria-hidden="true">
	{#if start === 1}
		<rect class="nut" x={LEFT - 1} y={TOP - 3} width={(STRINGS - 1) * gapX + 2} height="3" />
	{:else}
		<text class="start" x={LEFT - 6} y={y(start)}>{start}</text>
	{/if}
	{#each Array.from({ length: ROWS + 1 }, (_, i) => i) as r (r)}
		<line class="fret" x1={LEFT} x2={x(STRINGS - 1)} y1={TOP + r * rowH} y2={TOP + r * rowH} />
	{/each}
	{#each frets as f, s (s)}
		<line class="string" x1={x(s)} x2={x(s)} y1={TOP} y2={TOP + ROWS * rowH} />
		{#if f === null}
			<text class="mark" x={x(s)} y={TOP - 8}>×</text>
		{:else if f === 0}
			<circle class="open {roles[s]}" cx={x(s)} cy={TOP - 9} r="3.5" />
		{/if}
	{/each}
	{#if barre}
		<rect
			class="barre"
			x={x(barre.from) - 5}
			y={y(barre.fret) - 5}
			width={x(barre.to) - x(barre.from) + 10}
			height="10"
			rx="5"
		/>
	{/if}
	{#each frets as f, s (s)}
		{#if f !== null && f > 0}
			<circle class="dot {roles[s]}" cx={x(s)} cy={y(f)} r="5.5" />
		{/if}
	{/each}
</svg>

<style>
	.fret,
	.string {
		stroke: var(--color-border-strong);
		stroke-width: 1;
	}

	.nut {
		fill: var(--board-nut);
	}

	.start {
		fill: var(--color-text-muted);
		font-family: var(--font-mono);
		font-size: 10px;
		text-anchor: end;
		dominant-baseline: middle;
	}

	.mark {
		fill: var(--color-text-muted);
		font-size: 11px;
		text-anchor: middle;
		dominant-baseline: middle;
	}

	.barre {
		fill: var(--note-tone-outline);
		opacity: 0.6;
	}

	.dot,
	.open {
		fill: var(--note-tone-outline);
	}

	.open {
		fill: none;
		stroke: var(--note-tone-outline);
		stroke-width: 1.5;
	}

	.dot.root {
		fill: var(--note-root);
	}

	.dot.third {
		fill: var(--iv-teal);
	}

	.dot.seventh {
		fill: var(--iv-lavender);
	}

	.open.root {
		stroke: var(--note-root);
	}

	.open.third {
		stroke: var(--iv-teal);
	}

	.open.seventh {
		stroke: var(--iv-lavender);
	}
</style>
