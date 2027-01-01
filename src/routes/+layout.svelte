<script lang="ts">
	import '@fontsource-variable/inter';
	import '@fontsource/jetbrains-mono/400.css';
	import '@fontsource/jetbrains-mono/600.css';
	import '#lib/styles/tokens.css';
	import '#lib/styles/global.css';

	import favicon from '#lib/assets/favicon.png';
	import appleTouchIcon from '#lib/assets/apple-touch-icon.png';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import AudioLines from '@lucide/svelte/icons/audio-lines';
	import LayoutGrid from '@lucide/svelte/icons/layout-grid';
	import GraduationCap from '@lucide/svelte/icons/graduation-cap';
	import House from '@lucide/svelte/icons/house';
	import ListOrdered from '@lucide/svelte/icons/list-ordered';
	import MessageSquare from '@lucide/svelte/icons/message-square';
	import Menu from '@lucide/svelte/icons/menu';
	import Spline from '@lucide/svelte/icons/spline';
	import X from '@lucide/svelte/icons/x';
	import Metronome from '#lib/ui/Metronome.svelte';
	import BackingTrack from '#lib/ui/BackingTrack.svelte';
	import TuningPicker from '#lib/ui/TuningPicker.svelte';
	import LogoMark from '#lib/ui/LogoMark.svelte';
	import Intro from '#lib/intro/Intro.svelte';
	import LanguageSwitch from '#lib/ui/LanguageSwitch.svelte';
	import { restoreLocale, t } from '#lib/i18n/locale.svelte.ts';
	import { LESSONS } from '#lib/lessons.ts';
	import { progress, restoreProgress } from '#lib/state/theory-progress.svelte.ts';
	import { SITE_URL } from '#lib/site.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const nav = $derived([
		{ href: '/', label: t().nav.home, icon: House, soon: false },
		{ href: '/scales', label: t().nav.scales, icon: AudioLines, soon: false },
		{ href: '/chords', label: t().nav.chords, icon: LayoutGrid, soon: false },
		{ href: '/arpeggios', label: t().nav.arpeggios, icon: Spline, soon: false },
		{ href: '/progressions', label: t().nav.progressions, icon: ListOrdered, soon: false },
		{ href: '/contact', label: t().nav.contact, icon: MessageSquare, soon: false }
	] as const);

	onMount(() => {
		restoreLocale();
		restoreProgress();
	});

	const path = $derived(page.url.pathname.replace(/(.)\/$/, '$1'));
	const completed = $derived(LESSONS.filter((l) => progress.current[l.id] === 'completed').length);

	/** The page's name and link preview: a menu item, the theory course or one of its lessons. */
	const current = $derived.by(() => {
		if (path === '/theory')
			return { href: path, label: t().theory.nav, description: t().theory.lead };
		const lesson = LESSONS.find((l) => l.href === path);
		if (lesson) {
			const { title, description } = t().theory.lessons[lesson.id];
			return { href: path, label: title, description };
		}
		const item = nav.find((i) => i.href === path);
		if (!item) return undefined;
		const key = item.href === '/' ? 'home' : item.href.slice(1);
		return { ...item, description: t().meta[key as keyof ReturnType<typeof t>['meta']] };
	});

	/** Link preview (Open Graph) tags; pages are prerendered in English, so previews are English. */
	const preview = $derived.by(() => {
		const description = current?.description ?? t().meta.home;
		const title = current && current.href !== '/' ? `${current.label} · FretNoesis` : 'FretNoesis';
		return { title, description, url: `${SITE_URL}${current?.href ?? '/'}` };
	});

	/** Mobile navigation drawer; on wide screens the sidebar is always shown. */
	let menuOpen = $state(false);
	afterNavigate(() => (menuOpen = false));

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') menuOpen = false;
	}
</script>

<svelte:head>
	<link rel="icon" type="image/png" href={favicon} />
	<link rel="apple-touch-icon" href={appleTouchIcon} />
	<meta name="description" content={preview.description} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="FretNoesis" />
	<meta property="og:title" content={preview.title} />
	<meta property="og:description" content={preview.description} />
	<meta property="og:url" content={preview.url} />
	<meta property="og:image" content="{SITE_URL}/og-image.png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta
		property="og:image:alt"
		content="FretNoesis logo: the letters FN fretted on a guitar neck"
	/>
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<svelte:window {onkeydown} />

