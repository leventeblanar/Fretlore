<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import ChevronUp from '@lucide/svelte/icons/chevron-up';
	import CopyCheck from '@lucide/svelte/icons/copy-check';
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import type { StringName } from '#lib/i18n/strings.ts';
	import { MAX_NOTES, type ProgressionItem } from '#lib/state/progression-selection.ts';
	import type { Position } from '#lib/theory/positions.ts';
	import {
		NOTE_TICKS,
		NOTE_VALUES,
		TICKS_PER_BEAT,
		shiftStrings,
		type NoteValue,
		type RunDirection
	} from '#lib/theory/progressions.ts';
	import SegmentedControl from './SegmentedControl.svelte';

	interface Props {
		/** Which chord of the progression: 'Chord 2 · V7 · E7'. */
		title: string;
		item: ProgressionItem;
		/** The positions the chord can be played in, from the nut up. */
		positions: readonly Position[];
		/** The position the chord resolves to now. */
		position: Position | null;
		/** Strings of the current tuning, lowest first. */
		strings: readonly StringName[];
		onchange: (patch: Partial<ProgressionItem>) => void;
		/** Copy length, strings and direction to every chord of the progression. */
		onapplyall: () => void;
	}

	let { title, item, positions, position, strings, onchange, onapplyall }: Props = $props();
	const id = $props.id();

	const m = $derived(t().progressions.run);
	const high = $derived(Math.min(item.strings?.high ?? 1, strings.length));
	const low = $derived(Math.min(item.strings?.low ?? strings.length, strings.length));
	// Highest string first, the way guitarists count them.
	const byNumber = $derived([...strings].reverse());

	const valueOptions = $derived(NOTE_VALUES.map((v) => ({ value: v, label: m.values[v] })));
	const directionOptions = $derived(
		(['updown', 'downup', 'up', 'down'] as const).map((d) => ({ value: d, label: m.directions[d] }))
	);
	const presets = $derived(
		[3, 4]
			.filter((n) => n < strings.length)
			.map((n) => ({ high: 1, low: n, label: m.topStrings(n) }))
	);

	const beats = $derived((item.count * NOTE_TICKS[item.value]) / TICKS_PER_BEAT);

	const setCount = (n: number) => {
		if (Number.isFinite(n)) onchange({ count: Math.min(MAX_NOTES, Math.max(1, Math.round(n))) });
	};

	function setStrings(h: number, l: number) {
		const range = { high: Math.min(h, l), low: Math.max(h, l) };
		onchange({ strings: range.high === 1 && range.low >= strings.length ? null : range });
	}

	// The same number of strings, one string higher or lower, in the same position.
	const range = $derived(item.strings ? { high, low } : null);
	const higher = $derived(shiftStrings(range, strings.length, -1));
	const lower = $derived(shiftStrings(range, strings.length, 1));

	const positionIndex = $derived(positions.findIndex((p) => p.minFret === position?.minFret));
	/** The previous (-1) or next (1) position along the neck, round from the end to the start. */
	function turn(delta: 1 | -1) {
		const n = positions.length;
		if (!n) return;
		const from = positionIndex < 0 ? (delta > 0 ? -1 : 0) : positionIndex;
		const next = positions[(from + delta + n) % n];
		if (next) onchange({ fret: next.minFret });
	}

	const positionLabel = (p: Position) =>
		`${p.name ? t().positions.name(p.name) + ' · ' : ''}${t().common.frets(p.minFret, p.maxFret)}`;
</script>

