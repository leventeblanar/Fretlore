<script module lang="ts">
	/** The panel that is open, by id: opening one closes the other. */
	const shown = $state({ id: '' });
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import X from '@lucide/svelte/icons/x';

	/**
	 * A button in the header and the panel it opens. The panel is not modal: it stays open
	 * while the page is used, until its close button, Escape or another control of the header.
	 */
	let {
		title,
		label,
		closeLabel,
		running,
		trigger,
		children
	}: {
		title: string;
		/** Accessible name of the button. */
		label: string;
		closeLabel: string;
		/** Something is playing: the button turns amber. */
		running: boolean;
		/** What the button shows. */
		trigger: Snippet;
		children: Snippet<[close: () => void]>;
	} = $props();

	const id = $props.id();
	const open = $derived(shown.id === id);
	let root: HTMLDivElement;

	function close() {
		if (open) shown.id = '';
	}
	function onpointerdown(event: PointerEvent) {
		const target = event.target as Element;
		if (!root.contains(target) && target.closest('header')) close();
	}
	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') close();
	}
</script>

<svelte:window {onpointerdown} {onkeydown} />

<div class="root" bind:this={root}>
	<button
		class="open"
		class:running
		onclick={() => (shown.id = open ? '' : id)}
		aria-label={label}
		aria-expanded={open}
		aria-controls="{id}-panel"
		{title}
	>
		{@render trigger()}
	</button>

	<section class="panel" id="{id}-panel" aria-labelledby="{id}-title" hidden={!open}>
		<div class="titlebar">
			<h2 id="{id}-title">{title}</h2>
			<button class="close" onclick={close} aria-label={closeLabel}>
				<X size={18} strokeWidth={1.75} aria-hidden="true" />
			</button>
		</div>
		{@render children(close)}
	</section>
</div>

<style>
	.root {
		position: relative;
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

	button:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}

	.open {
		padding: 0 var(--space-3);
	}

	.open.running {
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

	/* Narrow screens: the panel hangs from the screen's right edge, not the button's. */
	@media (max-width: 767px) {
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
