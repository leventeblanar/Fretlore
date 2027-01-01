<script lang="ts">
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { foldOctave } from '#lib/theory/intervals.ts';

	export interface KeyMark {
		label: string;
		/** The tonic or starting note: amber. */
		root?: boolean;
		/** The other selected note: ringed. */
		target?: boolean;
	}

	interface Props {
		/** MIDI number of the lowest key; a C. */
		from: number;
		/** Whole octaves; the C above them is shown too. */
		octaves?: number;
		/** Marked keys by MIDI number. */
		marks: ReadonlyMap<number, KeyMark>;
		/** Name read out for each key. */
		name: (midi: number) => string;
		/** The key sounding now. */
		sounding?: number | null;
		onpress: (midi: number) => void;
	}

	let { from, octaves = 2, marks, name, sounding = null, onpress }: Props = $props();

	const BLACK = [1, 3, 6, 8, 10];
	const keys = $derived.by(() => {
		let whites = 0;
		return Array.from({ length: octaves * 12 + 1 }, (_, i) => {
			const black = BLACK.includes(foldOctave(i));
			return { midi: from + i, black, at: black ? whites : whites++ };
		});
	});
	const whiteCount = $derived(octaves * 7 + 1);

	// One tab stop; the arrow keys walk along the keys.
	let chosen = $state<number | null>(null);
	const inRange = (midi: number) => midi >= from && midi <= from + octaves * 12;
	const tabStop = $derived(
		chosen !== null && inRange(chosen)
			? chosen
			: ([...marks].find(([midi, m]) => m.root && inRange(midi))?.[0] ?? from)
	);
	let keyboard = $state<HTMLDivElement>();

	function onkeydown(event: KeyboardEvent) {
		const delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
		if (!delta) return;
		event.preventDefault();
		const next = tabStop + delta;
		if (!inRange(next)) return;
		chosen = next;
		keyboard?.querySelector<HTMLButtonElement>(`[data-midi="${next}"]`)?.focus();
	}
</script>

<div class="scroller">
	<div
		class="keyboard"
		style="--whites: {whiteCount}"
		role="group"
		aria-label={t().theory.piano}
		bind:this={keyboard}
	>
		{#each keys as key (key.midi)}
			{@const mark = marks.get(key.midi)}
			<button
				type="button"
				class:black={key.black}
				class:root={mark?.root}
				class:target={mark?.target}
				class:sounding={sounding === key.midi}
				style="--at: {key.at}"
				data-midi={key.midi}
				tabindex={key.midi === tabStop ? 0 : -1}
				aria-label={name(key.midi)}
				aria-pressed={mark !== undefined}
				onfocus={() => (chosen = key.midi)}
				{onkeydown}
				onclick={() => onpress(key.midi)}
			>
				{#if mark}<span class="mark">{mark.label || '●'}</span>{/if}
			</button>
		{/each}
	</div>
</div>

<style>
	.scroller {
		overflow-x: auto;
		overscroll-behavior-x: contain;
		/* Room for the focus ring. */
		padding: 3px;
	}

	.keyboard {
		position: relative;
		min-width: 620px;
		height: 150px;
	}

	button {
		position: absolute;
		top: 0;
		left: calc(var(--at) * 100% / var(--whites));
		display: grid;
		align-items: end;
		justify-items: center;
		width: calc(100% / var(--whites));
		height: 100%;
		padding: 0 0 var(--space-2);
		border: 1px solid var(--board-edge);
		border-radius: 0 0 var(--radius-sm) var(--radius-sm);
		background: var(--piano-white);
		color: var(--piano-white-label);
		cursor: pointer;
	}

	button:hover {
		filter: brightness(1.1);
	}

	.black {
		z-index: 1;
		left: calc((var(--at) - 0.32) * 100% / var(--whites));
		width: calc(64% / var(--whites));
		height: 60%;
		background: var(--piano-black);
		color: var(--piano-black-label);
	}

	.mark {
		display: grid;
		place-items: center;
		min-width: 26px;
		height: 26px;
		border: 1.5px solid var(--note-tone-outline);
		border-radius: var(--radius-pill);
		background: var(--note-tone);
		color: var(--note-tone-label);
		font-size: 12px;
		font-weight: 650;
	}

	.target .mark {
		box-shadow: 0 0 0 2px var(--color-text);
	}

	.target:not(.black) .mark {
		box-shadow: 0 0 0 2px var(--piano-white-label);
	}

	.root .mark {
		border-color: var(--note-root);
		background: var(--note-root);
		color: var(--note-root-label);
	}

	.sounding {
		filter: brightness(1.15);
	}

	.sounding .mark {
		outline: 3px solid var(--color-focus);
		outline-offset: 1px;
	}

	button:focus-visible {
		z-index: 2;
		outline-offset: 0;
	}
</style>
