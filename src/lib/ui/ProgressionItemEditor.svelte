<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import CopyCheck from '@lucide/svelte/icons/copy-check';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import type { StringName } from '#lib/i18n/strings.ts';
	import { MAX_NOTES, type ProgressionItem } from '#lib/state/progression-selection.ts';
	import { NOTE_VALUES, type NoteValue, type RunDirection } from '#lib/theory/progressions.ts';

	interface Props {
		/** Which chord of the progression: 'Chord 2: V7, E7'. */
		title: string;
		item: ProgressionItem;
		/** Strings of the current tuning, lowest first. */
		strings: readonly StringName[];
		onchange: (patch: Partial<ProgressionItem>) => void;
		/** Copy length, strings and direction to every chord of the progression. */
		onapplyall: () => void;
	}

	let { title, item, strings, onchange, onapplyall }: Props = $props();

	const m = $derived(t().progressions.run);
	const high = $derived(Math.min(item.strings?.high ?? 1, strings.length));
	const low = $derived(Math.min(item.strings?.low ?? strings.length, strings.length));

	const countOptions = Array.from({ length: MAX_NOTES }, (_, i) => ({
		value: String(i + 1),
		label: String(i + 1)
	}));
	const valueOptions = $derived(NOTE_VALUES.map((v) => ({ value: v, label: m.values[v] })));
	// Highest string first, the way guitarists count them.
	const stringOptions = $derived(
		[...strings]
			.reverse()
			.map((s) => ({ value: String(s.number), label: t().board.stringShort(s) }))
	);
	const directionOptions = $derived(
		(['updown', 'downup', 'up', 'down'] as const).map((d) => ({ value: d, label: m.directions[d] }))
	);

	function setStrings(h: number, l: number) {
		const range = { high: Math.min(h, l), low: Math.max(h, l) };
		onchange({ strings: range.high === 1 && range.low >= strings.length ? null : range });
	}
</script>

{#snippet dropdown(
	label: string,
	value: string,
	options: readonly { value: string; label: string }[],
	set: (value: string) => void
)}
	<label>
		<span class="label" title={label}>{label}</span>
		<span class="control">
			<select {value} onchange={(e) => set(e.currentTarget.value)}>
				{#each options as option (option.value)}
					<option value={option.value}>{option.label}</option>
				{/each}
			</select>
			<ChevronDown size={14} aria-hidden="true" />
		</span>
	</label>
{/snippet}

<section class="editor" aria-label={title}>
	<div class="fields">
		{@render dropdown(m.notes, String(item.count), countOptions, (v) =>
			onchange({ count: Number(v) })
		)}
		{@render dropdown(m.value, item.value, valueOptions, (v) =>
			onchange({ value: v as NoteValue })
		)}
		{@render dropdown(m.highest, String(high), stringOptions, (v) => setStrings(Number(v), low))}
		{@render dropdown(m.lowest, String(low), stringOptions, (v) => setStrings(high, Number(v)))}
		{@render dropdown(m.direction, item.direction, directionOptions, (v) =>
			onchange({ direction: v as RunDirection })
		)}
		<button type="button" aria-label={m.applyAll} title={m.applyAllHint} onclick={onapplyall}>
			<CopyCheck size={16} />
			<span>{m.applyAll}</span>
		</button>
	</div>
</section>

<style>
	/* Beside the arrows of the pager where it fits, on a row of its own where it does not. */
	.editor {
		flex: 1 1 620px;
		min-width: 0;
		container-type: inline-size;
	}

	.fields {
		display: grid;
		grid-template-columns:
			minmax(0, 0.8fr) minmax(0, 1.1fr) minmax(0, 1fr) minmax(0, 1fr)
			minmax(0, 1.2fr) auto;
		align-items: end;
		gap: var(--space-2);
	}

	label {
		display: grid;
		gap: var(--space-1);
		min-width: 0;
	}

	.label {
		overflow: hidden;
		font-size: 12px;
		font-weight: 500;
		color: var(--color-text-muted);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.control {
		position: relative;
		display: block;
	}

	select {
		width: 100%;
		min-height: 40px;
		padding: var(--space-1) var(--space-6) var(--space-1) var(--space-2);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-header);
		color: var(--color-text);
		font: inherit;
		font-size: 13px;
		font-weight: 500;
		text-overflow: ellipsis;
		appearance: none;
		cursor: pointer;
	}

	select:hover {
		border-color: var(--color-text-muted);
	}

	option {
		background: var(--color-surface);
		color: var(--color-text);
	}

	.control :global(svg) {
		position: absolute;
		top: 50%;
		right: var(--space-2);
		transform: translateY(-50%);
		color: var(--color-text-muted);
		pointer-events: none;
	}

	button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-2);
		min-width: 40px;
		min-height: 40px;
		padding: var(--space-1) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
		color: var(--color-text);
		font: inherit;
		font-size: 13px;
		font-weight: 600;
		white-space: nowrap;
		cursor: pointer;
	}

	button:hover {
		background: var(--color-surface-hover);
	}

	button:focus-visible,
	select:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}

	@container (max-width: 820px) {
		button span {
			display: none;
		}
	}

	/* Phones: five readable dropdowns do not fit side by side. */
	@container (max-width: 480px) {
		.fields {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
</style>
