<script lang="ts">
	import type { StringName } from '#lib/i18n/strings.ts';
	import type { TabColumn } from './tab.ts';

	let {
		columns,
		current,
		strings,
		name,
		onselect
	}: {
		columns: TabColumn[];
		current: number;
		/** One name per string, in tuning order (index 0 = the lowest string). */
		strings: StringName[];
		/** Accessible name of the list of notes. */
		name: string;
		onselect: (index: number) => void;
	} = $props();

	// Highest string on top, the way tab is written.
	const rows = $derived(strings.map((_, i) => strings.length - 1 - i));
	const subs = $derived(columns.some((c) => c.sub !== undefined));

	let scroller = $state<HTMLDivElement>();
	// Keep the current note in view while it plays, without moving the page itself.
	$effect(() => {
		const el = scroller?.querySelector<HTMLElement>('[aria-current="step"]');
		if (!scroller || !el) return;
		const left = el.offsetLeft;
		const right = left + el.offsetWidth;
		const view = scroller.scrollLeft;
		if (left >= view && right <= view + scroller.clientWidth) return;
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		scroller.scrollTo({
			left: Math.max(0, left - scroller.clientWidth / 3),
			behavior: reduce ? 'auto' : 'smooth'
		});
	});
</script>

<div class="tab" style:--rows={strings.length}>
	<div class="names" aria-hidden="true">
		{#each rows as s (s)}
			<span>{strings[s]?.note}</span>
		{/each}
	</div>
	<div class="scroller" bind:this={scroller}>
		<ol aria-label={name}>
			{#each columns as c (c.index)}
				<li class:group-start={c.groupStart}>
					<button
						type="button"
						aria-current={c.index === current ? 'step' : undefined}
						aria-label={c.ariaLabel}
						onclick={() => onselect(c.index)}
					>
						{#each rows as s (s)}
							<span class="cell">
								{#if s === c.string}<span class="fret">{c.fret}</span>{/if}
							</span>
						{/each}
						<span class="label">{c.label}</span>
						{#if subs}<span class="sub">{c.sub ?? ''}</span>{/if}
					</button>
				</li>
			{/each}
		</ol>
	</div>
</div>

<style>
	.tab {
		--row: 22px;
		--staff: calc(var(--rows) * var(--row));
		display: flex;
		min-width: 0;
		padding: var(--space-3) 0 var(--space-2);
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		font-family: var(--font-mono);
	}
	.names {
		display: grid;
		grid-auto-rows: var(--row);
		align-items: center;
		align-self: start;
		padding: 0 var(--space-2) 0 var(--space-3);
		border-right: 2px solid var(--color-border-strong);
		font-size: 12px;
		color: var(--color-text-muted);
	}
	.scroller {
		flex: 1;
		min-width: 0;
		overflow-x: auto;
		scrollbar-width: thin;
	}
	ol {
		display: flex;
		width: max-content;
		min-width: 100%;
		margin: 0;
		padding: 0 var(--space-3) var(--space-1) var(--space-2);
		list-style: none;
		/* The strings run under every column, gaps and bar lines included. */
		background: repeating-linear-gradient(
				to bottom,
				transparent 0 calc(var(--row) / 2 - 0.5px),
				var(--color-border-strong) calc(var(--row) / 2 - 0.5px) calc(var(--row) / 2 + 0.5px),
				transparent calc(var(--row) / 2 + 0.5px) var(--row)
			)
			top left / 100% var(--staff) no-repeat;
	}
	li {
		position: relative;
	}
	li.group-start {
		padding-left: var(--space-3);
	}
	li.group-start::before {
		content: '';
		position: absolute;
		top: calc(var(--row) / 2);
		left: calc(var(--space-3) / 2);
		height: calc(var(--staff) - var(--row));
		border-left: 1px solid var(--color-border-strong);
	}
	button {
		display: grid;
		grid-auto-rows: var(--row);
		justify-items: center;
		align-items: center;
		min-width: 30px;
		padding: 0 2px;
		border: 0;
		border-radius: var(--radius-sm);
		background: none;
		color: var(--color-text);
		font: inherit;
		cursor: pointer;
	}
	.fret {
		min-width: 20px;
		padding: 0 3px;
		border-radius: var(--radius-sm);
		background: var(--color-surface);
		font-size: 14px;
		font-weight: 600;
		line-height: 20px;
		text-align: center;
		transition: background-color var(--duration);
	}
	button:hover .fret {
		background: var(--color-surface-hover);
	}
	button[aria-current] .fret {
		background: var(--color-primary);
		color: var(--color-on-primary);
	}
	.label,
	.sub {
		font-size: 12px;
		color: var(--color-text-muted);
	}
	.label {
		margin-top: var(--space-1);
		color: var(--color-text-secondary);
	}
	button[aria-current] .label {
		color: var(--color-primary);
	}
	button:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: -2px;
	}
</style>
