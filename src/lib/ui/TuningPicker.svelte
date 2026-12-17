<script lang="ts">
	import { Note } from 'tonal';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Guitar from '@lucide/svelte/icons/guitar';
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { stringNames } from '#lib/i18n/strings.ts';
	import { setTuning, tuning } from '#lib/state/tuning.svelte.ts';
	import {
		MAX_STRINGS,
		MIN_STRINGS,
		STANDARD,
		TUNING_PRESETS,
		addLowString,
		removeLowString,
		retune,
		sameTuning,
		type Tuning
	} from '#lib/theory/tuning.ts';

	let open = $state(false);
	let root: HTMLDivElement;
	const panelId = $props.id();

	const current = $derived(tuning.current);
	const names = $derived(stringNames(current));
	const letter = (s: string) => t().tuning.noteName(Note.pitchClass(s));
	/** 'EADGBE', 'BEADGBE': what guitarists write. */
	const compact = $derived(current.strings.map(letter).join(''));

	const groups = $derived(
		Array.from({ length: MAX_STRINGS - MIN_STRINGS + 1 }, (_, i) => MIN_STRINGS + i).map((n) => ({
			n,
			presets: TUNING_PRESETS.filter((p) => p.strings.length === n)
		}))
	);

	function choose(event: Event & { currentTarget: HTMLSelectElement }) {
		const preset = TUNING_PRESETS.find((p) => p.name === event.currentTarget.value);
		if (preset) setTuning(preset);
	}

	const apply = (next: Tuning | null) => next && setTuning(next);

	// Highest string at the top, as on the fretboard.
	const rows = $derived(
		current.strings
			.map((note, i) => ({
				i,
				note,
				name: names[i],
				up: retune(current, i, 1),
				down: retune(current, i, -1)
			}))
			.reverse()
	);

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') open = false;
	}

	function onpointerdown(event: PointerEvent) {
		if (open && !root.contains(event.target as Node)) open = false;
	}
</script>

<svelte:window {onkeydown} {onpointerdown} />

