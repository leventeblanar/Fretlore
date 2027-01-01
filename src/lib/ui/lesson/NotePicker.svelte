<script lang="ts">
	import Select from '../Select.svelte';

	/** A dropdown of the twelve notes. */
	let {
		label,
		value = $bindable(),
		name
	}: { label: string; value: number; name: (pc: number) => string } = $props();

	const groups = $derived([
		{
			label,
			options: Array.from({ length: 12 }, (_, pc) => ({ value: String(pc), label: name(pc) }))
		}
	]);
</script>

<Select {label} {groups} bind:value={() => String(value), (next) => (value = Number(next))} />
