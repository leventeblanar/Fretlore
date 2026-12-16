<script lang="ts">
	/**
	 * Opening animation, once per browser session. The name is written on the fretboard
	 * in fretted notes (FRET, then NOESIS, each column fading at the pace it lit up),
	 * then shown whole; after a pause the board flies onto the page's own fretboard and
	 * the name onto the sidebar logo, while the app fades in underneath.
	 *
	 * The inline script in src/app.html decides whether it plays (sets html[data-intro]),
	 * so a visitor who has seen it never gets a flash of the overlay before hydration.
	 */
	import { onMount } from 'svelte';
	import { createGeometry } from '#lib/fretboard/geometry.ts';
	import Wood from '#lib/fretboard/layers/Wood.svelte';
	import Inlays from '#lib/fretboard/layers/Inlays.svelte';
	import Frets from '#lib/fretboard/layers/Frets.svelte';
	import Nut from '#lib/fretboard/layers/Nut.svelte';
	import Strings from '#lib/fretboard/layers/Strings.svelte';
	import FretNumbers from '#lib/fretboard/layers/FretNumbers.svelte';
	import { writeWords } from './letters.ts';

	const NAME = 'FretNoesis';
	const STORAGE_KEY = 'fretnoesis-intro';

	// Timing, in ms. A column lights every STEP and each dot stays for LIFE (see @keyframes dot).
	const STEP = 85;
	const LIFE = 12 * STEP;
	const ROW_STAGGER = STEP / 8;
	const START = 450;
	const LETTER_STAGGER = 55;
	const HOLD = 2000;
	const FLIGHT = 950;
	const CROSSFADE = 220;
	const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';

	let phase = $state<'idle' | 'write' | 'name' | 'fly' | 'done'>('idle');
	let frets = $state(24);

	const g = $derived(createGeometry({ frets }));
	const writing = $derived(writeWords(['Fret', 'Noesis'], frets, 4));

	let backdrop = $state<HTMLDivElement>();
	let stage = $state<HTMLDivElement>();
	let board = $state<SVGSVGElement>();
	let name = $state<HTMLParagraphElement>();

	let cancelled = false;
	const hidden: HTMLElement[] = [];

	const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

	const pageBoard = () => document.querySelector<SVGSVGElement>('main svg[data-fretboard]');
	const logoName = () => document.querySelector<HTMLElement>('[data-logo-name]');

	function onScreen(r: DOMRect): boolean {
		return r.width > 0 && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight;
	}

	/** Moves `el` onto `to`: matched by width, centered vertically. */
	function flyTo(el: Element, to: DOMRect): Animation {
		const from = el.getBoundingClientRect();
		const s = to.width / from.width;
		const dx = to.left - from.left;
		const dy = to.top + to.height / 2 - (from.top + (from.height * s) / 2);
		return el.animate(
			[{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${s})` }],
			{ duration: FLIGHT, easing: EASE, fill: 'forwards' }
		);
	}

	function fadeOut(el: Element, duration = FLIGHT): Animation {
		return el.animate([{ opacity: 1 }, { opacity: 0 }], {
			duration,
			easing: EASE,
			fill: 'forwards'
		});
	}

	/** The real element stays invisible while its stand-in flies onto it. */
	function hide(el: HTMLElement | SVGSVGElement) {
		(el as HTMLElement).style.visibility = 'hidden';
		hidden.push(el as HTMLElement);
	}

	function finish() {
		for (const el of hidden.splice(0)) el.style.visibility = '';
		delete document.documentElement.dataset.intro;
		phase = 'done';
	}

	async function fly() {
		if (!backdrop || !stage || !board || !name) return finish();
		phase = 'fly';
		const moves: Animation[] = [fadeOut(backdrop)];

		const target = pageBoard();
		const targetRect = target?.getBoundingClientRect();
		if (target && targetRect && onScreen(targetRect)) {
			hide(target);
			moves.push(flyTo(board, targetRect));
		} else {
			moves.push(fadeOut(board));
		}

		const logo = logoName();
		const logoRect = logo?.getBoundingClientRect();
		if (logo && logoRect && onScreen(logoRect)) {
			hide(logo);
			moves.push(flyTo(name, logoRect));
		} else {
			moves.push(fadeOut(name));
		}

		await Promise.all(moves.map((a) => a.finished));
		// The real board (with its notes) and logo take over; the stand-ins fade off them.
		for (const el of hidden.splice(0)) el.style.visibility = '';
		await fadeOut(stage, CROSSFADE).finished;
		finish();
	}

	/** Click or key during the intro: skip straight to the app. */
	async function skip(event: Event) {
		if (phase !== 'write' && phase !== 'name') return;
		event.preventDefault();
		event.stopPropagation();
		cancelled = true;
		phase = 'fly';
		if (backdrop?.parentElement) await fadeOut(backdrop.parentElement, 300).finished;
		finish();
	}

	onMount(() => {
		if (document.documentElement.dataset.intro !== 'on') {
			phase = 'done';
			return;
		}
		try {
			sessionStorage.setItem(STORAGE_KEY, 'seen');
		} catch {
			// Private mode without storage: the intro simply plays again next time.
		}
		const n = Number(pageBoard()?.dataset.frets);
		if (n === 22 || n === 24) frets = n;
		phase = 'write';

		void (async () => {
			const lastDotGone = START + (writing.steps - 1) * STEP + 5 * ROW_STAGGER + LIFE;
			await sleep(lastDotGone - 150);
			if (cancelled) return;
			phase = 'name';
			await sleep(NAME.length * LETTER_STAGGER + 400 + HOLD);
			if (cancelled) return;
			await fly();
		})();

		return () => {
			cancelled = true;
			for (const el of hidden.splice(0)) el.style.visibility = '';
		};
	});
</script>

<svelte:window onkeydowncapture={skip} />

{#if phase !== 'done'}
	<!-- Decorative: the app underneath is already there for assistive technology. -->
	<div
		class="intro"
		class:flying={phase === 'fly'}
		aria-hidden="true"
		onpointerdown={skip}
		style:--step="{STEP}ms"
		style:--life="{LIFE}ms"
		style:--letter-stagger="{LETTER_STAGGER}ms"
	>
		<div class="backdrop" bind:this={backdrop}></div>
		<div class="stage" bind:this={stage}>
			<p class="name" class:shown={phase === 'name' || phase === 'fly'} bind:this={name}>
				{#each NAME as letter, i (i)}<span style:--i={i}>{letter}</span>{/each}
			</p>
			<svg class="board" viewBox="0 0 {g.width} {g.height}" bind:this={board}>
				<Wood {g} />
				<Inlays {g} />
				<Frets {g} />
				<Nut {g} />
				<Strings {g} />
				<FretNumbers {g} />
				{#if phase !== 'idle'}
					<g>
						{#each writing.dots as d (`${d.string}-${d.fret}-${d.step}`)}
							<g transform="translate({g.noteX(d.fret)} {g.stringY(d.string)})">
								<circle
									class="dot"
									r="17"
									style:animation-delay="{START + d.step * STEP + d.row * ROW_STAGGER}ms"
								/>
							</g>
						{/each}
					</g>
				{/if}
			</svg>
		</div>
	</div>
{/if}

<style>
	.intro {
		display: none;
		position: fixed;
		inset: 0;
		z-index: 100;
		place-items: center;
		cursor: default;
	}

	:global(html[data-intro='on']) {
		overflow: hidden;
	}

	:global(html[data-intro='on']) .intro {
		display: grid;
	}

	.intro.flying {
		pointer-events: none;
	}

	.backdrop {
		position: absolute;
		inset: 0;
		background: var(--color-bg);
	}

	.stage {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: calc(var(--space-8) * 1.5);
		animation: rise 500ms ease-out both;
	}

	.board {
		display: block;
		width: min(88vw, 1280px);
		height: auto;
		transform-origin: 0 0;
	}

	.dot {
		fill: var(--note-root);
		opacity: 0;
		animation: dot var(--life) linear both;
	}

	.name {
		margin: 0;
		font-family: var(--font-ui);
		font-size: clamp(40px, 7vw, 88px);
		font-weight: 500;
		line-height: 1;
		letter-spacing: -0.01em;
		color: var(--color-text);
		white-space: nowrap;
		transform-origin: 0 0;
	}

	.name span {
		display: inline-block;
		opacity: 0;
	}

	.name.shown span {
		animation: letter 420ms ease-out both;
		animation-delay: calc(var(--i) * var(--letter-stagger));
	}

	/* Lights up in about one step, holds, then fades over about three and a half steps. */
	@keyframes dot {
		0% {
			opacity: 0;
			transform: scale(0.4);
		}
		9% {
			opacity: 1;
			transform: scale(1);
		}
		72% {
			opacity: 1;
			transform: scale(1);
		}
		100% {
			opacity: 0;
			transform: scale(0.8);
		}
	}

	@keyframes letter {
		from {
			opacity: 0;
			transform: translateY(0.25em);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(var(--space-3));
		}
		to {
			opacity: 1;
			transform: none;
		}
	}
</style>
