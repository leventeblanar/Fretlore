<script lang="ts">
	import type { BoardGeometry } from '../geometry';
	import type { FretPos } from '../../theory/notes.ts';

	/** The order to play the notes in: a line from note to note, under the dots. */
	let { g, route }: { g: BoardGeometry; route: readonly FretPos[] } = $props();

	const points = $derived(route.map((n) => `${g.noteX(n.fret)},${g.stringY(n.string)}`).join(' '));
</script>

{#if route.length > 1}
	<polyline class="route" {points} />
{/if}

<style>
	.route {
		fill: none;
		stroke: var(--color-text);
		stroke-opacity: 0.55;
		stroke-width: 3;
		stroke-linejoin: round;
		stroke-linecap: round;
		stroke-dasharray: 2 8;
	}
</style>
