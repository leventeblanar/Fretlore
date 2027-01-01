<script lang="ts">
	/** The test at the end of a lesson: one attempt per question, the reason after each answer. */
	import { tick } from 'svelte';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { tuning } from '#lib/state/tuning.svelte.ts';
	import { makeQuiz, quizSize, type QuizQuestion, type QuizTopic } from '#lib/theory/quiz.ts';

	let { topic, onpass }: { topic: QuizTopic; onpass: () => void } = $props();

	const text = $derived(t().theory.quiz);
	const size = $derived(quizSize(topic));

	let questions = $state.raw<QuizQuestion[]>([]);
	/** What was picked, question by question. */
	let picks = $state<number[]>([]);
	let index = $state(0);
	/** Practising the missed ones does not count as a test. */
	let practice = $state(false);

	const question = $derived(questions[index]);
	const picked = $derived(picks[index]);
	const finished = $derived(questions.length > 0 && index >= questions.length);
	const missed = $derived(questions.filter((q, i) => picks[i] !== q.answer));
	const right = $derived(questions.length - missed.length);

	let heading = $state<HTMLElement>();

	async function show(next: number) {
		index = next;
		await tick();
		// The pressed button is gone: carry on from the new question or the result.
		heading?.focus();
	}

	function start(list: QuizQuestion[], isPractice: boolean) {
		questions = list;
		picks = [];
		practice = isPractice;
		void show(0);
	}

	const newTest = () => start(makeQuiz(topic, tuning.current, Math.random), false);

	function next() {
		if (index + 1 === questions.length && !practice && right >= size.pass) onpass();
		void show(index + 1);
	}
</script>

<div class="quiz">
	{#if question}
		<p class="count">{text.question(index + 1, questions.length)}</p>
		<p class="prompt" tabindex="-1" bind:this={heading}>{text.ask(question)}</p>
		<div class="options" role="group" aria-label={text.ask(question)}>
			{#each question.options as option, i (option)}
				<button
					type="button"
					class="button"
					class:right={picked !== undefined && i === question.answer}
					class:wrong={picked === i && i !== question.answer}
					aria-pressed={picked === i}
					aria-disabled={picked !== undefined}
					onclick={() => (picks[index] ??= i)}
				>
					{#if picked !== undefined && i === question.answer}<span aria-hidden="true">✓</span>
					{:else if picked === i}<span aria-hidden="true">✗</span>{/if}
					{text.option(question, option)}
				</button>
			{/each}
		</div>
		<p class="result" role="status">
			{#if picked !== undefined}
				<strong class:good={picked === question.answer}>
					{picked === question.answer
						? text.right
						: text.wrong(text.option(question, question.options[question.answer] ?? ''))}
				</strong>
				{text.explain(question)}
			{/if}
		</p>
		{#if picked !== undefined}
			<button type="button" class="button primary" onclick={next}>
				{index + 1 < questions.length ? text.next : text.finish}
			</button>
		{/if}
	{:else if finished}
		<p class="score" tabindex="-1" bind:this={heading}>{text.result(right, questions.length)}</p>
		<p>{(practice ? missed.length === 0 : right >= size.pass) ? text.passed : text.failed}</p>
		<div class="options">
			{#if missed.length}
				<button type="button" class="button primary" onclick={() => start(missed, true)}>
					{text.mistakes}
				</button>
			{/if}
			<button type="button" class="button" onclick={newTest}>{text.again}</button>
		</div>
	{:else}
		<p>{text.intro(size.length, size.pass)}</p>
		<button type="button" class="button primary" onclick={newTest}>{text.start}</button>
	{/if}
</div>

<style>
	.quiz {
		display: grid;
		justify-items: start;
		gap: var(--space-3);
	}

	p {
		max-width: 76ch;
		line-height: 1.6;
		color: var(--color-text-secondary);
	}

	.count {
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.prompt,
	.score {
		font-size: 18px;
		font-weight: 600;
		color: var(--color-text);
	}

	.score {
		font-size: 24px;
	}

	/* Focused by script only, to read on from here. */
	.prompt:focus,
	.score:focus {
		outline: none;
	}

	.options {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	.options .button {
		min-width: 60px;
	}

	[aria-disabled='true'] {
		cursor: default;
	}

	.right {
		border-color: var(--color-success);
		box-shadow: inset 0 0 0 1px var(--color-success);
	}

	.wrong {
		border-style: dashed;
		border-color: var(--color-danger);
	}

	.result {
		min-height: 3.2em;
	}

	.result strong {
		color: var(--color-danger);
	}

	.result .good {
		color: var(--color-success);
	}
</style>
