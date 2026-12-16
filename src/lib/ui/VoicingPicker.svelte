<script lang="ts">
	import { t } from '#lib/i18n/locale.svelte.ts';
	import ChordDiagram from './ChordDiagram.svelte';
	import type { ToneRole } from '../theory/chords.ts';
	import type { Voicing } from '../theory/voicings.ts';

	interface Props {
		voicings: readonly Voicing[];
		/** Role of each string's note in a voicing, for the diagram colors. */
		roles: (v: Voicing) => (ToneRole | null)[];
		/** Selected voicing id. */
		value: string;
	}

	let { voicings, roles, value = $bindable() }: Props = $props();
	const id = $props.id();

	function inversionText(v: Voicing): string {
		if (v.inversion === 0) return t().voicings.rootPosition;
		if (v.inversion === null) return t().voicings.bass(v.bass);
		return t().voicings.inversion(v.inversion);
	}
</script>

<fieldset class="voicings">
	<legend class="visually-hidden">{t().voicings.legend}</legend>
	{#each voicings as v (v.id)}
		<label class:selected={v.id === value}>
			<input
				class="visually-hidden"
				type="radio"
				name={id}
				value={v.id}
				checked={v.id === value}
				onchange={() => (value = v.id)}
			/>
			<ChordDiagram frets={v.frets} roles={roles(v)} barre={v.barre} />
			<span class="tab">{v.id}</span>
			<span class="inv">{inversionText(v)}</span>
		</label>
	{/each}
</fieldset>

<style>
	.voicings {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(136px, 1fr));
		gap: var(--space-3);
		margin: 0;
		padding: 0;
		border: 0;
	}

	label {
		display: grid;
		justify-items: center;
		gap: var(--space-1);
		padding: var(--space-3) var(--space-2);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		cursor: pointer;
		transition:
			background-color var(--duration),
			border-color var(--duration);
	}

	label:hover {
		background: var(--color-surface-hover);
	}

	label.selected {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
	}

	label:has(:focus-visible) {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}

	.tab {
		white-space: nowrap;
		font-family: var(--font-mono);
		font-size: 12px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}

	.selected .tab {
		color: var(--color-primary);
	}

	.inv {
		font-size: 12px;
		color: var(--color-text-muted);
	}
</style>
