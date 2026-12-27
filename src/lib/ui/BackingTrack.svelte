<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Drum from '@lucide/svelte/icons/drum';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import X from '@lucide/svelte/icons/x';
	import { preparePlan, startBacking, type Backing } from '#lib/audio/backing.ts';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { backing } from '#lib/state/backing.svelte.ts';
	import {
		BACKING_STORAGE_KEY,
		defaultBackingSettings,
		parseBackingSettings
	} from '#lib/state/backing.ts';
	import {
		PROGRESSION_SCALES,
		newItem,
		serializeProgressionSelection
	} from '#lib/state/progression-selection.ts';
	import { tempo } from '#lib/state/tempo.svelte.ts';
	import { backingPlans, planChords, type BackingPlan, type PlanId } from '#lib/theory/backing.ts';
	import { BACKING_PARTS, STYLES, STYLE_TEMPO, type Style } from '#lib/theory/grooves.ts';
	import { pitchClass } from '#lib/theory/notes.ts';

	let settings = $state(defaultBackingSettings());
	let open = $state(false);
	let unavailable = $state(false);
	/** The bar that is sounding, -1 when stopped or counting in. */
	let bar = $state(-1);
	let root = $state<HTMLDivElement>();
	const id = $props.id();

	const plans = $derived(backing.source ? backingPlans(backing.source) : []);
	// The user's choice comes back when the scale or chord offers it again.
	const plan = $derived(plans.find((p) => p.id === settings.plan) ?? plans[0] ?? null);
	const mix = $derived({ volume: settings.volume, parts: { ...settings.parts } });

	const names = (p: BackingPlan) =>
		p.id === 'blues'
			? p.bars[0]!.symbol
			: planChords(p)
					.map((c) => c.symbol)
					.join(' – ');
	const optionText = (p: BackingPlan) => {
		const numerals = planChords(p).map((c) => c.numeral);
		const how = p.id === 'blues' || !numerals.every(Boolean) ? '' : ` ${numerals.join(' – ')}`;
		return `${t().backing.plans[p.id]}${how}: ${names(p)}`;
	};

	/** The same chords on the Progressions page, when they are degrees of a key it knows. */
	const progression = $derived.by(() => {
		const source = backing.source;
		if (source?.kind !== 'scale' || !plan || !PROGRESSION_SCALES.includes(source.scale)) return '';
		if (page.url.pathname === resolve('/progressions')) return '';
		const items = plan.bars.flatMap((c) =>
			c.degree ? [newItem(c.degree.degree, c.degree.seventh)] : []
		);
		if (!items.length) return '';
		return serializeProgressionSelection({
			tonicPc: pitchClass(source.tonic),
			scale: source.scale,
			items,
			step: 0,
			label: 'interval'
		}).toString();
	});

	let loaded = $state(false);
	onMount(() => {
		try {
			settings = parseBackingSettings(localStorage.getItem(BACKING_STORAGE_KEY));
		} catch {
			// Storage blocked: keep the defaults.
		}
		loaded = true;
	});
	$effect(() => {
		const text = JSON.stringify(settings);
		if (!loaded) return;
		try {
			localStorage.setItem(BACKING_STORAGE_KEY, text);
		} catch {
			// Storage full or blocked: the settings just are not remembered.
		}
	});

	let band: Backing | null = null;
	let run = 0;

	function stop() {
		run++;
		band?.stop();
		band = null;
		backing.playing = false;
		bar = -1;
	}

	async function start() {
		const clock = tempo.clock;
		if (!clock || !plan) return;
		const token = ++run;
		backing.playing = true;
		const ready = await preparePlan(plan, settings.style);
		if (token !== run) return;
		unavailable = !ready;
		band = startBacking(clock, {
			plan: () => plan,
			style: () => settings.style,
			beats: () => tempo.beats,
			mix,
			onBar: (b) => (bar = b)
		});
	}

	function toggle() {
		tempo.space = 'backing';
		if (backing.playing) stop();
		else void start();
	}

	// Load a newly chosen plan or style while the old one plays: it comes in on the next bar.
	$effect(() => {
		if (backing.playing && plan)
			void preparePlan(plan, settings.style).then((ready) => {
				unavailable = !ready;
			});
	});
	$effect(() => {
		const next = mix;
		band?.setMix(next);
	});
	$effect(() => {
		tempo.toggleBacking = plan ? toggle : null;
	});
	onDestroy(() => {
		stop();
		tempo.toggleBacking = null;
	});

	const key = $derived(tempo.space === 'backing' ? ` (${t().common.space})` : '');

	// The panel stays open while the board is used; another control of the header closes it.
	function onpointerdown(event: PointerEvent) {
		const target = event.target as Element;
		if (open && !root?.contains(target) && target.closest('header')) open = false;
	}
	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') open = false;
	}
</script>

<svelte:window {onpointerdown} {onkeydown} />

