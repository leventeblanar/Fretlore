<script lang="ts">
	import { tick } from 'svelte';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import Check from '@lucide/svelte/icons/check';
	import X from '@lucide/svelte/icons/x';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { QUALITIES, buildChord } from '#lib/theory/chords.ts';

	import KeyWheel from './KeyWheel.svelte';
	import Select from './Select.svelte';

	let {
		value = $bindable(),
		pc = $bindable(),
		quality = $bindable(''),
		nameFor,
		tree,
		frequent,
		name,
		formula,
		search,
		text,
		rootLabel,
		typeLabel,
		itemLabel,
		filterByChord = false
	}: {
		value: string;
		pc: number;
		quality?: string;
		nameFor: (n: number) => string;
		tree: readonly { id: string; branches: readonly { id: string; items: readonly string[] }[] }[];
		frequent: readonly string[];
		name: (id: string) => string;
		formula: (id: string) => string | undefined;
		search: (query: string, required: number[]) => { id: string }[];
		text: {
			families: Record<string, string>;
			branches: Record<string, string>;
			search: string;
			empty: string;
		};
		rootLabel: string;
		typeLabel: string;
		itemLabel: string;
		filterByChord?: boolean;
	} = $props();
	const uid = $props.id();
	const labels = $derived(t().scales.picker);
	const tonic = $derived(nameFor(pc));

	let root: HTMLDivElement;
	let keys: HTMLDivElement;
	let panel: HTMLDivElement;
	let keyButton: HTMLButtonElement;
	let typeButton: HTMLButtonElement;
	let query = $state('');
	let familyId = $state('');
	let branchId = $state('');
	let level = $state(0);
	let open = $state('');
	const searching = $derived(!!query.trim());
	const required = $derived(quality ? buildChord('C', quality).tones.map((n) => n.pc) : []);
	const matches = $derived(search(query, required));
	const available = $derived(new Set(matches.map((m) => m.id)));
	const quick = $derived(frequent.filter((s) => available.has(s)));
	const chords = $derived([
		{ value: '', label: t().scales.any },
		...QUALITIES.map((q) => ({ value: q.id, label: tonic + q.symbol }))
	]);
	const groups = $derived(
		tree
			.map((g) => {
				const branches = g.branches
					.map((b) => ({ id: b.id, items: b.items.filter((s) => available.has(s)) }))
					.filter((b) => b.items.length);
				return { id: g.id, branches, count: branches.reduce((sum, b) => sum + b.items.length, 0) };
			})
			.filter((g) => g.count)
	);
	const family = $derived(groups.find((g) => g.id === familyId) ?? groups[0]);
	const branch = $derived(family?.branches.find((b) => b.id === branchId) ?? family?.branches[0]);
	const qualityChoice = {
		get value() {
			return quality;
		},
		set value(v: string) {
			quality = v;
			level = 0;
		}
	};
	const keyChoice = {
		get value() {
			return pc;
		},
		set value(v: number) {
			pc = v;
			keys.hidePopover();
			keyButton.focus();
		}
	};

	function place() {
		const box = root.getBoundingClientRect();
		const panelWidth = Math.min(930, innerWidth - 24);
		for (const [el, w] of [
			[panel, panelWidth],
			[keys, 272]
		] as const) {
			el.style.setProperty('--left', Math.max(12, Math.min(box.left, innerWidth - w - 12)) + 'px');
			el.style.setProperty(
				'--top',
				Math.max(12, Math.min(box.bottom + 8, innerHeight - 350)) + 'px'
			);
		}
	}
	function toggle(which: string, event: ToggleEvent) {
		if (event.newState === 'closed') {
			if (open === which) open = '';
			return;
		}
		open = which;
		place();
		if (which === 'key') {
			void tick().then(() =>
				keys.querySelector<HTMLInputElement>('input:checked')?.focus({ preventScroll: true })
			);
			return;
		}
		query = '';
		level = 0;
		const g = tree.find((g) => g.branches.some((b) => b.items.some((s) => s === value)));
		familyId = g?.id ?? '';
		branchId = g?.branches.find((b) => b.items.some((s) => s === value))?.id ?? '';
		void tick().then(() => {
			if (!panel.matches(':popover-open')) return;
			for (const el of panel.querySelectorAll<HTMLElement>('.column [aria-pressed=true]'))
				el.scrollIntoView({ block: 'nearest' });
			if (!matchMedia('(max-width:740px)').matches)
				panel.querySelector('input')?.focus({ preventScroll: true });
			else focusColumn(0);
		});
	}
	function close() {
		panel.hidePopover();
		typeButton.focus({ preventScroll: true });
	}
	function choose(id: string) {
		value = id;
		close();
	}
	function focusColumn(i: number) {
		const list = panel.querySelectorAll<HTMLElement>('.column')[i];
		(
			list?.querySelector<HTMLButtonElement>('[aria-pressed=true]') ?? list?.querySelector('button')
		)?.focus();
	}
	async function go(i: number) {
		level = i;
		await tick();
		focusColumn(i);
	}
	function keyboard(e: KeyboardEvent) {
		if (open !== 'type' || !(e.target instanceof HTMLElement) || !panel.contains(e.target)) return;
		if (e.target instanceof HTMLInputElement) {
			if (e.key === 'Enter' && searching && matches[0]) {
				e.preventDefault();
				choose(matches[0].id);
			}
			if (e.key === 'ArrowDown') {
				e.preventDefault();
				focusColumn(searching ? 0 : level);
			}
			return;
		}
		const list = e.target.closest('.column');
		if (!list) return;
		const items = Array.from(list.querySelectorAll('button'));
		const idx = items.findIndex((b) => b === e.target);
		if (idx < 0) return;
		const column = Array.from(panel.querySelectorAll('.column')).indexOf(list);
		if (e.key === 'ArrowRight' && column < 2 && !searching) items[idx]?.click();
		else if (e.key === 'ArrowLeft' && column > 0) void go(column - 1);
		else if (e.key === 'ArrowDown' || e.key === 'ArrowUp')
			items[(idx + items.length + (e.key === 'ArrowDown' ? 1 : -1)) % items.length]?.focus();
		else return;
		e.preventDefault();
	}
