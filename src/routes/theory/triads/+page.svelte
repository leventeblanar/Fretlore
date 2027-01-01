<script lang="ts">
	import { t } from '#lib/i18n/locale.svelte.ts';
	import {
		DEFAULT_CHORD_SELECTION,
		serializeChordSelection,
		type InversionFilter
	} from '#lib/state/chord-selection.ts';
	import { defaultTriad, parseStack, serializeStack } from '#lib/state/harmony-selection.ts';
	import { startLesson } from '#lib/state/lesson.svelte.ts';
	import { stackQuality } from '#lib/theory/harmony.ts';
	import Challenge from '#lib/ui/lesson/Challenge.svelte';
	import ChordLab from '#lib/ui/lesson/ChordLab.svelte';
	import LessonShell from '#lib/ui/lesson/LessonShell.svelte';

	let sel = $state(defaultTriad());

	startLesson(
		'triads',
		(params) => (sel = parseStack(params, defaultTriad())),
		() => serializeStack(sel, defaultTriad())
	);

	const text = $derived(t().theory.lessons.triads);
	const quality = $derived(stackQuality(sel.offsets));
</script>

<LessonShell
	id="triads"
	prediction={0}
	explorer={quality
		? {
				page: 'chords',
				params: serializeChordSelection({
					...DEFAULT_CHORD_SELECTION,
					rootPc: sel.rootPc,
					quality,
					inversion: sel.inversion ? (String(sel.inversion) as InversionFilter) : 'all'
				})
			}
		: null}
	noExplorer={t().theory.chord.noLink}
>
	{#snippet experiment()}
		<ChordLab bind:sel qualities={['maj', 'm', 'dim', 'aug']} />
	{/snippet}

	{#snippet challenge()}
		<Challenge {...text.challenge} check={() => sel.rootPc === 0 && quality === 'm'} />
	{/snippet}
</LessonShell>