<Intro />

<div class="shell">
	<aside id="sidebar" class:open={menuOpen} aria-label={t().nav.label}>
		<div class="brand">
			<a class="logo" href={resolve('/')}>
				<LogoMark height={26} />
				<span class="divider" aria-hidden="true"></span>
				<span data-logo-name>FretNoesis</span>
			</a>
			<button
				class="icon-button close"
				onclick={() => (menuOpen = false)}
				aria-label={t().nav.closeMenu}
			>
				<X size={20} strokeWidth={1.75} />
			</button>
		</div>

		<nav aria-label={t().nav.label}>
			<a
				class="course"
				href={resolve('/theory')}
				aria-current={path === '/theory'
					? 'page'
					: path.startsWith('/theory/')
						? 'true'
						: undefined}
			>
				<GraduationCap size={22} strokeWidth={1.75} aria-hidden="true" />
				<span class="course-text">
					<strong>{t().theory.nav}</strong>
					<small>{t().theory.progress(completed, LESSONS.length)}</small>
				</span>
				<span class="course-bar" aria-hidden="true">
					<span style="width: {(completed / LESSONS.length) * 100}%"></span>
				</span>
			</a>
			<p class="group-label">{t().nav.group}</p>
			<ul>
				{#each nav as item (item.href)}
					<li>
						<a
							href={resolve(item.href)}
							aria-current={page.url.pathname === item.href ? 'page' : undefined}
						>
							<item.icon size={18} strokeWidth={1.75} aria-hidden="true" />
							<span>{item.label}</span>
							{#if item.soon}<span class="soon">{t().nav.soon}</span>{/if}
						</a>
					</li>
				{/each}
			</ul>
		</nav>
		<div class="sidebar-footer">
			<LanguageSwitch />
			<p class="credits">
				{t().nav.samples}: FluidR3_GM (Frank Wen),
				<a
					href="https://creativecommons.org/licenses/by/3.0/"
					rel="license noreferrer"
					target="_blank"
				>
					CC BY 3.0
				</a>
			</p>
		</div>
	</aside>

	{#if menuOpen}
		<button
			class="backdrop"
			onclick={() => (menuOpen = false)}
			aria-label={t().nav.closeMenu}
			tabindex="-1"
		></button>
	{/if}

	<div class="workspace">
		<header>
			<button
				class="icon-button menu"
				onclick={() => (menuOpen = true)}
				aria-label={t().nav.openMenu}
				aria-controls="sidebar"
				aria-expanded={menuOpen}
			>
				<Menu size={20} strokeWidth={1.75} />
			</button>
			<p class="context">{current?.label ?? 'FretNoesis'}</p>
			<div class="tools">
				<TuningPicker />
				<Metronome />
				<BackingTrack />
			</div>
		</header>

		<main>
			{@render children()}
		</main>
	</div>
</div>

<style>
	.shell {
		display: grid;
		grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
		min-height: 100vh;
	}

	/* Sidebar */
	aside {
		position: sticky;
		top: 0;
		height: 100vh;
		display: flex;
		flex-direction: column;
		gap: var(--space-6);
		padding: var(--space-5) var(--space-3);
		overflow: hidden auto;
		background: var(--color-sidebar);
		border-right: 1px solid var(--color-border);
	}

	.brand {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: calc(var(--header-height) - var(--space-5));
		padding-left: var(--space-2);
	}

	.logo {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		font-size: 20px;
		font-weight: 500;
		line-height: 1;
		letter-spacing: -0.01em;
		text-decoration: none;
	}

	.divider {
		width: 1.5px;
		height: 26px;
		border-radius: var(--radius-pill);
		background: var(--color-primary-active);
	}

	.group-label {
		margin: 0 0 var(--space-2) var(--space-3);
		font-size: 12px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	ul {
		display: grid;
		gap: var(--space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	nav a {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		min-width: 0;
		min-height: 40px;
		padding: var(--space-2) var(--space-3);
		font-size: 14px;
		border-radius: var(--radius-md);
		color: var(--color-text-muted);
		font-weight: 500;
		text-decoration: none;
		transition:
			background-color var(--duration),
			color var(--duration);
	}

	nav a:hover {
		background: var(--color-surface);
		color: var(--color-text);
	}

	nav a[aria-current='page'] {
		position: relative;
		background: var(--color-surface-raised);
		color: var(--color-primary);
	}

	nav a[aria-current='page']::before {
		content: '';
		position: absolute;
		left: 0;
		top: 10px;
		bottom: 10px;
		width: 3px;
		border-radius: var(--radius-pill);
		background: var(--color-primary);
	}

	nav a span:first-of-type {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* The theory course stands above the practice pages, on a surface of its own. */
	nav a.course {
		flex-wrap: wrap;
		margin-bottom: var(--space-5);
		padding: var(--space-3);
		border: 1px solid var(--color-border-strong);
		background: var(--gradient-panel);
		background-color: var(--color-surface-raised);
		color: var(--color-text);
	}

	nav a.course:hover {
		border-color: var(--color-text-muted);
	}

	nav a.course[aria-current] {
		border-color: var(--color-primary);
		color: var(--color-primary);
	}

	nav a.course::before {
		content: none;
	}

	nav a .course-text {
		display: grid;
		flex: 1;
		min-width: 0;
		line-height: 1.35;
		white-space: normal;
	}

	.course-text small {
		font-size: 12px;
		color: var(--color-text-muted);
	}

	.course-bar {
		width: 100%;
		height: 4px;
		border-radius: var(--radius-pill);
		background: var(--color-border);
	}

	.course-bar span {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--color-success);
	}

	.soon {
		flex-shrink: 0;
		margin-left: auto;
		font-size: 11px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	/* Header and main */
	.workspace {
		display: flex;
		flex-direction: column;
		min-width: 0;
		background: var(--gradient-main);
		background-color: var(--color-main);
	}

	.tools {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		margin-left: auto;
	}

	header {
		position: sticky;
		top: 0;
		z-index: 5;
		display: flex;
		align-items: center;
		gap: var(--space-3);
		height: var(--header-height);
		padding: 0 var(--space-6);
		background: var(--color-header);
		border-bottom: 1px solid var(--color-border);
	}

	.context {
		font-size: 14px;
		font-weight: 600;
		color: var(--color-text-secondary);
	}

	main {
		flex: 1;
		padding: var(--space-6);
	}

	.icon-button {
		display: none;
		place-items: center;
		width: 44px;
		height: 44px;
		margin-left: calc(-1 * var(--space-3));
		border: 0;
		border-radius: var(--radius-md);
		background: transparent;
		cursor: pointer;
	}

	.icon-button:hover {
		background: var(--color-surface);
	}

	.backdrop {
		display: none;
	}

	/* Below 1024px the sidebar becomes a drawer */
	@media (max-width: 1023px) {
		.shell {
			grid-template-columns: minmax(0, 1fr);
		}

		aside {
			position: fixed;
			inset: 0 auto 0 0;
			z-index: 20;
			width: min(var(--sidebar-width), 85vw);
			transform: translateX(-100%);
			visibility: hidden;
			transition:
				transform var(--duration) ease-out,
				visibility var(--duration);
		}

		aside.open {
			transform: none;
			visibility: visible;
		}

		.icon-button {
			display: grid;
		}

		.close {
			margin-left: 0;
			margin-right: calc(-1 * var(--space-2));
		}

		.backdrop {
			display: block;
			position: fixed;
			inset: 0;
			z-index: 15;
			border: 0;
			background: rgb(0 0 0 / 50%);
		}
	}

	@media (max-width: 767px) {
		header,
		main {
			padding-left: var(--space-4);
			padding-right: var(--space-4);
		}

		main {
			padding-top: var(--space-4);
		}
	}

	/* Phones: the page's own heading names it, the header needs the room for its tools. */
	@media (max-width: 480px) {
		.context {
			display: none;
		}

		.tools {
			gap: var(--space-2);
		}
	}

	.sidebar-footer {
		display: grid;
		gap: var(--space-3);
		margin-top: auto;
		padding: var(--space-4) var(--space-3) 0;
	}

	.credits {
		font-size: 11px;
		line-height: 1.5;
		color: var(--color-text-muted);
	}

	.credits a {
		color: inherit;
	}
</style>
