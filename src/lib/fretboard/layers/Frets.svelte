<script lang="ts">
	import type { BoardGeometry } from '../geometry';

	let { g }: { g: BoardGeometry } = $props();
	const top = $derived(g.board.y + 2);
	const bottom = $derived(g.board.y + g.board.height - 2);
</script>

<g class="frets">
	{#each g.fretX.slice(1) as x, i (i)}
		<line class="wire" x1={x} y1={top} x2={x} y2={bottom} />
		<line class="shine" x1={x - 0.6} y1={top} x2={x - 0.6} y2={bottom} />
	{/each}
</g>

<style>
	.wire {
		stroke: var(--board-fret);
		stroke-width: 3;
	}

	.shine {
		stroke: var(--board-fret-shine);
		stroke-width: 0.8;
		opacity: 0.6;
	}
</style>
