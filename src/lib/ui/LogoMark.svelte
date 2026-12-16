<script lang="ts">
	/** The FretNoesis mark: "FN" fretted on a short neck (docs/logo-reference.webp). */
	let { height = 22 }: { height?: number } = $props();

	const strings = [0, 1, 2, 3, 4, 5].map((i) => 1 + i * 7.6);
	const frets = [30, 48, 66];
	// F, then N; the N's diagonal is drawn as a short route.
	const dots: [number, number][] = [
		[10, 1],
		[10, 2],
		[10, 3],
		[10, 4],
		[16.5, 1],
		[23, 1],
		[16.5, 3],
		[38, 1],
		[38, 2],
		[38, 3],
		[38, 4],
		[59, 1],
		[59, 2],
		[59, 3],
		[59, 4]
	];
	const diagonal: [[number, number], [number, number]] = [
		[45, 2],
		[52, 3]
	];
	const y = (s: number) => strings[s] ?? 0;
</script>

<svg viewBox="0 0 76 40" {height} aria-hidden="true">
	<path class="board" d="M75 1 H8 A7 7 0 0 0 1 8 V32 A7 7 0 0 0 8 39 H75" />
	{#each strings.slice(1, -1) as sy (sy)}
		<line class="line" x1="1" y1={sy} x2="75" y2={sy} />
	{/each}
	{#each frets as fx (fx)}
		<line class="line" x1={fx} y1="1" x2={fx} y2="39" />
	{/each}
	<line
		class="route"
		x1={diagonal[0][0]}
		y1={y(diagonal[0][1])}
		x2={diagonal[1][0]}
		y2={y(diagonal[1][1])}
	/>
	{#each dots as [dx, s] (`${dx}-${s}`)}
		<circle class="dot" cx={dx} cy={y(s)} r="2.7" />
	{/each}
	{#each diagonal as [dx, s] (`${dx}-${s}`)}
		<circle class="dot deep" cx={dx} cy={y(s)} r="2.7" />
	{/each}
</svg>

<style>
	svg {
		display: block;
		flex-shrink: 0;
		overflow: visible;
	}

	.board {
		fill: none;
		stroke: var(--color-text);
		stroke-width: 1.6;
	}

	.line {
		stroke: var(--color-text-muted);
		stroke-width: 0.6;
	}

	.dot {
		fill: var(--color-primary);
	}

	.deep,
	.route {
		fill: var(--color-primary-active);
		stroke: var(--color-primary-active);
		stroke-width: 1.6;
	}
</style>
