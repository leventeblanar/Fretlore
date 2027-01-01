<script lang="ts">
	import { resolve } from '$app/paths';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { LESSONS } from '#lib/lessons.ts';
	import { nextLesson } from '#lib/state/theory-progress.ts';
	import { progress } from '#lib/state/theory-progress.svelte.ts';
	import Card from '#lib/ui/Card.svelte';

	const home = $derived(t().home);
	const theory = $derived(t().theory);

	// The layout restores the progress; until then the course starts at its own page.
	const completed = $derived(LESSONS.filter((l) => progress.current[l.id] === 'completed').length);
	const started = $derived(Object.keys(progress.current).length > 0);
	const next = $derived(nextLesson(progress.current));
	const resume = $derived(started && completed < LESSONS.length);
</script>

<svelte:head><title>FretNoesis</title></svelte:head>

<div class="page">
	<header>
		<h1>{home.title}</h1>
		<p class="lead">{home.lead}</p>
	</header>

	<section class="course" aria-labelledby="course-title">
		<h2 id="course-title">{theory.home.title}</h2>
		<p>{theory.lead}</p>
		<p>{theory.how}</p>
		{#if started}<p class="progress">{theory.progress(completed, LESSONS.length)}</p>{/if}
		<div class="actions">
			<a class="button primary" href={resolve(resume ? next.href : '/theory')}>
				{resume
					? theory.home.continue(theory.lessons[next.id].title)
					: started
						? theory.home.again
						: theory.home.start}
			</a>
			<a class="button" href={resolve('/scales')}>{home.start}</a>
		</div>
	</section>

	<Card>
		<h2>{home.purposeTitle}</h2>
		<p>{home.purpose}</p>

		<h2 class="later">{home.feedbackTitle}</h2>
		<p>{home.feedback}</p>
	</Card>
</div>

<style>
	.page {
		display: grid;
		gap: var(--space-6);
		max-width: 760px;
	}

	h1 {
		margin-bottom: var(--space-3);
	}

	h2 {
		margin-bottom: var(--space-2);
		font-size: 16px;
	}

	.later {
		margin-top: var(--space-6);
	}

	p {
		color: var(--color-text-secondary);
		line-height: 1.6;
	}

	.lead {
		font-size: 17px;
	}

	.course {
		padding: var(--space-6);
		border: 1px solid var(--color-border-strong);
		border-radius: var(--radius-lg);
		background: var(--gradient-panel);
		background-color: var(--color-surface-raised);
		box-shadow: var(--shadow-panel);
	}

	.course h2 {
		font-size: 22px;
	}

	.course .progress {
		margin-top: var(--space-3);
		font-size: 13px;
		font-weight: 600;
		color: var(--color-success);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
		margin-top: var(--space-5);
	}
</style>
