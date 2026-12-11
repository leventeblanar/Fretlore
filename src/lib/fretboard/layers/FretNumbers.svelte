<script lang="ts">
	import type { BoardGeometry } from '../geometry';

	let { g }: { g: BoardGeometry } = $props();
	const marked = $derived(new Set(g.inlays.map((i) => i.fret)));
	const numbers = $derived(Array.from({ length: g.frets }, (_, i) => i + 1));
</script>

<g class="numbers" aria-hidden="true">
	{#each numbers as n (n)}
		<text x={g.slotCenterX(n)} y={g.labelY} class:marked={marked.has(n)}>{n}</text>
	{/each}
</g>

<style>
	text {
		fill: var(--board-label);
		font-family: var(--font-mono);
		font-size: 19px;
		text-anchor: middle;
		dominant-baseline: middle;
	}

	.marked {
		fill: var(--color-text);
		font-weight: 600;
	}
</style>
