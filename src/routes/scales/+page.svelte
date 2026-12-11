<svelte:head><title>Skálák · Fretlore</title></svelte:head>

<section class="hero">
	<h1>A · harmonikus moll</h1>
	<p class="formula">1 2 b3 4 5 b6 7</p>
	<p class="note">Ide kerül a fretboard (v0.1).</p>
</section>

<style>
	.hero h1 {
		font-size: clamp(2rem, 4vw, 3.5rem);
	}

	.formula {
		font-family: var(--font-mono);
		color: var(--accent);
		letter-spacing: 0.3em;
	}

	.note {
		color: var(--text-muted);
	}
</style>
