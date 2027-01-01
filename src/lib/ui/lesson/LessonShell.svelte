<script lang="ts">
	/** The frame of every theory lesson: question, explanation, experiment, prediction, exercise, takeaway. */
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Check from '@lucide/svelte/icons/check';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { LESSONS, type LessonId } from '#lib/lessons.ts';
	import { progress, reach } from '#lib/state/theory-progress.svelte.ts';
	import { withTuning } from '#lib/state/tuning.svelte.ts';
	import Card from '../Card.svelte';
	import Quiz from './Quiz.svelte';
	import Question from './Question.svelte';
	import SoundControl from './SoundControl.svelte';

	const PAGES = {
		scales: '/scales',
		chords: '/chords',
		arpeggios: '/arpeggios',
		progressions: '/progressions'
	} as const;

	interface Props {
		id: LessonId;
		/** Index of the right answer to the prediction. */
		prediction: number;
		/** A practice page with what the experiment shows; null = none can show it. */
		explorer?: { page: keyof typeof PAGES; params: URLSearchParams } | null;
		/** Said instead of the link when there is none. */
		noExplorer?: string;
		experiment: Snippet;
		challenge: Snippet;
		/** A table to look things up in, under the longer explanations. */
		reference?: Snippet;
	}

	let {
		id,
		prediction,
		explorer = null,
		noExplorer,
		experiment,
		challenge,
		reference
	}: Props = $props();

	const shell = $derived(t().theory.shell);
	const lesson = $derived(t().theory.lessons[id]);
	const index = $derived(LESSONS.findIndex((l) => l.id === id));
	const previous = $derived(LESSONS[index - 1]);
	const next = $derived(LESSONS[index + 1]);
	const done = $derived(progress.current[id] === 'completed');
	const explorerQuery = $derived(explorer ? withTuning(explorer.params).toString() : '');
</script>

<svelte:head><title>{lesson.title} · FretNoesis</title></svelte:head>

<article>
	<header>
		<p class="number">{t().theory.lesson(index + 1)} · {lesson.title}</p>
		<h1>{lesson.question}</h1>
		<p class="text">{lesson.explanation}</p>
	</header>

	<Card variant="panel" title={shell.experiment}>
		{#snippet actions()}<SoundControl />{/snippet}
		<div class="experiment">
			<p>{lesson.use}</p>
			{@render experiment()}
			{#if explorer}
				<a
					class="button"
					href="{resolve(PAGES[explorer.page])}{explorerQuery ? `?${explorerQuery}` : ''}"
				>
					{shell.open[explorer.page]}
					<ArrowRight size={16} aria-hidden="true" />
				</a>
			{:else if noExplorer}
				<p>{noExplorer}</p>
			{/if}
		</div>
	</Card>

	<Card title={shell.deeper}>
		<div class="deeper">
			{#each lesson.deeper as topic (topic.title)}
				<details>
					<summary>{topic.title}</summary>
					<p class="text">{topic.text}</p>
				</details>
			{/each}
			{#if reference}
				<details>
					<summary>{shell.reference}</summary>
					<div class="table">{@render reference()}</div>
				</details>
			{/if}
		</div>
	</Card>

	<div class="pair">
		<Card title={shell.predict}>
			<Question {...lesson.predict} answer={prediction} />
		</Card>
		<Card title={shell.takeaway}>
			<p class="sentence">{lesson.takeaway}</p>
			<dl>
				<dt>{shell.formula}</dt>
				<dd>{lesson.formula}</dd>
				<dt>{shell.guitar}</dt>
				<dd>{lesson.guitar}</dd>
			</dl>
		</Card>
	</div>

	<Card title={shell.challenge}>{@render challenge()}</Card>

	<Card variant="panel" title={t().theory.quiz.title}>
		<Quiz topic={id} onpass={() => reach(id, 'completed')} />
	</Card>

	<footer>
		{#if done}
			<p class="done" role="status"><Check size={18} aria-hidden="true" /> {shell.finished}</p>
		{:else}
			<button type="button" class="button" onclick={() => reach(id, 'completed')}>
				{shell.finish}
			</button>
		{/if}
		<nav aria-label={t().theory.path}>
			{#if previous}
				<a class="button" href={resolve(previous.href)}>
					<ArrowLeft size={16} aria-hidden="true" />
					{shell.previous}
				</a>
			{/if}
			<a class="button" href={resolve('/theory')}>{shell.all}</a>
			{#if next}
				<a class="button primary" href={resolve(next.href)}>
					{shell.next}
					<ArrowRight size={16} aria-hidden="true" />
				</a>
			{/if}
		</nav>
	</footer>
</article>

<style>
	article {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		max-width: 1280px;
	}

	.number {
		margin-bottom: var(--space-1);
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.text {
		max-width: 76ch;
		margin-top: var(--space-3);
		line-height: 1.65;
		color: var(--color-text-secondary);
	}

	.deeper {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
	}

	details {
		border-top: 1px solid var(--color-border);
	}

	details:first-child {
		border-top: 0;
	}

	details .text {
		margin: 0 0 var(--space-4);
	}

	.table {
		overflow-x: auto;
		padding-bottom: var(--space-3);
	}

	.table :global(table) {
		border-collapse: collapse;
		font-size: 14px;
	}

	.table :global(:is(th, td)) {
		padding: var(--space-2) var(--space-5) var(--space-2) 0;
		border-bottom: 1px solid var(--color-border);
		text-align: left;
		white-space: nowrap;
	}

	.table :global(th) {
		color: var(--color-text-muted);
		font-weight: 500;
	}

	summary {
		padding: var(--space-3) 0;
		font-weight: 600;
		cursor: pointer;
	}

	.experiment {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		justify-items: start;
	}

	.experiment > :global(*) {
		max-width: 100%;
	}

	.experiment > p {
		color: var(--color-text-secondary);
	}

	.pair {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
		gap: var(--space-5);
	}

	.sentence {
		font-size: 16px;
		font-weight: 600;
	}

	dl {
		margin: var(--space-4) 0 0;
	}

	dt {
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	dd {
		margin: 0 0 var(--space-3);
		line-height: 1.6;
		color: var(--color-text-secondary);
	}

	footer,
	nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3);
	}

	footer {
		justify-content: space-between;
	}

	.done {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		font-weight: 600;
		color: var(--color-success);
	}
</style>
