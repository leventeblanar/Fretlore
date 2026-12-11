<script lang="ts">
	import { createGeometry } from './geometry';
	import Wood from './layers/Wood.svelte';
	import Inlays from './layers/Inlays.svelte';
	import Frets from './layers/Frets.svelte';
	import Nut from './layers/Nut.svelte';
	import Strings from './layers/Strings.svelte';
	import FretNumbers from './layers/FretNumbers.svelte';

	interface Props {
		/** 22 or 24 on most guitars. */
		frets?: number;
		/** 0 = real fret spacing, 1 = even. */
		compression?: number;
	}

	let { frets = 24, compression = 0.3 }: Props = $props();

	const g = $derived(createGeometry({ frets, compression }));
</script>

<!-- Scrolls sideways on narrow screens instead of shrinking the board. -->
<div class="scroller">
	<svg
		viewBox="0 0 {g.width} {g.height}"
		role="img"
		aria-label="Gitár fogólap, {g.frets} bund, standard hangolás"
	>
		<Wood {g} />
		<Inlays {g} />
		<Frets {g} />
		<Nut {g} />
		<Strings {g} />
		<FretNumbers {g} />
	</svg>
</div>

<style>
	.scroller {
		overflow-x: auto;
		overscroll-behavior-x: contain;
	}

	svg {
		display: block;
		width: 100%;
		min-width: 980px;
		height: auto;
	}
</style>
