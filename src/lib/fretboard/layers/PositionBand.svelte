<script lang="ts">
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import type { BoardGeometry } from '../geometry';
	import type { Position } from '../../theory/positions.ts';

	let { g, position }: { g: BoardGeometry; position: Position | null } = $props();

	const PAD = 5;

	function edges(p: Position): [number, number] {
		// Fret 0 means open strings: start the band left of the nut.
		const left = p.minFret === 0 ? 6 : (g.fretX[p.minFret - 1] ?? g.nutX) + PAD;
		const right = (g.fretX[p.maxFret] ?? g.width) - PAD;
		return [left, right];
	}

	const options = () => ({ duration: prefersReducedMotion.current ? 0 : 180, easing: cubicOut });
	const left = new Tween(0, options());
	const right = new Tween(0, options());
	// Not reactive: only decides whether the next move animates.
	let shown = false;

	$effect(() => {
		if (!position) {
			shown = false;
			return;
		}
		const [l, r] = edges(position);
		const opts = shown ? options() : { duration: 0 };
		void left.set(l, opts);
		void right.set(r, opts);
		shown = true;
	});
</script>

{#if position}
	<rect
		class="band"
		x={left.current}
		y={g.board.y - 6}
		width={Math.max(0, right.current - left.current)}
		height={g.board.height + 12}
		rx="10"
	/>
{/if}

<style>
	.band {
		fill: var(--color-primary);
		fill-opacity: 0.12;
		stroke: var(--color-primary);
		stroke-width: 2;
	}
</style>
