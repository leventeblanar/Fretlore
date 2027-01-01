<script lang="ts">
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import VolumeX from '@lucide/svelte/icons/volume-x';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { setMuted, setVolume, sound } from '#lib/state/lesson.svelte.ts';

	const text = $derived(t().theory.sound);
	const silent = $derived(sound.muted || sound.volume === 0);
</script>

<div class="sound">
	<button
		type="button"
		class="button icon"
		aria-label={sound.muted ? text.unmute : text.mute}
		onclick={() => setMuted(!sound.muted)}
	>
		{#if silent}<VolumeX size={18} />{:else}<Volume2 size={18} />{/if}
	</button>
	<input
		type="range"
		min="0"
		max="100"
		step="5"
		aria-label={text.volume}
		value={sound.muted ? 0 : sound.volume}
		oninput={(e) => setVolume(e.currentTarget.valueAsNumber)}
	/>
</div>

<style>
	.sound {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}

	.icon {
		padding: 0;
		width: 44px;
	}

	input {
		width: 110px;
		height: 44px;
		accent-color: var(--color-primary);
	}
</style>
