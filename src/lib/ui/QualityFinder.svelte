<script lang="ts">
	import MusicPicker from './MusicPicker.svelte';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import {
		qualityTree,
		quickQualities,
		qualityFormula,
		searchQualities
	} from '#lib/quality-tree.ts';
	let {
		value = $bindable(),
		pc = $bindable(),
		nameFor,
		arpeggio = false
	}: { value: string; pc: number; nameFor: (pc: number) => string; arpeggio?: boolean } = $props();
</script>

<MusicPicker
	bind:value
	bind:pc
	{nameFor}
	tree={qualityTree}
	frequent={quickQualities}
	name={(id: string) => t().qualities.names[id] ?? id}
	formula={qualityFormula}
	search={(query: string) => searchQualities(query, arpeggio)}
	text={t().qualities}
	rootLabel={t().common.root}
	typeLabel={t().common.chordType}
	itemLabel={t().common.chord}
/>
