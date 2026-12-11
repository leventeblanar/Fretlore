<script lang="ts">
	import '@fontsource-variable/fraunces';
	import '@fontsource-variable/fraunces/wght-italic.css';
	import '@fontsource-variable/inter';
	import '@fontsource/jetbrains-mono/400.css';
	import '#lib/styles/tokens.css';
	import '#lib/styles/global.css';

	import favicon from '#lib/assets/favicon.svg';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const nav = [
		{ href: '/scales', label: 'Skálák' },
		{ href: '/chords', label: 'Akkordok' },
		{ href: '/arpeggios', label: 'Arpeggiók' },
		{ href: '/progressions', label: 'Progressziók' }
	] as const;
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Fretlore</title>
</svelte:head>

<header>
	<a class="logo" href={resolve('/')}>Fretlore</a>
	<nav>
		{#each nav as item (item.href)}
			<a
				href={resolve(item.href)}
				aria-current={page.url.pathname === item.href ? 'page' : undefined}
			>
				{item.label}
			</a>
		{/each}
	</nav>
</header>

<main>
	{@render children()}
</main>

<style>
	header {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		padding: var(--space-6) var(--space-8);
		border-bottom: 1px solid var(--border);
	}

	.logo {
		font-family: var(--font-display);
		font-style: italic;
		font-size: 1.75rem;
		text-decoration: none;
	}

	nav {
		display: flex;
		gap: var(--space-6);
	}

	nav a {
		color: var(--text-muted);
		text-decoration: none;
		padding-bottom: var(--space-1);
		border-bottom: 2px solid transparent;
		transition: color var(--duration);
	}

	nav a:hover {
		color: var(--text);
	}

	nav a[aria-current='page'] {
		color: var(--text);
		border-bottom-color: var(--accent);
	}

	main {
		padding: var(--space-8);
	}
</style>
