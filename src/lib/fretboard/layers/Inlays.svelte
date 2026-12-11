<script lang="ts">
	import type { BoardGeometry } from '../geometry';

	let { g }: { g: BoardGeometry } = $props();
</script>

<g class="inlays">
	{#each g.inlays as inlay (inlay.fret)}
		{#each inlay.ys as cy (cy)}
			<circle cx={inlay.x} {cy} r="8" />
		{/each}
	{/each}
</g>

<style>
	circle {
		fill: var(--board-inlay);
	}
</style>
