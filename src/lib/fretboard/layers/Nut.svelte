<script lang="ts">
	import type { BoardGeometry } from '../geometry';

	let { g }: { g: BoardGeometry } = $props();
</script>

<rect class="nut" x={g.nutX - 9} y={g.board.y} width="9" height={g.board.height} rx="2" />

<style>
	.nut {
		fill: var(--board-nut);
	}
</style>
