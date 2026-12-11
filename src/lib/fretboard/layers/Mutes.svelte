<script lang="ts">
	import type { BoardGeometry } from '../geometry';

	/** Strings that are not played, shown with an × left of the nut. */
	let { g, strings }: { g: BoardGeometry; strings: readonly number[] } = $props();
	const R = 8;
</script>

<g class="mutes" aria-hidden="true">
	{#each strings as s (s)}
		{@const x = g.noteX(0)}
		{@const y = g.stringY(s)}
		<line x1={x - R} y1={y - R} x2={x + R} y2={y + R} />
		<line x1={x - R} y1={y + R} x2={x + R} y2={y - R} />
	{/each}
</g>

<style>
	line {
		stroke: var(--color-text-muted);
		stroke-width: 3;
		stroke-linecap: round;
	}
</style>
