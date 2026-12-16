<script lang="ts">
	import { locale, setLocale, t } from '#lib/i18n/locale.svelte.ts';
	import type { Locale } from '#lib/i18n/messages.ts';

	const id = $props.id();

	// Each language named in itself.
	const languages: { value: Locale; name: string }[] = [
		{ value: 'en', name: 'English' },
		{ value: 'hu', name: 'Magyar' }
	];
</script>

{#snippet flag(value: Locale)}
	<svg viewBox="0 0 60 30" aria-hidden="true">
		{#if value === 'en'}
			<clipPath id="{id}-flag">
				<path d="M30 15h30v15zv15H0zH0V0zV0h30z" />
			</clipPath>
			<rect class="uk-blue" width="60" height="30" />
			<path class="white" d="M0 0l60 30m0-30L0 30" stroke-width="6" />
			<path class="uk-red" d="M0 0l60 30m0-30L0 30" clip-path="url(#{id}-flag)" stroke-width="4" />
			<path class="white" d="M30 0v30M0 15h60" stroke-width="10" />
			<path class="uk-red" d="M30 0v30M0 15h60" stroke-width="6" />
		{:else}
			<rect class="hu-red" width="60" height="10" />
			<rect class="white" y="10" width="60" height="10" />
			<rect class="hu-green" y="20" width="60" height="10" />
		{/if}
	</svg>
{/snippet}

<div class="languages" role="group" aria-label={t().nav.language}>
	{#each languages as language (language.value)}
		<button
			type="button"
			lang={language.value}
			aria-pressed={locale.current === language.value}
			aria-label={language.name}
			title={language.name}
			onclick={() => setLocale(language.value)}
		>
			{@render flag(language.value)}
		</button>
	{/each}
</div>

<style>
	.languages {
		display: flex;
		gap: var(--space-2);
	}

	button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 32px;
		padding: 0;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface);
		cursor: pointer;
		transition:
			background-color var(--duration),
			border-color var(--duration);
	}

	button:hover {
		background: var(--color-surface-hover);
	}

	button[aria-pressed='true'] {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
	}

	button:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}

	svg {
		display: block;
		width: 24px;
		height: 12px;
		border-radius: 2px;
		overflow: hidden;
	}

	/* Unselected flags stay muted, so amber remains the only strong accent. */
	button[aria-pressed='false'] svg {
		opacity: 0.6;
	}

	button:hover svg {
		opacity: 1;
	}

	path {
		fill: none;
	}

	.uk-blue {
		fill: var(--flag-uk-blue);
	}

	.uk-red {
		stroke: var(--flag-uk-red);
	}

	path.white {
		stroke: var(--flag-white);
	}

	rect.white {
		fill: var(--flag-white);
	}

	.hu-red {
		fill: var(--flag-hu-red);
	}

	.hu-green {
		fill: var(--flag-hu-green);
	}
</style>
