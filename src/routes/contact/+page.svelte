<script lang="ts">
	import { t } from '#lib/i18n/locale.svelte.ts';
	import Card from '#lib/ui/Card.svelte';

	/**
	 * Web3Forms access key (https://web3forms.com): the form posts here and Web3Forms
	 * mails it to the owner. The key is public by design: it can only send to that inbox.
	 */
	const ACCESS_KEY = 'a7db7a22-109f-4964-ac6f-60502d30eaec';

	const text = $derived(t().contact);

	let email = $state('');
	let message = $state('');
	let status = $state<'idle' | 'sending' | 'sent' | 'failed'>('idle');

	async function send(event: SubmitEvent) {
		event.preventDefault();
		status = 'sending';
		try {
			const response = await fetch('https://api.web3forms.com/submit', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
				body: JSON.stringify({
					access_key: ACCESS_KEY,
					subject: 'FretNoesis feedback',
					from_name: 'FretNoesis',
					email,
					message,
					// Honeypot: people leave it empty, bots tend to fill it.
					botcheck: ''
				})
			});
			const result = (await response.json()) as { success: boolean; message?: string };
			if (!result.success) throw new Error(result.message);
			status = 'sent';
			email = '';
			message = '';
		} catch {
			status = 'failed';
		}
	}
</script>

<svelte:head><title>{text.title} · FretNoesis</title></svelte:head>

<div class="page">
	<Card variant="panel">
		<h1>{text.title}</h1>
		<p>{text.lead}</p>

		<form onsubmit={send}>
			<label>
				{text.email}
				<input type="email" name="email" required autocomplete="email" bind:value={email} />
			</label>
			<label>
				{text.message}
				<textarea name="message" required rows="6" maxlength="5000" bind:value={message}></textarea>
			</label>
			<button type="submit" disabled={status === 'sending'}>
				{status === 'sending' ? text.sending : text.send}
			</button>
			<p class="status" class:failed={status === 'failed'} role="status">
				{#if status === 'sent'}{text.sent}{:else if status === 'failed'}{text.failed}{/if}
			</p>
		</form>
	</Card>
</div>

<style>
	.page {
		max-width: 760px;
	}
	h1 {
		margin-bottom: var(--space-3);
		font-size: 28px;
		color: var(--color-text);
	}
	p {
		color: var(--color-text-secondary);
		line-height: 1.6;
	}
	form {
		display: grid;
		gap: var(--space-4);
		margin-top: var(--space-6);
	}
	label {
		display: grid;
		gap: var(--space-2);
		font-size: 13px;
		font-weight: 500;
		color: var(--color-text-muted);
	}
	input,
	textarea {
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
		font-size: 15px;
	}
	textarea {
		resize: vertical;
	}
	input:hover,
	textarea:hover {
		border-color: var(--color-border-strong);
	}
	button {
		justify-self: start;
		padding: var(--space-2) var(--space-4);
		border: none;
		border-radius: var(--radius-md);
		background: var(--color-primary);
		color: var(--color-on-primary);
		font-weight: 600;
	}
	button:hover:not(:disabled) {
		background: var(--color-primary-hover);
	}
	button:disabled {
		opacity: 0.6;
	}
	.status {
		min-height: 1.6em;
	}
	.status.failed {
		color: var(--color-danger);
	}
</style>
