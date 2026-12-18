<script lang="ts">
	import MusicPicker from './MusicPicker.svelte';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import { scaleInfo, searchScales } from '#lib/scale-search.ts';
	import { scaleTree, quickScales } from '#lib/scale-tree.ts';
	let {
		value = $bindable(),
		quality = $bindable(),
		pc = $bindable(),
		nameFor
	}: { value: string; quality: string; pc: number; nameFor: (n: number) => string } = $props();

	const tree = scaleTree.map((g) => ({
		id: g.id,
		branches: g.branches.map((b) => ({ id: b.id, items: b.scales }))
	}));
</script>

<MusicPicker
	bind:value
	bind:pc
	bind:quality
	{nameFor}
	filterByChord
	{tree}
	frequent={quickScales}
	name={(id: string) => t().scales.names[id]?.label ?? id}
	formula={(id: string) => scaleInfo(id)?.formula}
	search={searchScales}
	text={{ ...t().scales.picker, search: t().scales.search, empty: t().scales.empty }}
	rootLabel={t().common.key}
	typeLabel={t().common.scaleType}
	itemLabel={t().scales.picker.item}
/>
