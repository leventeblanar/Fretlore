<script lang="ts">
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import type { BoardGeometry } from '../geometry';
	import type { FretPos } from '../../theory/notes.ts';

	/** The note being played now: a ring that slides from note to note. */
	let { g, at }: { g: BoardGeometry; at: FretPos | null } = $props();

	const options = () => ({ duration: prefersReducedMotion.current ? 0 : 140, easing: cubicOut });
	const x = new Tween(0, options());
	const y = new Tween(0, options());
	// Not reactive: only decides whether the next move animates.
	let shown = false;

	$effect(() => {
		if (!at) {
			shown = false;
			return;
		}
		const opts = shown ? options() : { duration: 0 };
		void x.set(g.noteX(at.fret), opts);
		void y.set(g.stringY(at.string), opts);
		shown = true;
	});
</script>

{#if at}
	<circle class="marker" cx={x.current} cy={y.current} r="24" aria-hidden="true" />
{/if}

<style>
	.marker {
		fill: none;
		stroke: var(--color-focus);
		stroke-width: 4;
		pointer-events: none;
	}
</style>
