<script lang="ts">
	import Play from '@lucide/svelte/icons/play';
	import Square from '@lucide/svelte/icons/square';
	import Fretboard from '#lib/fretboard/Fretboard.svelte';
	import { t } from '#lib/i18n/locale.svelte.ts';
	import {
		DEFAULT_ARPEGGIO_SELECTION,
		serializeArpeggioSelection
	} from '#lib/state/arpeggio-selection.ts';
	import {
		MAX_PICKED,
		defaultPlayground,
		parsePlayground,
		serializePlayground,
		type LessonScale
	} from '#lib/state/harmony-selection.ts';
	import { createPlayer, playNote, startLesson } from '#lib/state/lesson.svelte.ts';
	import { tuning } from '#lib/state/tuning.svelte.ts';
	import { diatonicChords } from '#lib/theory/diatonic.ts';
	import { noteRole, smoothChords } from '#lib/theory/harmony.ts';
	import { chromaticName, foldOctave } from '#lib/theory/intervals.ts';
	import { midiAt, pitchClass } from '#lib/theory/notes.ts';
	import { scaleDegrees, scaleOnBoard, tonicName, type BoardNote } from '#lib/theory/scales.ts';
	import Challenge from '#lib/ui/lesson/Challenge.svelte';
	import DegreePicker from '#lib/ui/lesson/DegreePicker.svelte';
	import LessonShell from '#lib/ui/lesson/LessonShell.svelte';
	import NotePicker from '#lib/ui/lesson/NotePicker.svelte';
	import PianoKeyboard, { type KeyMark } from '#lib/ui/lesson/PianoKeyboard.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';

	const FRETS = 24;

	let sel = $state(defaultPlayground());
	const player = createPlayer();

	startLesson(
		'playground',
		(params) => (sel = parsePlayground(params)),
		() => serializePlayground(sel)
	);

	const text = $derived(t().theory.lessons.playground);
	const tonic = $derived(tonicName(sel.tonicPc, sel.scale));
	const scale = $derived(scaleDegrees(tonic, sel.scale));
	const chords = $derived(diatonicChords(tonic, sel.scale, sel.sevenths));
	const chord = $derived((chords[sel.degree - 1] ?? chords[0])!.chord);
	const notes = $derived(scaleOnBoard(tonic, sel.scale, tuning.current, FRETS));
	const ringed = $derived(new Set(chord.tones.map((tone) => tone.pc)));

	/** The picked notes with everything there is to say about them. */
	const line = $derived(
		sel.notes
			.filter((n) => n.string < tuning.current.strings.length)
			.map((place) => {
				const midi = midiAt(tuning.current, place);
				const role = noteRole(foldOctave(midi), scale, chord);
				return { place, midi, role, name: role?.name ?? chromaticName(midi, 'sharp') };
			})
	);

	const roleText = (label: string | null) => (label ? text.chordTone(label) : text.passing);

	/** A plain reading of the line, put together from its notes. */
	const story = $derived.by(() => {
		const s = text.story;
		const known = line.flatMap((n) => (n.role ? [n.role] : []));
		const [first, last] = [known[0], known.at(-1)];
		const foreign = [...new Set(line.filter((n) => !n.role).map((n) => n.name))];
		const out: string[] = [];
		if (foreign.length) out.push(s.outside(foreign.join(', ')));
		if (!first || !last) return out;
		const inside = known.filter((n) => n.chordTone).length;
		out.push(s.count(inside, known.length, chord.symbol));
		out.push(s.start(first.name, roleText(first.chordTone)));
		if (known.length > 1) {
			out.push(s.end(last.name, roleText(last.chordTone)));
			out.push(last.chordTone ? s.restful : s.open);
		}
		const has = (role: string) =>
			known.some(
				(n) => n.chordTone && chord.tones.find((x) => x.label === n.chordTone)?.role === role
			);
		if (has('third') && has('seventh')) out.push(s.guide);
		return out;
	});

	function add(n: BoardNote) {
		playNote(n.midi);
		if (sel.notes.length < MAX_PICKED)
			sel.notes = [...sel.notes, { string: n.string, fret: n.fret }];
	}

	const pianoFrom = $derived(
		line.length ? Math.floor(Math.min(...line.map((n) => n.midi)) / 12) * 12 : 48
	);
	const marks = $derived(
		new Map<number, KeyMark>(
			line.map((n) => [
				n.midi,
				{ label: n.name, root: foldOctave(n.midi) === pitchClass(chord.root) }
			])
		)
	);

	$effect(() => {
		void [line.length, chord];
		return () => player.stop();
	});

	const scaleOptions = $derived(
		(['major', 'aeolian'] as const).map((value: LessonScale) => ({
			value,
			label: t().theory.lessons.degrees.scales[value]
		}))
	);

	/** V7 of G major, as D F# A C going up. */
	const solved = () =>
		sel.tonicPc === 7 &&
		sel.scale === 'major' &&
		sel.degree === 5 &&
		sel.sevenths &&
		line.map((n) => n.name).join() === 'D,F#,A,C' &&
		line.every((n, i) => i === 0 || n.midi > (line[i - 1]?.midi ?? 0));