<div class="tuning" bind:this={root}>
	<button
		class="toggle"
		onclick={() => (open = !open)}
		aria-label="{t().tuning.settings}: {current.name === 'custom'
			? current.strings.join(' ')
			: (t().tuning.names[current.name] ?? current.name)}"
		aria-expanded={open}
		aria-controls={panelId}
		title={t().tuning.label}
	>
		<Guitar size={18} strokeWidth={1.75} aria-hidden="true" />
		<span class="compact">{compact}</span>
	</button>

	<div class="panel" id={panelId} hidden={!open}>
		<div class="field">
			<label for="{panelId}-preset">{t().tuning.preset}</label>
			<div class="select">
				<select id="{panelId}-preset" value={current.name} onchange={choose}>
					{#if current.name === 'custom'}
						<option value="custom" disabled>{t().tuning.names.custom}</option>
					{/if}
					{#each groups as group (group.n)}
						<optgroup label={t().tuning.group(group.n)}>
							{#each group.presets as p (p.name)}
								<option value={p.name}>{t().tuning.names[p.name] ?? p.name}</option>
							{/each}
						</optgroup>
					{/each}
				</select>
				<ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
			</div>
		</div>

		<ul class="strings" aria-label={t().tuning.strings}>
			{#each rows as row (row.i)}
				{#if row.name}
					<li>
						<span class="number" aria-hidden="true">{row.name.number}</span>
						<span class="note">
							{t().tuning.noteName(Note.pitchClass(row.note))}<sub>{Note.octave(row.note)}</sub>
						</span>
						<button
							class="step"
							disabled={!row.down}
							onclick={() => apply(row.down)}
							aria-label={t().tuning.down(row.name)}
						>
							<Minus size={16} strokeWidth={1.75} aria-hidden="true" />
						</button>
						<button
							class="step"
							disabled={!row.up}
							onclick={() => apply(row.up)}
							aria-label={t().tuning.up(row.name)}
						>
							<Plus size={16} strokeWidth={1.75} aria-hidden="true" />
						</button>
					</li>
				{/if}
			{/each}
		</ul>

		<div class="actions">
			<button disabled={!addLowString(current)} onclick={() => apply(addLowString(current))}>
				<Plus size={16} strokeWidth={1.75} aria-hidden="true" />
				{t().tuning.addLow}
			</button>
			<button disabled={!removeLowString(current)} onclick={() => apply(removeLowString(current))}>
				<Minus size={16} strokeWidth={1.75} aria-hidden="true" />
				{t().tuning.removeLow}
			</button>
			<button disabled={sameTuning(current, STANDARD)} onclick={() => setTuning(STANDARD)}>
				<RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
				{t().tuning.reset}
			</button>
		</div>

		<p class="hint">{t().tuning.hint}</p>
	</div>
</div>

<style>
	.tuning {
		position: relative;
	}

	button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-2);
		height: 36px;
		padding: 0 var(--space-3);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
		font-size: 13px;
		cursor: pointer;
		transition:
			background-color var(--duration),
			border-color var(--duration),
			color var(--duration);
	}

	button:hover:not(:disabled) {
		background: var(--color-surface-hover);
	}

	button:disabled {
		color: var(--color-text-muted);
		cursor: default;
		opacity: 0.5;
	}

	button:focus-visible,
	select:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}

	.compact {
		font-family: var(--font-mono);
		font-size: 13px;
		letter-spacing: 0.04em;
	}

	.panel {
		position: absolute;
		top: calc(100% + var(--space-3));
		right: 0;
		z-index: 10;
		display: grid;
		gap: var(--space-4);
		width: 280px;
		padding: var(--space-4);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-lg);
		background: var(--gradient-panel);
		box-shadow: var(--shadow-panel);
	}

	.panel[hidden] {
		display: none;
	}

	.field {
		display: grid;
		gap: var(--space-2);
	}

	label {
		font-size: 12px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.select {
		position: relative;
	}

	select {
		width: 100%;
		height: 36px;
		padding: 0 var(--space-8) 0 var(--space-3);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-header);
		color: var(--color-text);
		font: inherit;
		font-size: 13px;
		appearance: none;
		cursor: pointer;
	}

	select:hover {
		border-color: var(--color-text-muted);
	}

	option,
	optgroup {
		background: var(--color-surface);
		color: var(--color-text);
	}

	.select :global(svg) {
		position: absolute;
		top: 50%;
		right: var(--space-2);
		transform: translateY(-50%);
		color: var(--color-text-muted);
		pointer-events: none;
	}

	.strings {
		display: grid;
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.strings li {
		display: grid;
		grid-template-columns: 20px 1fr auto auto;
		align-items: center;
		gap: var(--space-2);
	}

	.number {
		font-family: var(--font-mono);
		font-size: 12px;
		color: var(--color-text-muted);
		text-align: right;
	}

	.note {
		font-family: var(--font-mono);
		font-size: 15px;
		font-weight: 600;
	}

	.note sub {
		font-size: 11px;
		font-weight: 400;
		color: var(--color-text-muted);
	}

	.step {
		width: 32px;
		height: 32px;
		padding: 0;
	}

	.actions {
		display: grid;
		gap: var(--space-2);
	}

	.actions button {
		justify-content: flex-start;
	}

	.hint {
		font-size: 12px;
		line-height: 1.4;
		color: var(--color-text-muted);
	}

	/* Narrow screens: the panel hangs from the screen's right edge, not the button's. */
	@media (max-width: 767px) {
		.panel {
			position: fixed;
			top: calc(var(--header-height) + var(--space-2));
			right: var(--space-3);
			width: min(280px, calc(100vw - 2 * var(--space-3)));
			max-height: calc(100vh - var(--header-height) - var(--space-4));
			overflow-y: auto;
		}
	}

	/* Narrow headers: the icon alone. */
	@media (max-width: 480px) {
		.compact {
			display: none;
		}
	}
</style>
