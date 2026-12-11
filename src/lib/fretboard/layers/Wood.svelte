<script lang="ts">
	import type { BoardGeometry } from '../geometry';

	let { g }: { g: BoardGeometry } = $props();
	const id = $props.id();
	const { x, y, width, height } = $derived(g.board);
</script>

<g class="wood">
	<defs>
		<linearGradient id="{id}-wood" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" style="stop-color: var(--board-wood-top)" />
			<stop offset="1" style="stop-color: var(--board-wood-bottom)" />
		</linearGradient>
	</defs>
	<rect {x} {y} {width} {height} rx="6" fill="url(#{id}-wood)" />
	<line class="edge" x1={x} y1={y + 1} x2={x + width} y2={y + 1} />
	<line class="edge" x1={x} y1={y + height - 1} x2={x + width} y2={y + height - 1} />
</g>

<style>
	.edge {
		stroke: var(--board-edge);
		stroke-width: 2;
	}
</style>