</script>

<svelte:window
	onkeydown={keyboard}
	onresize={() => {
		if (open) place();
	}}
/>
<div class="triggers" bind:this={root}>
	<div class="pair">
		<button
			class="trigger key"
			bind:this={keyButton}
			popovertarget={uid + '-keys'}
			aria-expanded={open === 'key'}
			aria-label={rootLabel + ' · ' + tonic}
		>
			{tonic}<ChevronDown size={16} />
		</button>
		<button
			class="trigger type"
			bind:this={typeButton}
			popovertarget={uid + '-types'}
			aria-expanded={open === 'type'}
			aria-label={typeLabel + ' · ' + name(value)}
		>
			<span>{name(value)}</span><ChevronDown size={17} />
		</button>
	</div>
	{#if quality}<button
			class="chip"
			aria-label={t().scales.clear + ' · ' + tonic + quality}
			onclick={() => (quality = '')}
		>
			{tonic}{QUALITIES.find((q) => q.id === quality)?.symbol}<X size={14} />
		</button>{/if}
</div>

<div
	popover="auto"
	class="keys"
	id={uid + '-keys'}
	bind:this={keys}
	onbeforetoggle={(e) => toggle('key', e)}
>
	<KeyWheel bind:value={keyChoice.value} name={nameFor} />
</div>

{#snippet item(id: string)}
	<button class="item" aria-pressed={id === value} onclick={() => choose(id)}>
		<span>{name(id)}<small>{formula(id)}</small></span>
		{#if value === id}<Check size={17} />{/if}
	</button>
{/snippet}

<div
	popover="auto"
	role="dialog"
	aria-label={typeLabel}
	class="panel"
	id={uid + '-types'}
	bind:this={panel}
	onbeforetoggle={(e) => toggle('type', e)}
>
	<div class="tools" class:simple={!filterByChord}>
		<label>
			{text.search}
			<input
				type="search"
				bind:value={query}
				oninput={() => (level = 0)}
				placeholder={t().scales.placeholder}
			/>
		</label>
		{#if filterByChord}<Select
				label={t().scales.contains}
				groups={[{ label: tonic, options: chords }]}
				bind:value={qualityChoice.value}
			/>{/if}
		<button class="close" aria-label={labels.close} onclick={close}><X size={18} /></button>
	</div>
	{#if !searching && quick.length}
		<div class="quick">
			<span>{labels.quick}</span>
			{#each quick as id (id)}<button aria-pressed={id === value} onclick={() => choose(id)}>
					{name(id)}
				</button>{/each}
		</div>
	{/if}
	{#if searching || quality}
		<div class="summary">
			<span role="status">
				{matches.length ? t().scales.matches + ' · ' + matches.length : text.empty}
			</span>
			<button
				onclick={() => {
					query = '';
					quality = '';
					level = 0;
				}}
			>
				{t().scales.clear}
			</button>
		</div>
	{/if}
	{#if searching}
		<div class="column results active">
			{#each matches as match (match.id)}{@render item(match.id)}{/each}
		</div>
	{:else if family && branch}
		{#if level > 0}
			<button class="back" onclick={() => go(level - 1)}>
				<ChevronLeft size={16} />{labels.back} · {text.families[family.id]}{level === 2
					? ' / ' + text.branches[branch.id]
					: ''}
			</button>
		{/if}
		<div class="columns">
			<section class="column" class:active={level === 0}>
				<h3>{labels.family}</h3>
				{#each groups as g (g.id)}
					<button
						aria-pressed={g === family}
						onclick={() => {
							if (g !== family) branchId = '';
							familyId = g.id;
							void go(1);
						}}
					>
						{text.families[g.id]}<span class="count">{g.count}<ChevronRight size={14} /></span>
					</button>
				{/each}
			</section>
			<section class="column" class:active={level === 1}>
				<h3>{labels.branch}</h3>
				{#each family.branches as b (b.id)}
					<button
						aria-pressed={b === branch}
						onclick={() => {
							branchId = b.id;
							void go(2);
						}}
					>
						{text.branches[b.id]}<span class="count">
							{b.items.length}<ChevronRight size={14} />
						</span>
					</button>
				{/each}
			</section>
			<section class="column" class:active={level === 2}>
				<h3>{itemLabel}</h3>
				{#each branch.items as id (id)}{@render item(id)}{/each}
			</section>
		</div>
	{/if}
</div>

<style>
	.triggers,
	.pair,
	.quick,
	.count,
	button,
	.summary {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}
	.triggers,
	.quick {
		flex-wrap: wrap;
	}
	.pair,
	.triggers {
		min-width: 0;
		max-width: 100%;
	}
	button,
	input {
		color: var(--color-text);
		background: var(--color-header);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		padding: var(--space-2) var(--space-3);
		min-height: 44px;
	}
	button {
		justify-content: space-between;
		text-align: left;
		cursor: pointer;
		font-size: 14px;
	}
	button:hover {
		background: var(--color-surface-hover);
	}
	button :global(svg) {
		flex: none;
	}
	.trigger {
		font-size: 19px;
		font-weight: 650;
		line-height: 1.25;
	}
	.trigger :global(svg),
	.key,
	.count {
		color: var(--color-primary);
	}
	.key {
		flex: none;
	}
	.type {
		min-width: 0;
		max-width: 100%;
		flex: 1 1 auto;
	}
	.type span {
		overflow-wrap: anywhere;
	}
	.chip,
	.quick button,
	.summary button {
		font-size: 13px;
		min-height: 34px;
	}
	button[aria-expanded='true'],
	button[aria-pressed='true'] {
		color: var(--color-primary);
		background: var(--color-primary-soft);
		border-color: var(--color-primary);
	}
	[popover] {
		position: fixed;
		inset: auto;
		top: var(--top, 10vh);
		left: var(--left, 12px);
		margin: 0;
		padding: var(--space-4);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-lg);
		background: var(--color-surface);
		color: var(--color-text);
		box-shadow: var(--shadow-panel);
		max-height: calc(100dvh - var(--top, 10vh) - 12px);
		overflow: auto;
		overscroll-behavior: contain;
	}
	.panel {
		width: min(930px, calc(100vw - 24px));
	}
	.keys {
		width: 272px;
	}
	.tools {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr) auto;
		gap: var(--space-3);
		align-items: end;
	}
	.tools.simple {
		grid-template-columns: minmax(0, 1fr) auto;
	}
	label {
		display: grid;
		gap: var(--space-2);
		font-weight: 500;
		font-size: 13px;
		color: var(--color-text-muted);
	}
	input {
		font: inherit;
		font-size: 15px;
		width: 100%;
		min-width: 0;
	}
	.quick,
	.summary {
		margin-top: var(--space-3);
		font-size: 13px;
		color: var(--color-text-muted);
	}
	.summary {
		justify-content: space-between;
	}
	.columns {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.25fr);
		margin-top: var(--space-3);
		border-top: 1px solid var(--color-border);
	}
	.column {
		max-height: min(380px, 52dvh);
		overflow-y: auto;
		padding: var(--space-1);
		scroll-padding: var(--space-2);
	}
	.column + .column {
		border-left: 1px solid var(--color-border);
	}
	h3 {
		font-size: 11px;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		padding: var(--space-3);
		color: var(--color-text-muted);
	}
	.column button {
		width: 100%;
		background: transparent;
		border-color: transparent;
	}
	.column button:hover {
		background: var(--color-surface-hover);
	}
	.column button[aria-pressed='true'] {
		background: var(--color-primary-soft);
	}
	.count,
	small {
		font-size: 12px;
		color: var(--color-text-muted);
	}
	small {
		display: block;
		font-family: var(--font-mono);
		margin-top: var(--space-1);
	}
	.back {
		display: none;
	}
	@media (max-width: 740px) {
		.panel {
			inset: auto 0 0;
			width: 100%;
			max-height: 92dvh;
			border-radius: var(--radius-lg) var(--radius-lg) 0 0;
			padding-bottom: max(var(--space-4), env(safe-area-inset-bottom));
		}
		.tools {
			grid-template-columns: minmax(0, 1fr) auto;
		}
		.tools :global(.field) {
			grid-row: 2;
			grid-column: 1/-1;
		}
		.columns {
			display: block;
		}
		.column:not(.active) {
			display: none;
		}
		.column + .column {
			border: 0;
		}
		.back {
			display: flex;
			margin-top: var(--space-2);
		}
		.quick {
			flex-wrap: nowrap;
			overflow-x: auto;
			padding: var(--space-1);
		}
		.quick button {
			flex: none;
		}
		input {
			font-size: 16px;
		}
	}
</style>