</script>

<LessonShell
	id="playground"
	prediction={0}
	explorer={{
		page: 'arpeggios',
		params: serializeArpeggioSelection({
			...DEFAULT_ARPEGGIO_SELECTION,
			rootPc: pitchClass(chord.root),
			quality: chord.quality.id
		})
	}}
>
	{#snippet experiment()}
		<div class="controls">
			<NotePicker
				label={t().theory.lessons.scales.tonic}
				bind:value={sel.tonicPc}
				name={(pc: number) => tonicName(pc, sel.scale)}
			/>
			<SegmentedControl
				label={t().theory.lessons.degrees.scale}
				options={scaleOptions}
				bind:value={sel.scale}
			/>
			<button
				type="button"
				class="button toggle"
				aria-pressed={sel.sevenths}
				onclick={() => (sel.sevenths = !sel.sevenths)}
			>
				{text.sevenths}
			</button>
		</div>
		<DegreePicker
			label={text.chord}
			items={chords.map((c) => ({ top: c.numeral, bottom: c.chord.symbol }))}
			bind:value={sel.degree}
			onpick={(degree) =>
				player.together(
					smoothChords([chords[degree - 1]?.chord.tones.map((tone) => tone.pc) ?? []]).flat()
				)}
		/>

		<div class="wide">
			<Fretboard
				frets={FRETS}
				tuning={tuning.current}
				{notes}
				label="name"
				describeAs="chord"
				chordPitches={ringed}
				route={line.map((n) => n.place)}
				step={line[player.index]?.place ?? null}
				onselect={add}
			/>
		</div>

		<section class="line" aria-label={text.line}>
			<h3>{text.line}</h3>
			{#if line.length}
				<ol>
					{#each line as n, i (i)}
						<li class:sounding={player.index === i} class:inside={n.role?.chordTone}>
							<strong>{n.name}</strong>
							{#if n.role}
								<span>{text.degree(n.role.degree)}</span>
								<span>{roleText(n.role.chordTone)}</span>
								<span>{text.fromRoot(t().theory.interval(n.role.fromRoot))}</span>
							{/if}
						</li>
					{/each}
				</ol>
			{:else}
				<p>{text.empty}</p>
			{/if}
			<div class="controls">
				{#if player.playing}
					<button type="button" class="button primary" onclick={player.stop}>
						<Square size={16} aria-hidden="true" />
						{t().theory.stop}
					</button>
				{:else}
					<button
						type="button"
						class="button primary"
						disabled={!line.length}
						onclick={() => player.start(line.map((n) => n.midi))}
					>
						<Play size={16} aria-hidden="true" />
						{t().theory.play}
					</button>
				{/if}
				<button
					type="button"
					class="button"
					disabled={!sel.notes.length}
					onclick={() => (sel.notes = sel.notes.slice(0, -1))}
				>
					{text.undo}
				</button>
				<button
					type="button"
					class="button"
					disabled={!sel.notes.length}
					onclick={() => (sel.notes = [])}
				>
					{text.clear}
				</button>
			</div>
		</section>

		{#if story.length}
			<section class="story">
				<h3>{text.explain}</h3>
				<p role="status">{story.join(' ')}</p>
			</section>
		{/if}

		<div class="wide">
			<PianoKeyboard
				from={pianoFrom}
				octaves={3}
				{marks}
				name={(midi: number) =>
					scale.find((d) => pitchClass(d.note) === midi % 12)?.note ?? chromaticName(midi, 'sharp')}
				sounding={line[player.index]?.midi ?? null}
				onpress={playNote}
			/>
		</div>
	{/snippet}

	{#snippet challenge()}
		<Challenge {...text.challenge} check={solved} />
	{/snippet}
</LessonShell>

<style>
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: var(--space-4);
	}

	.toggle[aria-pressed='true'] {
		border-color: var(--color-primary);
		background: var(--color-primary-soft);
		color: var(--color-primary);
	}

	.wide,
	.line {
		width: 100%;
	}

	.line {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-3);
	}

	.line p,
	.story p {
		max-width: 76ch;
		line-height: 1.65;
		color: var(--color-text-secondary);
	}

	.story h3 {
		margin-bottom: var(--space-2);
	}

	ol {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
		gap: var(--space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: grid;
		align-content: start;
		padding: var(--space-3);
		border: 1px dashed var(--color-border-strong);
		border-radius: var(--radius-md);
		font-size: 13px;
		line-height: 1.5;
		color: var(--color-text-secondary);
	}

	li strong {
		font-size: 16px;
		color: var(--color-text);
	}

	/* Chord tones have a solid frame, the notes between them a dashed one. */
	.inside {
		border: 1px solid var(--color-text);
	}

	.sounding {
		outline: 2px solid var(--color-focus);
	}
</style>
