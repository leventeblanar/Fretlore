import { expect, test } from '@playwright/test';

// The opening animation covers the page for a few seconds: mark it as already seen.
test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => sessionStorage.setItem('fretnoesis-intro', 'seen'));
});

test('the home page explains the app and links to the scales', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	await page.getByRole('link', { name: 'Start with scales' }).click();
	await expect(page).toHaveURL(/\/scales$/);
});

test('the navigation reaches every section', async ({ page }) => {
	await page.goto('/scales');
	await page.getByRole('link', { name: 'Chords' }).click();
	await expect(page).toHaveURL(/\/chords$/);
	await expect(page.getByRole('link', { name: 'Chords' })).toHaveAttribute('aria-current', 'page');
});

test('the site is in English by default and remembers a switch to Hungarian', async ({ page }) => {
	await page.goto('/scales');
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await expect(page.getByRole('link', { name: 'Scales' })).toBeVisible();

	const languages = page.getByRole('group', { name: 'Language' });
	await languages.getByRole('button', { name: 'Magyar' }).click();
	await expect(page.locator('html')).toHaveAttribute('lang', 'hu');
	await expect(page.getByRole('link', { name: 'Skálák' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Magyar' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);

	await page.reload();
	await expect(page.getByRole('link', { name: 'Skálák' })).toBeVisible();
	await page.getByRole('link', { name: 'Akkordok' }).click();
	await expect(page.getByRole('heading', { name: /Fogások/ })).toBeVisible();

	await page.getByRole('group', { name: 'Nyelv' }).getByRole('button', { name: 'English' }).click();
	await expect(page.getByRole('link', { name: 'Chords' })).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('the fret count can be switched between 24 and 22', async ({ page }) => {
	await page.goto('/scales');
	const board = page.getByRole('group', { name: /Guitar fretboard/ });
	await expect(board).toHaveAttribute('aria-label', /24 frets/);
	await page.getByRole('group', { name: 'Number of frets' }).getByText('22').click();
	await expect(board).toHaveAttribute('aria-label', /22 frets/);
});

test('picking a position greys out every note outside it', async ({ page }) => {
	await page.goto('/scales');
	const notes = page.locator('g.note');
	await expect(page.locator('g.note.out')).toHaveCount(0);
	await page.getByRole('group', { name: 'Position', exact: true }).getByText('Position 1').click();
	// A seven-note scale, 3 notes on each of 6 strings.
	await expect(notes.and(page.locator(':not(.out)'))).toHaveCount(18);
	await expect(page.locator('g.note.out')).not.toHaveCount(0);
});

test('the key and scale pickers update the title and the spelling', async ({ page }) => {
	await page.goto('/scales');
	await page.getByRole('button', { name: /^Key ·/ }).click();
	await page
		.getByRole('group', { name: 'Key (circle of fifths)' })
		.getByText('Db', { exact: true })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Db major');
	await expect(page.getByRole('list', { name: 'Scale degrees' })).toContainText('Gb');
});

test('a shared link restores the view, and changes go back into the URL', async ({ page }) => {
	await page.goto('/scales?key=G&scale=major&sys=caged&pos=E&label=name');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('G major');
	const positions = page.getByRole('group', { name: 'Position', exact: true });
	await expect(positions.locator('label.selected')).toContainText('E shape');
	await positions.getByText('C shape').click();
	await expect(page).toHaveURL(/[?&]pos=C(&|$)/);
});

test('a position near the nut can be shown an octave higher', async ({ page }) => {
	await page.goto('/scales?key=A&scale=major&pos=5');
	const where = page.getByRole('group', { name: 'Position on the neck' });
	await where.getByText('frets 12–17').click();
	await expect(page).toHaveURL(/oct=1/);
	await expect(page.locator('g.note:not(.out)[aria-label*="open string"]')).toHaveCount(0);
});

test('the scales pager steps through the positions along the neck', async ({ page }) => {
	await page.goto('/scales');
	const now = page.locator('.pager-now');
	await expect(now).toContainText('Whole neck');
	await page.getByRole('button', { name: 'Next position' }).click();
	await expect(now).toContainText('1 /');
	await expect(page).toHaveURL(/[?&]pos=/);
	await page.getByRole('button', { name: 'Previous position' }).click();
	await page.getByRole('button', { name: 'Previous position' }).click();
	await expect(page).toHaveURL(/oct=1/);

	await page
		.getByRole('group', { name: /system/i })
		.getByText('CAGED')
		.click();
	await page.getByRole('button', { name: 'Next position' }).click();
	await expect(now).toContainText('shape');
});

test('the chords page offers the open C chord first', async ({ page }) => {
	await page.goto('/chords');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('C');
	const voicings = page.getByRole('group', { name: 'Voicings', exact: true });
	await expect(voicings.locator('label').first()).toContainText('x-3-2-0-1-0');
	await expect(voicings.locator('label.selected')).toContainText('Root position');
});

test('an unplayable chord offers the nearest region that works', async ({ page }) => {
	await page.goto('/chords?q=m7b5&add=9,11&region=3');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cm7b5(9,11)');
	await page.getByRole('button', { name: /Go to/ }).click();
	await expect(
		page.getByRole('group', { name: 'Voicings', exact: true }).locator('label')
	).not.toHaveCount(0);
	await expect(page).not.toHaveURL(/region=3/);
});

test('the string view shows close triads by default, full voicings and the octave on demand', async ({
	page
}) => {
	await page.goto('/chords');
	await page.getByRole('group', { name: 'Find voicings' }).getByText('By string').click();
	await expect(page).toHaveURL(/view=string/);
	await expect(page.getByRole('heading', { name: /bass on the A \(5th\) string/ })).toBeVisible();
	const cards = page.getByRole('group', { name: 'Voicings', exact: true }).locator('label');
	await expect(cards).toHaveCount(3);
	await expect(cards.nth(0)).toContainText('x-3-2-0-x-x');
	await expect(cards.filter({ hasText: '1st inversion' })).toContainText('x-7-5-5-x-x');
	await expect(cards.filter({ hasText: '2nd inversion' })).toContainText('x-10-10-9-x-x');

	const where = page.getByRole('group', { name: 'Voicing on the neck' });
	await where.getByText('frets 12–15').click();
	await expect(page).toHaveURL(/oct=1/);
	await expect(cards.nth(0)).toContainText('x-15-14-12-x-x');

	await page.getByRole('group', { name: 'Voicing type' }).getByText('Full voicing').click();
	await expect(page).toHaveURL(/mode=full/);
	await expect(cards.filter({ hasText: 'Root position' }).first()).toContainText('x-1');
	await expect(cards.filter({ hasText: '2nd inversion' }).first()).toContainText('x-');
});

test('the arpeggio page walks a position step by step, and keeps it in the URL', async ({
	page
}) => {
	// The route's first note, C3 on the low E's 8th fret (MIDI 48), is fetched ahead of play.
	const sample = page.waitForResponse((r) => r.url().endsWith('/sounds/guitar/48.mp3'));
	await page.goto('/arpeggios');
	expect((await sample).status()).toBe(200);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('C');
	const steps = page.getByRole('list', { name: 'Notes of the route in order' }).getByRole('button');
	// From the root (8–12): C E G C E G C E up, then back down.
	await expect(steps).toHaveCount(15);
	await expect(steps.nth(0)).toHaveAttribute('aria-current', 'step');
	await page.getByRole('button', { name: 'Next note' }).click();
	await expect(steps.nth(1)).toHaveAttribute('aria-current', 'step');
	await expect(page.getByText('2 / 15')).toBeVisible();

	// Playing moves on by itself; pausing stops it.
	await page.getByRole('button', { name: 'Play' }).click();
	await expect(page.getByText('3 / 15')).toBeVisible();
	await page.getByRole('button', { name: 'Pause' }).click();

	await page.getByText('From the 3rd').click();
	await expect(page).toHaveURL(/pos=2/);
	await expect(steps.nth(0)).toHaveAttribute('aria-current', 'step');
	await expect(steps.nth(0)).toHaveAccessibleName(/E \(3\), E \(6th\) string, open/);

	await page.getByRole('group', { name: 'Position on the neck' }).getByText('frets 12–16').click();
	await expect(page).toHaveURL(/shift=12/);
	await expect(steps.nth(0)).toHaveAccessibleName(/E \(6th\) string, fret 12/);

	await page.reload();
	await expect(steps.nth(0)).toHaveAccessibleName(/fret 12/);

	// Two-string: three octaves, two notes per string, in two versions.
	await page.getByRole('group', { name: 'Pattern type' }).getByText('Two-string').click();
	await expect(page).toHaveURL(/fam=two-string/);
	await expect(steps).toHaveCount(17);
	await expect(steps.nth(0)).toHaveAccessibleName(/E \(6th\) string, .*finger \d/);
	await page.getByRole('group', { name: 'Version' }).getByText('3–5 on the low string').click();
	await expect(page).toHaveURL(/pos=two-string-2/);

	// Tapping: one string at a time, from any chord tone, without fingers. Switching strings
	// keeps the hand near where it was: from C on the low E's 8th fret to E on the G's 9th.
	await page.getByRole('group', { name: 'Pattern type' }).getByText('Tapping').click();
	await expect(page).toHaveURL(/fam=tapping/);
	await page
		.getByRole('group', { name: 'String', exact: true })
		.getByText('G', { exact: true })
		.click();
	await expect(page).toHaveURL(/pos=tap-s3-i1/);
	await expect(steps.nth(0)).toHaveAccessibleName(/G \(3rd\) string, fret 9$/);
	await expect(steps).toHaveCount(5);
	await page.getByRole('group', { name: 'Start on' }).getByText('1', { exact: true }).click();
	await expect(page).toHaveURL(/pos=tap-s3-i0/);
	await expect(steps.nth(0)).toHaveAccessibleName(/G \(3rd\) string, fret 5$/);
	// C on the A string's 3rd fret and E on its 7th are both two frets away: up the neck wins.
	await page
		.getByRole('group', { name: 'String', exact: true })
		.getByText('A', { exact: true })
		.click();
	await expect(page).toHaveURL(/pos=tap-s1-i1/);
	await expect(steps.nth(0)).toHaveAccessibleName(/A \(5th\) string, fret 7$/);
	await expect(page.getByText('Difficulty')).toHaveCount(0);
});

test('a diminished seventh arpeggio is one shape moved by minor thirds', async ({ page }) => {
	await page.goto('/arpeggios?q=dim7');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cdim7');
	const positions = page.getByRole('group', { name: 'Position', exact: true });
	// The whole neck and the one shape.
	await expect(positions.locator('label')).toHaveCount(2);
	const where = page.getByRole('group', { name: 'Position on the neck' });
	await expect(where.locator('label')).toHaveText([
		'frets 2–6',
		'frets 5–9',
		'frets 8–12',
		'frets 11–15',
		'frets 14–18',
		'frets 17–21',
		'frets 20–24'
	]);
	await where.getByText('frets 11–15').click();
	await expect(page).toHaveURL(/shift=3/);
	const steps = page.getByRole('list', { name: 'Notes of the route in order' }).getByRole('button');
	await expect(steps.nth(0)).toHaveAccessibleName(/Eb \(b3\), E \(6th\) string, fret 11/);
});

test('the pager above the neck steps through the positions along the neck', async ({ page }) => {
	await page.goto('/arpeggios');
	const now = page.locator('.pager-now');
	await expect(now).toContainText('From the root');
	await expect(now).toContainText('frets 8–12');
	await page.getByRole('button', { name: 'Next position' }).click();
	await expect(now).toContainText('From the 3rd');
	await expect(now).toContainText('frets 12–16');
	await expect(page).toHaveURL(/pos=2&shift=12/);
	await page.getByRole('button', { name: 'Previous position' }).click();
	await page.getByRole('button', { name: 'Previous position' }).click();
	await expect(now).toContainText('frets 3–7');

	// The dim triad has a window on every minor-third step, like dim7.
	await page.goto('/arpeggios?q=dim');
	await expect(page.getByRole('group', { name: 'Position', exact: true })).toContainText(
		'From the bb7 fret'
	);
});

test('the chord picker changes root and quality and preserves added tones', async ({ page }) => {
	await page.goto('/chords?add=9');
	await page.getByRole('button', { name: 'Root · C' }).click();
	await page
		.getByRole('group', { name: 'Key (circle of fifths)' })
		.getByText('D', { exact: true })
		.click();
	const trigger = page.getByRole('button', { name: /^Chord type ·/ });
	await trigger.click();
	const panel = page.getByRole('dialog', { name: 'Chord type' });
	await panel.getByRole('button', { name: /Seventh chords/ }).click();
	await panel.getByRole('button', { name: /Minor seventh · b7/ }).click();
	await expect(page.locator('h1')).toHaveText('D(9)');
	await panel.getByRole('button', { name: /Half-diminished/ }).click();
	await expect(page).toHaveURL(/root=D&q=m7b5&add=9/);
	await page.reload();
	await expect(page.locator('h1')).toHaveText('Dm7b5(9)');
	await trigger.click();
	await panel.getByRole('searchbox').fill('7#5sus4');
	await expect(panel.getByRole('status')).toContainText('No matching chord types');
	await page.keyboard.press('Escape');
});

test('the mobile arpeggio picker restores extra types and searches by name', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 812 });
	await page.goto('/arpeggios?q=7%235sus4');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('C7#5sus4');
	const trigger = page.getByRole('button', { name: /^Chord type ·/ });
	await trigger.click();
	const panel = page.getByRole('dialog', { name: 'Chord type' });
	await panel.getByRole('button', { name: /Seventh chords/, pressed: true }).click();
	await panel.getByRole('button', { name: /Suspended/, pressed: true }).click();
	await expect(panel.getByRole('button', { name: /^7#5sus4/, pressed: true })).toBeVisible();
	await panel.getByRole('button', { name: /^M7sus4/ }).click();
	await expect(page.locator('h1')).toHaveText('CM7sus4');
	await trigger.click();
	const search = panel.getByRole('searchbox');
	await search.fill('felszukitett');
	await search.press('Enter');
	await expect(page.locator('h1')).toHaveText('Cm7b5');
	await expect(page).toHaveURL(/q=m7b5/);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('a progression is built from degree blocks, reordered by dragging, and played', async ({
	page
}) => {
	// Tall enough to see the lane and the palette at once: a drag cannot scroll the page here.
	await page.setViewportSize({ width: 1280, height: 1500 });
	await page.goto('/progressions');
	const heading = page.getByRole('heading', { level: 1 });
	await expect(heading).toHaveText('C major');
	await page.goto('/progressions?key=A&scale=harmonic-minor');
	await expect(heading).toHaveText('A harmonic minor');
	const triads = page.getByRole('list', { name: 'Triads' }).getByRole('button');
	const sevenths = page.getByRole('list', { name: 'Four-note chords' }).getByRole('button');
	await expect(triads.locator('.block-numeral')).toHaveText([
		'i',
		'ii°',
		'III+',
		'iv',
		'V',
		'VI',
		'vii°'
	]);
	await expect(sevenths.locator('.block-symbol')).toHaveText([
		'Am(maj7)',
		'Bm7b5',
		'Cmaj7#5',
		'Dm7',
		'E7',
		'Fmaj7',
		'G#dim7'
	]);

	// A click adds to the end; every degree can be added and walked through.
	const lane = page.getByRole('list', { name: 'Chords of the progression' });
	const items = lane.locator('[data-lane-item] .block');
	for (let i = 0; i < 7; i++) await triads.nth(i).click();
	await expect(items).toHaveCount(7);
	await expect(heading).toContainText('G#dim');
	for (const symbol of ['Am', 'Bdim', 'Caug', 'Dm', 'E', 'F', 'G#dim']) {
		await page.getByRole('button', { name: 'Next chord' }).click();
		await expect(heading).toContainText(symbol);
	}
	await page.getByRole('button', { name: 'Clear' }).click();
	await expect(items).toHaveCount(0);

	// ii7 – V7 – i: built by clicking, then i is dragged to the front.
	await sevenths.nth(1).click();
	await sevenths.nth(4).click();
	await triads.nth(0).click();
	// Each chord is set in the position nearest the one before it.
	await expect(page).toHaveURL(/prog=2\.7p\d+-5\.7p\d+-1p\d+&step=3/);
	await items.nth(2).dragTo(items.nth(0), { targetPosition: { x: 5, y: 40 } });
	await expect(items.locator('.block-symbol')).toHaveText(['Am', 'Bm7b5', 'E7']);
	await expect(page).toHaveURL(/prog=1p\d+-2\.7p\d+-5\.7p\d+/);

	// A palette block dragged between two chords lands there.
	await sevenths.nth(3).dragTo(items.nth(2), { targetPosition: { x: 5, y: 40 } });
	await expect(items.locator('.block-symbol')).toHaveText(['Am', 'Bm7b5', 'Dm7', 'E7']);

	await page.getByRole('button', { name: 'Remove chord 2 (Bm7b5)' }).click();
	await expect(items.locator('.block-symbol')).toHaveText(['Am', 'Dm7', 'E7']);

	// A chord in focus sets how it is played: four quarters on the three thinnest strings.
	await items.nth(1).click();
	await expect(heading).toContainText('Dm7');
	const editor = page.getByRole('region', { name: /^Chord 2:/ });
	await page.getByRole('button', { name: 'Top 3' }).click();
	// The strings can be moved across the neck and back.
	await expect(page.getByRole('button', { name: 'One string higher' })).toBeDisabled();
	await page.getByRole('button', { name: 'One string lower' }).click();
	await expect(items.nth(1)).toContainText('strings 2–4');
	await page.getByRole('button', { name: 'One string higher' }).click();
	await expect(items.nth(1)).toContainText('strings 1–3');
	await editor.getByLabel('Note value').selectOption('1/4 triplet');
	await expect(page).toHaveURL(/4\.7n8qts13/);
	await editor.getByLabel('Note value').selectOption('1/4');
	await editor.getByLabel('Number of notes').selectOption('4');
	await editor.getByLabel('Lowest string').selectOption({ index: 3 });
	await expect(items.nth(1)).toContainText('strings 1–4');
	await editor.getByLabel('Lowest string').selectOption({ index: 2 });
	// Every dropdown is on one row.
	const tops = await editor
		.locator('select')
		.evaluateAll((all) => all.map((el) => el.getBoundingClientRect().top));
	expect(tops).toHaveLength(5);
	expect(new Set(tops).size).toBe(1);
	await expect(page).toHaveURL(/prog=1p\d+-4\.7n4qs13p\d+-5\.7p\d+/);
	await expect(items.nth(1)).toContainText('4 × 1/4 · strings 1–3');
	await editor.getByRole('button', { name: 'Apply to all chords' }).click();
	await expect(items.nth(2)).toContainText('4 × 1/4 · strings 1–3');

	// The arrows above the fretboard step along the neck, round from the end to the start.
	const now = page.locator('.pager-now');
	const place = /(\d+) \/ (\d+) · strings 1–3/;
	await expect(now).toContainText(place);
	const found = place.exec((await now.textContent()) ?? '');
	const from = Number(found?.[1]);
	const count = Number(found?.[2]);
	const at = (n: number) => `${((n - 1 + count) % count) + 1} / ${count}`;
	await page.getByRole('button', { name: 'Next position' }).click();
	await expect(now).toContainText(at(from + 1));
	await page.getByRole('button', { name: 'Previous position' }).click();
	await expect(now).toContainText(at(from));
	for (let i = 1; i <= count; i++) {
		await page.getByRole('button', { name: 'Previous position' }).click();
		await expect(now).toContainText(at(from - i + count));
	}

	// Any chord can be picked above the fretboard and moved there.
	const chords = page.getByRole('list', { name: 'Chord to move on the neck' }).getByRole('button');
	await expect(chords).toHaveCount(3);
	await chords.nth(0).click();
	await expect(heading).toContainText('Am');
	const before = (await chords.nth(0).textContent()) ?? '';
	await page.getByRole('button', { name: 'Next position' }).click();
	await expect(chords.nth(0)).not.toHaveText(before);
	await chords.nth(1).click();
	await expect(heading).toContainText('Dm7');

	// Playing goes through the arpeggios and on to the next chord.
	await page.getByRole('button', { name: 'Play' }).click();
	await expect(heading).toContainText('E7', { timeout: 10_000 });
	await page.getByRole('button', { name: 'Pause' }).click();

	// The progression comes back from the URL.
	await page.reload();
	await expect(items.locator('.block-symbol')).toHaveText(['Am', 'Dm7', 'E7']);
});

test('the key and scale of a progression are picked above the fretboard', async ({ page }) => {
	await page.goto('/progressions?prog=1-5.7');
	const heading = page.getByRole('heading', { level: 1 });
	await expect(heading).toContainText('C');
	await page.getByRole('button', { name: /^Key · C/ }).click();
	await page.locator('.keys:popover-open').getByText('A', { exact: true }).click();
	await expect(page).toHaveURL(/key=A/);
	await page.getByRole('button', { name: /^Scale type · / }).click();
	const panel = page.getByRole('dialog', { name: 'Scale type' });
	// Only scales with a chord on every degree are offered.
	await panel.getByRole('searchbox').fill('pentatonic');
	await expect(panel.getByRole('status')).toHaveText('No scales match these filters.');
	await panel.getByRole('searchbox').fill('harmonic minor');
	await panel.getByRole('searchbox').press('Enter');
	await expect(page).toHaveURL(/scale=harmonic-minor/);
	await expect(heading).toContainText('Am');
});

test('a random progression fills bars of the metronome meter and can be undone', async ({
	page
}) => {
	await page.goto('/progressions');
	await page.getByRole('button', { name: /Metronome settings/ }).click();
	const window = page.getByRole('region', { name: 'Metronome' });
	await window.getByText('3/4').click();
	await page.keyboard.press('Escape');

	const triads = page.getByRole('list', { name: 'Triads' }).getByRole('button');
	await triads.nth(5).click();
	const items = page
		.getByRole('list', { name: 'Chords of the progression' })
		.locator('[data-lane-item] .block');
	await expect(items).toHaveCount(1);

	const generator = page.getByRole('region', { name: 'Random progression' });
	await expect(generator).toContainText('3/4 from the metronome');
	for (let i = 0; i < 2; i++)
		await generator.getByRole('button', { name: 'One chord more' }).click();
	await generator.getByRole('button', { name: 'Generate' }).click();
	await expect(items).toHaveCount(6);
	await expect(items.first().locator('.block-numeral')).toHaveText(/^I/);
	// Every chord lasts one 3/4 bar: 3 quarters, 6 eighths, 9 triplets or 12 sixteenths.
	for (const text of await items.locator('.block-run').allTextContents()) {
		expect(text).toMatch(/^(3 × 1\/4|6 × 1\/8|9 × 1\/8 triplet|12 × 1\/16)\b/);
	}

	await generator.getByRole('button', { name: 'Undo' }).click();
	await expect(items).toHaveCount(1);
	await expect(items.first().locator('.block-numeral')).toHaveText('vi');
});

test('a progression is practised as chords, one position further up on every repeat', async ({
	page
}) => {
	await page.goto('/progressions');
	await page.getByRole('button', { name: /^ii7 – V7 – Imaj7/ }).click();
	await page
		.getByRole('group', { name: 'Practise as' })
		.getByText('Chords', { exact: true })
		.click();
	await expect(page).toHaveURL(/prog=2\.7-5\.7-1\.7&mode=chords$/);

	// The whole round is shown at once, as diagrams.
	const chords = page.getByRole('list', { name: 'Chords in this position' }).getByRole('button');
	await expect(chords.locator('svg')).toHaveCount(3);
	await expect(chords.locator('small')).toHaveText(['x-x-0-2-1-1', '3-2-0-0-0-1', 'x-3-2-0-0-0']);
	const now = page.locator('.pager-now');
	await expect(now).toContainText(/Position 1 \/ \d/);

	// The arrows go round the positions, both ways.
	await page.getByRole('button', { name: 'Next position' }).click();
	await expect(now).toContainText('Position 2 /');
	await expect(page).toHaveURL(/round=2/);
	await page.getByRole('button', { name: 'Previous position' }).click();
	await page.getByRole('button', { name: 'Previous position' }).click();
	await expect(now).toContainText(/Position (\d) \/ \1/);

	// The chords can be kept on fewer strings.
	await page.getByRole('button', { name: 'Top 4' }).click();
	await expect(page).toHaveURL(/strings=14/);
	await expect(now).toContainText('Position 1 /');
	for (const id of await chords.locator('small').allTextContents()) expect(id).toMatch(/^x-x-/);

	// Every repeat plays in the next position.
	await page.getByLabel('Tempo', { exact: true }).fill('240');
	await chords.nth(2).click();
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(now).toContainText('Position 2 /', { timeout: 10_000 });
	await expect(now).toContainText('Position 3 /', { timeout: 10_000 });
	await page.getByRole('button', { name: 'Pause', exact: true }).click();

	// It comes back from the URL.
	await page.reload();
	await expect(now).toContainText('Position 3 /');
});

test('the metronome starts with space and remembers its settings', async ({ page }) => {
	await page.goto('/scales');
	const settings = page.getByRole('button', { name: /Metronome settings/ });
	await page.locator('body').press(' ');
	await expect(settings).toHaveClass(/running/);
	await settings.click();
	await page.getByRole('button', { name: /Stop metronome/ }).click();
	await expect(page.getByRole('button', { name: /Start metronome/ })).toBeVisible();
	await expect(settings).not.toHaveClass(/running/);
	const window = page.getByRole('region', { name: 'Metronome' });
	await expect(window).toBeVisible();
	await window.getByLabel('Tempo (BPM)').fill('90');
	await window.getByLabel('Tempo (BPM)').press('Enter');
	await window.getByText('3/4').click();
	await page.keyboard.press('Escape');
	await expect(window).toBeHidden();
	await expect(settings).toContainText('90');

	await page.reload();
	await page.getByRole('button', { name: /Metronome settings/ }).click();
	await expect(window.getByLabel('Tempo (BPM)')).toHaveValue('90');
	await expect(window.getByRole('radio', { name: '3/4' })).toBeChecked();
});

test('the metronome window steps the tempo by one, or by ten when held', async ({ page }) => {
	await page.goto('/scales');
	await page.getByRole('button', { name: /Metronome settings/ }).click();
	const window = page.getByRole('region', { name: 'Metronome' });
	const field = window.getByLabel('Tempo (BPM)');
	await expect(field).toHaveValue('120');
	await window.getByRole('button', { name: /Faster/ }).click();
	await expect(field).toHaveValue('121');

	// Held down, it jumps to the next ten.
	const slower = window.getByRole('button', { name: /Slower/ });
	await slower.hover();
	await page.mouse.down();
	await expect(field).not.toHaveValue('121');
	await page.mouse.up();
	const held = Number(await field.inputValue());
	expect(held % 10).toBe(0);
	expect(held).toBeLessThanOrEqual(120);
	await field.fill('120');
	await field.press('Enter');

	// Dragging the number up raises the tempo.
	const box = (await field.boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 40, { steps: 5 });
	await page.mouse.up();
	await expect(field).toHaveValue('130');
	await page.getByRole('button', { name: 'Close metronome' }).click();
	await expect(window).toBeHidden();
});

test('changing the tempo while the metronome runs changes the beat', async ({ page }) => {
	await page.goto('/scales');
	await page.getByRole('button', { name: /Metronome settings/ }).click();
	const field = page.getByRole('region', { name: 'Metronome' }).getByLabel('Tempo (BPM)');
	await field.fill('60');
	await field.press('Enter');
	await page
		.getByRole('region', { name: 'Metronome' })
		.getByRole('button', { name: /^Start/ })
		.click();
	await field.fill('240');
	await field.press('Enter');
	// Clicks booked before the change may still land: wait them out, then time three beats.
	await page.waitForTimeout(1200);
	const interval = await page.evaluate(
		() =>
			new Promise<number>((resolve) => {
				const dots = document.querySelector('.dots')!;
				const times: number[] = [];
				const observer = new MutationObserver(() => {
					if (!dots.querySelector('span.on')) return;
					times.push(performance.now());
					if (times.length === 4) {
						observer.disconnect();
						resolve((times[3]! - times[0]!) / 3);
					}
				});
				observer.observe(dots, { subtree: true, attributes: true });
			})
	);
	expect(interval).toBeLessThan(500);
});

test.describe('the opening animation', () => {
	test.beforeEach(async ({ page }) => {
		await page.addInitScript(() => sessionStorage.removeItem('fretnoesis-intro'));
	});

	test('plays once, then hands over to the page', async ({ page }) => {
		await page.goto('/scales');
		const intro = page.locator('.intro');
		await expect(intro).toBeVisible();
		await expect(intro).toHaveCount(0, { timeout: 15_000 });
		await expect(page.getByRole('group', { name: /Guitar fretboard/ })).toBeVisible();
	});

	test('a click skips it', async ({ page }) => {
		await page.goto('/scales');
		await page.waitForFunction(() => document.querySelector('.intro circle'));
		await page.mouse.click(10, 10);
		await expect(page.locator('.intro')).toHaveCount(0, { timeout: 2_000 });
	});
});

test('the tuning picker switches to a 7-string neck, shared by the pages and the URL', async ({
	page
}) => {
	await page.goto('/scales');
	const board = page.locator('[data-fretboard]');
	await expect(board).toHaveAttribute('data-strings', '6');

	await page.getByRole('button', { name: /Tuning settings/ }).click();
	await page.getByLabel('Preset').selectOption('seven-standard');
	await expect(board).toHaveAttribute('data-strings', '7');
	await expect(page).toHaveURL(/tuning=B1-E2-A2-D3-G3-B3-E4/);

	// Drop the low B to A: a custom step on one string.
	await page.getByRole('button', { name: 'Tune the low B (7th) string down a semitone' }).click();
	await page.getByRole('button', { name: 'Tune the low A# (7th) string down a semitone' }).click();
	await expect(page).toHaveURL(/tuning=A1-E2/);
	await expect(page.getByLabel('Preset')).toHaveValue('seven-drop-a');

	await page.keyboard.press('Escape');
	await page.getByRole('link', { name: 'Chords' }).click();
	await expect(page.locator('[data-fretboard]')).toHaveAttribute('data-strings', '7');
	await expect(page).toHaveURL(/tuning=A1-E2-A2-D3-G3-B3-E4/);
});

test('blues window, fingering and location survive reload', async ({ page }) => {
	await page.goto('/scales?key=A&scale=minor-blues&sys=window&start=5');
	await expect(page.locator('h1')).toHaveText('A minor blues');
	await expect(page.getByRole('list', { name: 'Scale degrees' })).toContainText('D#');
	await page.getByLabel('Suggested fingering').selectOption('little-shift');
	await page.getByText('Finger', { exact: true }).click();
	await page.getByRole('button', { name: 'Next position' }).click();
	await expect(page).toHaveURL(/start=6&hand=little-shift&label=finger/);
	await page.reload();
	await expect(page.getByLabel('Where on the neck')).toHaveValue('6');
	await expect(page.getByLabel('Suggested fingering')).toHaveValue('little-shift');
	await page.getByRole('button', { name: /^Scale type ·/ }).click();
	await page.getByRole('searchbox').fill('major ninth pentatonic');
	await page.getByRole('searchbox').press('Enter');
	await expect(page.locator('h1')).toHaveText('A major ninth pentatonic');
	await page.getByText('2 notes/string', { exact: true }).click();
	await expect(page.locator('g.note.out')).toHaveCount(0);
});

test('mobile window keeps its hand at the last playable fret', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 800 });
	await page.goto('/scales?sys=window&start=19&hand=index-shift&label=finger');
	const where = page.getByLabel('Where on the neck');
	const hand = page.getByLabel('Suggested fingering');
	await expect(where).toHaveValue('19');
	await page.getByRole('group', { name: 'Number of frets' }).getByText('22').click();
	await expect(where).toHaveValue('17');
	await expect(hand).toHaveValue('index-shift');
	await expect(page).toHaveURL(/start=17&hand=index-shift&label=finger&frets=22/);
	await expect(page.locator('g.note:not(.out)')).not.toHaveCount(0);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
	await hand.selectOption('index');
	await where.selectOption('18');
	await expect(hand.locator('option')).toHaveCount(2);
	await where.selectOption('0');
	await expect(hand.locator('option')).toHaveCount(3);
	await expect(hand.locator('option').filter({ hasText: 'Open position' })).toBeAttached();
});

test('scale practice follows the board, shares tempo and cancels on position change', async ({
	page
}) => {
	await page.addInitScript(() => {
		// The spy forwards the original receiver explicitly with apply below.
		// eslint-disable-next-line @typescript-eslint/unbound-method
		const original = AudioBufferSourceNode.prototype.start;
		AudioBufferSourceNode.prototype.start = function (...args) {
			if (this.buffer) document.documentElement.dataset.lastGuitarBeat = String(args[0]);
			return original.apply(this, args);
		};
	});
	await page.goto('/scales?key=A&scale=minor-blues&sys=window&start=5&exercise=octave');
	const current = page.locator('button[aria-current="step"]');
	const control = (name: string) => page.getByRole('button', { name, exact: true });
	await expect(current).toHaveAccessibleName(/^1\. A, /);
	await expect(page.locator('circle.marker')).toHaveCount(1);
	await control('Next note').click();
	await expect(current).toHaveAccessibleName(/^2\. C, /);
	await control('Back to the start').click();
	await page.getByLabel('Practice tempo').press('End');
	await expect(page.getByLabel('Tempo (BPM)')).toHaveValue('300');
	await page.evaluate(() => delete document.documentElement.dataset.lastGuitarBeat);
	await page.getByLabel('Loop', { exact: true }).check();
	await page.getByRole('button', { name: /Metronome settings/ }).click();
	await page.getByRole('button', { name: /Start metronome/ }).click();
	await page.keyboard.press('Escape');
	await control('Play').click();
	await expect(page.locator('.practice p').last()).not.toContainText(/· 1 \/ 27/);
	await page.getByRole('button', { name: /Metronome settings/ }).click();
	await page.getByRole('button', { name: /Stop metronome/ }).click();
	await page.keyboard.press('Escape');
	await expect(page.locator('html')).toHaveAttribute('data-last-guitar-beat', /^[0-9]/);
	await page.waitForFunction(() =>
		document
			.querySelector('.practice ol button[aria-current=step]')
			?.getAttribute('aria-label')
			?.startsWith('27.')
	);
	await expect(page.locator('.practice p').last()).toContainText('2 / 27');
	await control('Pause').click();
	await control('Play').click();
	await control('Next position').click();
	await expect(control('Play')).toBeVisible();
	await expect(page.locator('.practice p').last()).toContainText('1 / 27');
	await page.getByLabel('Sound', { exact: true }).uncheck();
	await page.getByLabel('Exercise', { exact: true }).selectOption('quads');
	await expect(page.getByLabel('Sound', { exact: true })).not.toBeChecked();
	await expect(page.getByLabel('Loop', { exact: true })).toBeChecked();
	const tab = page.getByRole('list', { name: 'Notes of the exercise in order' });
	await expect(tab.locator('li')).toHaveCount(87);
	await expect(tab.locator('li.group-start')).toHaveCount(21);
	await expect(page).toHaveURL(/exercise=quads/);
	await page.reload();
	await expect(page.getByLabel('Exercise', { exact: true })).toHaveValue('quads');
	await expect(control('Play')).toBeVisible();
});

test('finds scales across languages, filters by chord and restores a shared exercise', async ({
	page
}) => {
	await page.setViewportSize({ width: 375, height: 812 });
	await page.goto('/scales?key=G');
	const trigger = page.getByRole('button', { name: /^Scale type ·/ });
	await trigger.click();
	const search = page.getByRole('searchbox', { name: 'Find a scale' });
	await search.fill('magyar moll');
	await search.press('Enter');
	await expect(trigger).toContainText('Melodic minor #4 b6');
	await trigger.click();
	await search.fill('1 2 3 ♯4 5 6 ♭7');
	await page.getByLabel('Contains chord').selectOption('7');
	await page
		.getByRole('button', { name: /Mixolydian #4 1 2 3/ })
		.first()
		.click();
	await expect(page.locator('circle.chord-tone')).not.toHaveCount(0);
	await page.getByText('Scale details', { exact: true }).click();
	const usage = page.locator('details .usage');
	await expect(usage).toContainText('G7 · G7(#11)');
	await expect(usage).toContainText('Mode 4 of D melodic minor');
	await expect(usage).toContainText('C# (#4) → D (5)');
	await page.getByLabel('Exercise', { exact: true }).selectOption('fourths');
	await expect(page).toHaveURL(/scale=mixolydian-sharp-4.*chord=7&exercise=fourths/);
	await page.reload();
	await trigger.click();
	await expect(page.getByLabel('Contains chord')).toHaveValue('7');
	await expect(page.getByLabel('Exercise', { exact: true })).toHaveValue('fourths');
	await expect(page.locator('circle.marker')).toHaveCount(1);
	await search.fill('no-such-result');
	await expect(page.getByText('No scales match these filters.')).toBeVisible();
	await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
	await page.keyboard.press('Escape');
	await expect(trigger).toContainText('Mixolydian #4');
	await expect(page.locator('circle.chord-tone')).toHaveCount(0);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('full position goes up then changes to the next position going down', async ({ page }) => {
	await page.goto('/scales?pos=1&exercise=octave');
	const alternate = page.getByLabel('Alternate direction across positions');
	const status = page.locator('.practice p').last();
	await expect(status).toContainText('1 / 35');
	await alternate.check();
	await expect(page).toHaveURL(/alternate=1/);
	await page.reload();
	await expect(alternate).toBeChecked();
	await expect(status).toContainText('Ascending · Position 1');
	await page
		.getByRole('list', { name: 'Notes of the exercise in order' })
		.getByRole('button')
		.last()
		.click();
	await page.getByLabel('Practice tempo').press('End');
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(status).toContainText('Descending · Position 2');
	await page.getByRole('button', { name: 'Pause', exact: true }).click();
	await expect(page.locator('.practice ol button[aria-current="step"]')).toHaveCount(1);
	await page.getByRole('button', { name: 'Back to the start' }).click();
	await expect(status).toContainText('Ascending · Position 1');
});

test('scale browser commits only a final choice, restores the branch and supports arrows', async ({
	page
}) => {
	await page.goto('/scales?key=A&pos=1&exercise=octave');
	const trigger = page.getByRole('button', { name: /^Scale type ·/ });
	const panel = page.getByRole('dialog', { name: 'Scale type' });
	const key = page.getByRole('button', { name: /^Key ·/ });
	await expect
		.poll(async () => (await key.boundingBox())?.y)
		.toBe((await trigger.boundingBox())?.y);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await trigger.click();
	await panel.getByRole('button', { name: /Symmetric scales/ }).click();
	await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
	await expect(page).toHaveURL(/pos=1&exercise=octave$/);
	await page.keyboard.press('Escape');
	await expect(panel).toBeHidden();
	await expect(trigger).toBeFocused();
	await trigger.click();
	await panel.getByRole('button', { name: /Symmetric scales/ }).click();
	await page.keyboard.press('ArrowDown');
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('Enter');
	await expect(trigger).toContainText('Half–whole diminished');
	await expect(page).toHaveURL(/scale=half-whole-diminished/);
	await trigger.click();
	await expect(panel.getByRole('button', { name: /8 notes/, pressed: true })).toBeVisible();
	await page
		.locator('header')
		.first()
		.click({ position: { x: 1, y: 1 } });
	await expect(panel).toBeHidden();
});
test('a symmetric scale offers its repeating shapes and says what they share', async ({ page }) => {
	await page.goto('/scales?key=G&scale=half-whole-diminished&pos=8&exercise=turns');
	await expect(page.getByRole('radio', { name: /Shape 2 · b7/ })).toBeChecked();
	await expect(page.getByRole('radio', { name: /Shape 1/ })).toHaveCount(4);
	await expect(page).toHaveURL(/pos=8&exercise=turns$/);
	await page.getByText('Scale details').click();
	await expect(page.getByText(/every 3 frets.*A#, C#, E/)).toBeVisible();
	await page.goto('/scales?key=A&scale=whole-tone');
	await expect(page.getByRole('radio', { name: '2 notes/string' })).toBeChecked();
	await expect(page.getByRole('radio', { name: /^Shape · / })).toHaveCount(6);
});
test('mobile scale browser drills in and back with one visible level', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 812 });
	await page.goto('/scales');
	await page.getByRole('button', { name: /^Scale type ·/ }).click();
	const panel = page.getByRole('dialog', { name: 'Scale type' });
	await panel.getByRole('button', { name: /Pentatonics/ }).click();
	await expect(panel.getByRole('button', { name: /^Pentatonics/ })).not.toBeVisible();
	await panel.getByRole('button', { name: /^Back/ }).click();
	await panel.getByRole('button', { name: /Symmetric scales/ }).click();
	await panel.getByRole('button', { name: /12 notes/ }).click();
	await panel.getByRole('button', { name: /Chromatic/ }).click();
	await expect(page.locator('h1')).toContainText('C chromatic');
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('scale guidance distinguishes improvisation tips from practice chords in Hungarian', async ({
	page
}) => {
	await page.goto('/scales?key=D&scale=dorian');
	await page
		.getByRole('group', { name: 'Language' })
		.getByRole('button', { name: 'Magyar' })
		.click();
	await page.getByText('Skála részletei', { exact: true }).click();
	const tip = page.locator('details .usage');
	await expect(tip).toContainText('Dm7');
	await expect(tip).toContainText('Bluesban próbáld ki D7 fölött');
	await expect(tip).toContainText('B (6) → A (5)');
	await page.goto('/scales?key=A&scale=minor-blues');
	await page.getByText('Skála részletei', { exact: true }).click();
	await expect(tip).toContainText('Gyakorlóakkordok a skála hangjaiból');
	await expect(tip).toContainText('Am7');
});

test('the contact form sends feedback', async ({ page }) => {
	let sent: Record<string, string> = {};
	await page.route('https://api.web3forms.com/submit', async (route) => {
		sent = route.request().postDataJSON() as Record<string, string>;
		await route.fulfill({ json: { success: true } });
	});
	await page.goto('/contact');
	await page.getByLabel('Your email').fill('player@example.com');
	await page.getByLabel('Message').fill('Great app!');
	await page.getByRole('button', { name: 'Send' }).click();
	await expect(page.getByRole('status')).toHaveText(/Thanks/);
	expect(sent).toMatchObject({ email: 'player@example.com', message: 'Great app!' });
});

test('the backing track follows the scale and keeps playing across pages', async ({ page }) => {
	await page.goto('/scales?key=A&scale=dorian');
	const start = page.getByRole('button', { name: /Start backing track/ });
	const stop = page.getByRole('button', { name: /Stop backing track/ });
	await page.getByRole('button', { name: /Metronome settings/ }).click();
	const tempo = page.getByRole('region', { name: 'Metronome' }).getByLabel('Tempo (BPM)');
	await tempo.fill('300');
	await tempo.press('Enter');
	// The board is usable beside the panel; opening the other panel closes it.
	const metronome = page.getByRole('region', { name: 'Metronome' });
	await page.getByRole('heading', { name: 'Practice' }).click();
	await expect(metronome).toBeVisible();

	await page.getByRole('button', { name: /Backing track settings: Am7 – D7/ }).click();
	const panel = page.getByRole('region', { name: 'Backing track' });
	await expect(panel).toBeVisible();
	await expect(metronome).toBeHidden();
	const bars = panel.getByRole('list', { name: 'Bars of the backing track' });
	await expect(bars.getByRole('listitem')).toHaveText(['Am7', 'Am7', 'D7', 'D7']);

	await start.click();
	await expect(bars.locator('[aria-current=step]')).toHaveText('D7');
	// Another plan comes in while it plays.
	await panel.getByLabel('Chords').selectOption('static');
	await expect(bars.locator('[aria-current=step]')).toHaveText('Am7');

	await page.getByRole('link', { name: 'Arpeggios' }).click();
	await expect(page).toHaveURL(/\/arpeggios$/);
	await expect(stop).toBeVisible();
	await expect(bars.locator('[aria-current=step]')).not.toHaveText('Am7');

	// Space belongs to whichever was used last; the settings are remembered.
	await page.locator('body').press(' ');
	await expect(start).toBeVisible();
	await expect(page.getByRole('button', { name: /Metronome settings/ })).not.toHaveClass(/running/);
	await panel.getByLabel('Style').selectOption('Swing');
	await panel.getByLabel('Drums').uncheck();
	await page.reload();
	await page.getByRole('button', { name: /Backing track settings/ }).click();
	await expect(panel.getByLabel('Drums')).not.toBeChecked();
	await expect(panel.getByLabel('Style')).toHaveValue('swing');
});

test('the backing chords open as a progression, and the header fits a phone', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 740 });
	await page.goto('/scales?key=A&scale=dorian');
	await page.getByRole('button', { name: /Backing track settings/ }).click();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
	await page.getByRole('link', { name: 'Open in Progressions' }).click();
	await expect(page).toHaveURL(/\/progressions\?key=A&scale=dorian&prog=/);
	await expect(
		page.getByRole('list', { name: 'Chords of the progression' }).locator('[data-lane-item]')
	).toHaveCount(4);
});

test('the arpeggio route steps in time with the backing track', async ({ page }) => {
	await page.goto('/arpeggios?q=m7');
	await page.getByRole('button', { name: /Backing track settings/ }).click();
	await page.getByRole('button', { name: /Start backing track/ }).click();
	await expect(page.getByRole('button', { name: /Stop backing track/ })).toBeVisible();
	const play = page.getByRole('button', { name: 'Play', exact: true });
	if (!(await play.isVisible())) await page.getByRole('button', { name: /^Position 1/ }).click();
	const current = page.locator('button[aria-current="step"]');
	const first = await current.getAttribute('aria-label');
	await play.click();
	await expect(current).not.toHaveAttribute('aria-label', first!, { timeout: 8_000 });
	await page.getByRole('button', { name: 'Pause', exact: true }).click();
	// Stopping the arpeggio leaves the band playing.
	await expect(page.getByRole('button', { name: /Stop backing track/ })).toBeVisible();
});
