<script lang="ts">
	import { t } from '#lib/i18n/locale.svelte.ts';
	interface Props {
		/** Selected tonic as a pitch class (0 = C). */
		value: number;
		/** How to write each key, e.g. tonicName(pc, scale). */
		name: (pc: number) => string;
	}

	let { value = $bindable(), name }: Props = $props();

	const id = $props.id();
	// Circle of fifths, clockwise from the top.
	const FIFTHS = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];
</script>

<fieldset class="wheel">
	<legend class="visually-hidden">{t().common.keyWheel}</legend>
	<div class="ring" aria-hidden="true"></div>
	<p class="center" aria-hidden="true">{name(value)}</p>
	{#each FIFTHS as pc, i (pc)}
		<label class:selected={pc === value} style="--angle: {i * 30}deg">
			<input
				class="visually-hidden"
				type="radio"
				name={id}
				value={pc}
				checked={pc === value}
				onchange={() => (value = pc)}
			/>
			<span>{name(pc)}</span>
		</label>
	{/each}
</fieldset>

<style>
	.wheel {
		--size: 232px;
		--radius: 92px;
		position: relative;
		width: var(--size);
		height: var(--size);
		margin: 0 auto;
		padding: 0;
		border: 0;
	}

	.ring {
		position: absolute;
		inset: calc(var(--size) / 2 - var(--radius));
		border: 1px solid var(--color-border);
		border-radius: 50%;
	}

	.center {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		font-size: 30px;
		font-weight: 700;
		color: var(--color-primary);
	}

	label {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 40px;
		height: 40px;
		margin: -20px 0 0 -20px;
		transform: rotate(var(--angle)) translateY(calc(-1 * var(--radius)))
			rotate(calc(-1 * var(--angle)));
		cursor: pointer;
	}

	span {
		display: grid;
		place-items: center;
		width: 100%;
		height: 100%;
		border: 1px solid var(--color-border-strong);
		border-radius: 50%;
		background: var(--color-surface-raised);
		font-size: 14px;
		font-weight: 600;
		transition:
			background-color var(--duration),
			color var(--duration),
			border-color var(--duration);
	}

	label:hover span {
		background: var(--color-surface-hover);
	}

	label.selected span {
		border-color: var(--color-primary);
		background: var(--color-primary);
		color: var(--color-on-primary);
	}

	label:has(:focus-visible) span {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}
</style>