<section class="editor" aria-labelledby="{id}-title">
	<div class="head">
		<h3 id="{id}-title">{title}</h3>
		<button type="button" class="secondary" onclick={onapplyall} title={m.applyAllHint}>
			<CopyCheck size={16} />
			{m.applyAll}
		</button>
	</div>

	<div class="fields">
		<div class="field">
			<span class="label" id="{id}-length">{m.length}</span>
			<div class="row">
				<div class="stepper" role="group" aria-labelledby="{id}-length">
					<button
						type="button"
						aria-label={m.fewer}
						disabled={item.count <= 1}
						onclick={() => setCount(item.count - 1)}
					>
						<Minus size={16} />
					</button>
					<input
						type="number"
						min="1"
						max={MAX_NOTES}
						aria-label={m.notes}
						value={item.count}
						onchange={(e) => setCount(Number(e.currentTarget.value))}
					/>
					<button
						type="button"
						aria-label={m.more}
						disabled={item.count >= MAX_NOTES}
						onclick={() => setCount(item.count + 1)}
					>
						<Plus size={16} />
					</button>
				</div>
				<span class="times" aria-hidden="true">×</span>
				<SegmentedControl
					label={m.value}
					options={valueOptions}
					bind:value={() => item.value, (value: NoteValue) => onchange({ value })}
				/>
			</div>
			<p class="note">{m.lasts(beats)}</p>
		</div>

		<div class="field">
			<span class="label" id="{id}-strings">{m.strings}</span>
			<div class="row">
				<div class="presets" role="group" aria-labelledby="{id}-strings">
					<button
						type="button"
						class="chip"
						aria-pressed={!item.strings}
						onclick={() => onchange({ strings: null })}
					>
						{m.allStrings}
					</button>
					{#each presets as p (p.low)}
						<button
							type="button"
							class="chip"
							aria-pressed={high === p.high && low === p.low}
							onclick={() => setStrings(p.high, p.low)}
						>
							{p.label}
						</button>
					{/each}
				</div>
				<div class="row nowrap" role="group" aria-label={m.moveStrings}>
					<button
						type="button"
						class="step"
						aria-label={m.higherStrings}
						title={m.higherStrings}
						disabled={!higher}
						onclick={() => higher && onchange({ strings: higher })}
					>
						<ChevronUp size={18} />
					</button>
					<button
						type="button"
						class="step"
						aria-label={m.lowerStrings}
						title={m.lowerStrings}
						disabled={!lower}
						onclick={() => lower && onchange({ strings: lower })}
					>
						<ChevronDown size={18} />
					</button>
				</div>
			</div>
			<div class="row">
				<label class="select">
					<span>{m.highest}</span>
					<span class="control">
						<select value={high} onchange={(e) => setStrings(Number(e.currentTarget.value), low)}>
							{#each byNumber as s (s.number)}
								<option value={s.number}>{t().board.stringShort(s)}</option>
							{/each}
						</select>
						<ChevronDown size={16} aria-hidden="true" />
					</span>
				</label>
				<label class="select">
					<span>{m.lowest}</span>
					<span class="control">
						<select value={low} onchange={(e) => setStrings(high, Number(e.currentTarget.value))}>
							{#each byNumber as s (s.number)}
								<option value={s.number}>{t().board.stringShort(s)}</option>
							{/each}
						</select>
						<ChevronDown size={16} aria-hidden="true" />
					</span>
				</label>
			</div>
		</div>

		<div class="field">
			<span class="label" id="{id}-position">{m.position}</span>
			<div class="row nowrap" role="group" aria-labelledby="{id}-position">
				<button
					type="button"
					class="step"
					aria-label={t().common.previousPosition}
					disabled={positions.length < 2}
					onclick={() => turn(-1)}
				>
					<ChevronLeft size={18} />
				</button>
				<span class="control grow">
					<select
						aria-labelledby="{id}-position"
						value={position?.minFret ?? ''}
						onchange={(e) => onchange({ fret: Number(e.currentTarget.value) })}
					>
						{#each positions as p (p.minFret)}
							<option value={p.minFret}>{positionLabel(p)}</option>
						{/each}
					</select>
					<ChevronDown size={16} aria-hidden="true" />
				</span>
				<button
					type="button"
					class="step"
					aria-label={t().common.nextPosition}
					disabled={positions.length < 2}
					onclick={() => turn(1)}
				>
					<ChevronRight size={18} />
				</button>
			</div>
			{#if positionIndex >= 0}
				<p class="note" aria-live="polite">{positionIndex + 1} / {positions.length}</p>
			{/if}
		</div>

		<div class="field">
			<span class="label" aria-hidden="true">{m.direction}</span>
			<SegmentedControl
				label={m.direction}
				options={directionOptions}
				bind:value={() => item.direction, (direction: RunDirection) => onchange({ direction })}
			/>
		</div>
	</div>
</section>

<style>
	.editor {
		display: grid;
		gap: var(--space-4);
		padding: var(--space-4);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface-raised);
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
	}

	h3 {
		font-size: 15px;
	}

	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
		gap: var(--space-4) var(--space-5);
	}

	.field {
		display: grid;
		align-content: start;
		gap: var(--space-2);
		min-width: 0;
	}

	.label,
	.select > span:first-child {
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
	}

	.nowrap {
		flex-wrap: nowrap;
	}

	.grow {
		flex: 1 1 auto;
		min-width: 0;
	}

	.step {
		display: grid;
		flex: none;
		place-items: center;
		width: 36px;
		height: 36px;
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-header);
		color: var(--color-text);
		cursor: pointer;
	}

	.step:hover:not(:disabled) {
		background: var(--color-surface-hover);
	}

	.note {
		font-size: 12px;
		color: var(--color-text-muted);
	}

	.times {
		color: var(--color-text-muted);
	}

	.stepper {
		display: inline-flex;
		align-items: stretch;
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-header);
		overflow: hidden;
	}

	.stepper button {
		display: grid;
		place-items: center;
		width: 36px;
		border: 0;
		background: transparent;
		color: var(--color-text);
		cursor: pointer;
	}

	.stepper button:hover:not(:disabled) {
		background: var(--color-surface-hover);
	}

	.stepper input {
		width: 48px;
		min-height: 36px;
		border: 0;
		background: transparent;
		color: var(--color-text);
		font: inherit;
		font-family: var(--font-mono);
		font-weight: 600;
		text-align: center;
		appearance: textfield;
	}

	.stepper input::-webkit-inner-spin-button,
	.stepper input::-webkit-outer-spin-button {
		appearance: none;
		margin: 0;
	}

	.presets {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	.chip {
		min-height: 32px;
		padding: var(--space-1) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface);
		color: var(--color-text-secondary);
		font: inherit;
		font-size: 13px;
		font-weight: 500;
		cursor: pointer;
	}

	.chip:hover {
		background: var(--color-surface-hover);
	}

	.chip[aria-pressed='true'] {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
		color: var(--color-primary);
	}

	.select {
		display: grid;
		flex: 1 1 120px;
		gap: var(--space-1);
		min-width: 0;
	}

	.control {
		position: relative;
		display: block;
	}

	select {
		width: 100%;
		min-height: 36px;
		padding: var(--space-1) var(--space-8) var(--space-1) var(--space-3);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-header);
		color: var(--color-text);
		font: inherit;
		font-size: 14px;
		font-weight: 500;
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
		right: var(--space-3);
		transform: translateY(-50%);
		color: var(--color-text-muted);
		pointer-events: none;
	}

	.secondary {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: 32px;
		padding: var(--space-1) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
	}

	.secondary:hover {
		background: var(--color-surface-hover);
	}

	button:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	button:focus-visible,
	select:focus-visible,
	input:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}
</style>
