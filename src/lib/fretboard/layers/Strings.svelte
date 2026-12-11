<script lang="ts">
	import type { BoardGeometry } from '../geometry';

	let { g }: { g: BoardGeometry } = $props();
	const x1 = 4;
	const x2 = $derived(g.width);
</script>

<g class="strings">
	{#each g.strings as s (s.index)}
		<line class="shadow" {x1} {x2} y1={s.y + 2} y2={s.y + 2} stroke-width={s.gauge * 1.6} />
		<line class:wound={s.wound} {x1} {x2} y1={s.y} y2={s.y} stroke-width={s.gauge * 1.6} />
		{#if s.wound}
			<line class="winding" {x1} {x2} y1={s.y} y2={s.y} stroke-width={s.gauge * 1.6} />
		{/if}
	{/each}
</g>

<style>
	line {
		stroke: var(--board-string);
		stroke-linecap: round;
	}

	.wound {
		stroke: var(--board-string-wound);
	}

	.winding {
		stroke: var(--board-wood-bottom);
		stroke-dasharray: 0.8 1.6;
		opacity: 0.45;
	}

	.shadow {
		stroke: var(--board-string-shadow);
	}
</style>