{#if plan}
	<div class="backing" bind:this={root}>
		<button
			class="open"
			class:running={backing.playing}
			onclick={() => (open = !open)}
			aria-label="{t().backing.settings}: {names(plan)}"
			aria-expanded={open}
			aria-controls="{id}-panel"
			title={t().backing.title}
		>
			<Drum size={18} strokeWidth={1.75} aria-hidden="true" />
			<span class="name">{t().backing.short}</span>
			<span class="chords">{names(plan)}</span>
		</button>

		<section class="panel" id="{id}-panel" aria-labelledby="{id}-title" hidden={!open}>
			<div class="titlebar">
				<h2 id="{id}-title">{t().backing.title}</h2>
				<button class="close" onclick={() => (open = false)} aria-label={t().backing.close}>
					<X size={18} strokeWidth={1.75} aria-hidden="true" />
				</button>
			</div>

			<div class="field">
				<label for="{id}-style">{t().backing.style}</label>
				<div class="select">
					<select
						id="{id}-style"
						value={settings.style}
						onchange={(e) => (settings.style = e.currentTarget.value as Style)}
					>
						{#each STYLES as style (style)}
							<option value={style}>{t().backing.styles[style]}</option>
						{/each}
					</select>
					<ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
				</div>
				<p class="hint">{t().backing.tempo(...STYLE_TEMPO[settings.style])}</p>
			</div>

			<div class="field">
				<label for="{id}-plan">{t().backing.plan}</label>
				<div class="select">
					<select
						id="{id}-plan"
						value={plan.id}
						onchange={(e) => (settings.plan = e.currentTarget.value as PlanId)}
					>
						{#each plans as p (p.id)}
							<option value={p.id}>{optionText(p)}</option>
						{/each}
					</select>
					<ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
				</div>
			</div>

			<ol class="bars" aria-label={t().backing.bars}>
				{#each plan.bars as chord, i (i)}
					<li class:on={bar === i} aria-current={bar === i ? 'step' : undefined}>{chord.symbol}</li>
				{/each}
			</ol>

			<fieldset>
				<legend>{t().backing.instruments}</legend>
				{#each BACKING_PARTS as part (part)}
					<label class="part">
						<input type="checkbox" bind:checked={settings.parts[part]} />
						{t().backing.parts[part]}
					</label>
				{/each}
			</fieldset>

			<label class="volume">
				<span>{t().backing.volume}</span>
				<input type="range" min="0" max="100" step="1" bind:value={settings.volume} />
			</label>

			<button
				class="start"
				class:running={backing.playing}
				onclick={toggle}
				aria-label={(backing.playing ? t().backing.stop : t().backing.start) + key}
			>
				{#if backing.playing}
					<Pause size={18} strokeWidth={1.75} aria-hidden="true" />
					{t().metronome.stopShort}{key}
				{:else}
					<Play size={18} strokeWidth={1.75} aria-hidden="true" />
					{t().metronome.startShort}{key}
				{/if}
			</button>

			{#if unavailable}<p class="hint" role="status">{t().backing.unavailable}</p>{/if}
			<p class="hint">{t().backing.hint}</p>
			{#if progression}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a href="{resolve('/progressions')}?{progression}" onclick={() => (open = false)}>
					{t().backing.openProgression}
				</a>
			{/if}
		</section>
	</div>
{/if}

<style>
	.backing {
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}

	button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-2);
		height: 36px;
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-md);
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
		font-size: 13px;
		font-weight: 500;
		cursor: pointer;
		transition:
			background-color var(--duration),
			border-color var(--duration),
			color var(--duration);
	}

	button:hover {
		background: var(--color-surface-hover);
	}

	button:focus-visible,
	select:focus-visible,
	input:focus-visible,
	a:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}

	.open {
		padding: 0 var(--space-3);
	}

	.chords {
		max-width: 130px;
		overflow: hidden;
		font-family: var(--font-mono);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.start {
		height: 44px;
		font-weight: 600;
	}

	.open.running,
	.start.running {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
		color: var(--color-primary);
	}

	.panel {
		position: absolute;
		top: calc(100% + var(--space-3));
		right: 0;
		z-index: 10;
		display: grid;
		gap: var(--space-4);
		width: 320px;
		padding: var(--space-4);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-lg);
		background: var(--gradient-panel);
		box-shadow: var(--shadow-panel);
		font-size: 13px;
	}

	.panel[hidden] {
		display: none;
	}

	.titlebar {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	h2 {
		margin: 0;
		color: var(--color-text-muted);
		font-size: 12px;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.close {
		width: 32px;
		height: 32px;
		margin-right: calc(-1 * var(--space-2));
		border-color: transparent;
		background: transparent;
		color: var(--color-text-muted);
	}

	.field {
		display: grid;
		gap: var(--space-2);
		min-width: 0;
	}

	.field label,
	legend,
	.volume span {
		padding: 0;
		color: var(--color-text-muted);
		font-size: 12px;
		font-weight: 500;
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
		text-overflow: ellipsis;
		appearance: none;
		cursor: pointer;
	}

	option {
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

	.bars {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: var(--space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.bars li {
		overflow: hidden;
		padding: var(--space-2) var(--space-1);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-header);
		font-family: var(--font-mono);
		font-size: 12px;
		text-align: center;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.bars li.on {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
		color: var(--color-primary);
	}

	fieldset {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-4);
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend {
		margin-bottom: var(--space-2);
	}

	.part,
	.volume {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		cursor: pointer;
	}

	.volume {
		justify-content: space-between;
	}

	input {
		accent-color: var(--color-text-secondary);
		cursor: pointer;
	}

	.hint {
		color: var(--color-text-muted);
		font-size: 12px;
		line-height: 1.4;
	}

	a {
		color: var(--color-text);
	}

	/* The chords, then the name, give way as the header narrows. */
	@media (max-width: 1279px) {
		.chords {
			display: none;
		}
	}

	@media (max-width: 767px) {
		.name {
			display: none;
		}

		.panel {
			position: fixed;
			top: calc(var(--header-height) + var(--space-2));
			right: var(--space-3);
			width: min(320px, calc(100vw - 2 * var(--space-3)));
			max-height: calc(100vh - var(--header-height) - var(--space-4));
			overflow-y: auto;
		}
	}

	@media (max-width: 480px) {
		.open {
			padding: 0 var(--space-2);
		}
	}
</style>
