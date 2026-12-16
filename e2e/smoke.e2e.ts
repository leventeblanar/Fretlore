import { expect, test } from '@playwright/test';

// The opening animation covers the page for a few seconds: mark it as already seen.
test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => sessionStorage.setItem('fretnoesis-intro', 'seen'));
});

test('the home page redirects to the scales page', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveURL(/\/scales$/);
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('the navigation reaches every section', async ({ page }) => {
	await page.goto('/scales');
	await page.getByRole('link', { name: 'Akkordok' }).click();
	await expect(page).toHaveURL(/\/chords$/);
	await expect(page.getByRole('link', { name: 'Akkordok' })).toHaveAttribute(
		'aria-current',
		'page'
	);
});

test('the fret count can be switched between 24 and 22', async ({ page }) => {
	await page.goto('/scales');
	const board = page.getByRole('group', { name: /Gitár fogólap/ });
	await expect(board).toHaveAttribute('aria-label', /24 bund/);
	await page.getByRole('group', { name: 'Bundok száma' }).getByText('22').click();
	await expect(board).toHaveAttribute('aria-label', /22 bund/);
});

test('picking a position greys out every note outside it', async ({ page }) => {
	await page.goto('/scales');
	const notes = page.locator('g.note');
	await expect(page.locator('g.note.out')).toHaveCount(0);
	await page.getByRole('group', { name: 'Fekvés' }).getByText('1. fekvés').click();
	// A seven-note scale, 3 notes on each of 6 strings.
	await expect(notes.and(page.locator(':not(.out)'))).toHaveCount(18);
	await expect(page.locator('g.note.out')).not.toHaveCount(0);
});

test('the key and scale pickers update the title and the spelling', async ({ page }) => {
	await page.goto('/scales');
	await page.getByLabel('Skálatípus').selectOption('major');
	await page
		.getByRole('group', { name: 'Hangnem (kvintkör)' })
		.getByText('Db', { exact: true })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Db dúr');
	await expect(page.getByRole('list', { name: 'Skálafokok' })).toContainText('Gb');
});

test('a shared link restores the view, and changes go back into the URL', async ({ page }) => {
	await page.goto('/scales?key=G&scale=major&sys=caged&pos=E&label=name');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('G dúr');
	const positions = page.getByRole('group', { name: 'Fekvés', exact: true });
	await expect(positions.locator('label.selected')).toContainText('E forma');
	await positions.getByText('C forma').click();
	await expect(page).toHaveURL(/[?&]pos=C(&|$)/);
});

test('a position near the nut can be shown an octave higher', async ({ page }) => {
	await page.goto('/scales?key=A&scale=major&pos=5');
	const where = page.getByRole('group', { name: 'A fekvés helye a nyakon' });
	await where.getByText('12–17. bund').click();
	await expect(page).toHaveURL(/oct=1/);
	await expect(page.locator('g.note:not(.out)[aria-label*="üres húr"]')).toHaveCount(0);
});

test('the chords page offers the open C chord first', async ({ page }) => {
	await page.goto('/chords');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('C');
	const voicings = page.getByRole('group', { name: 'Fogások', exact: true });
	await expect(voicings.locator('label').first()).toContainText('x-3-2-0-1-0');
	await expect(voicings.locator('label.selected')).toContainText('Alaphelyzet');
});

test('an unplayable chord offers the nearest region that works', async ({ page }) => {
	await page.goto('/chords?q=m7b5&add=9,11&region=3');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cm7b5(9,11)');
	await page.getByRole('button', { name: /Ugrás ide/ }).click();
	await expect(
		page.getByRole('group', { name: 'Fogások', exact: true }).locator('label')
	).not.toHaveCount(0);
	await expect(page).not.toHaveURL(/region=3/);
});

test('the string view shows close triads by default, full voicings and the octave on demand', async ({
	page
}) => {
	await page.goto('/chords');
	await page.getByRole('group', { name: 'Fogások keresése' }).getByText('Húr szerint').click();
	await expect(page).toHaveURL(/view=string/);
	await expect(page.getByRole('heading', { name: /basszus az A \(5\.\) húron/ })).toBeVisible();
	const cards = page.getByRole('group', { name: 'Fogások', exact: true }).locator('label');
	await expect(cards).toHaveCount(3);
	await expect(cards.nth(0)).toContainText('x-3-2-0-x-x');
	await expect(cards.filter({ hasText: 'Terc fordítás' })).toContainText('x-7-5-5-x-x');
	await expect(cards.filter({ hasText: 'Kvint fordítás' })).toContainText('x-10-10-9-x-x');

	const where = page.getByRole('group', { name: 'A fogás helye a nyakon' });
	await where.getByText('12–15. bund').click();
	await expect(page).toHaveURL(/oct=1/);
	await expect(cards.nth(0)).toContainText('x-15-14-12-x-x');

	await page.getByRole('group', { name: 'Fogás típusa' }).getByText('Teljes fordítás').click();
	await expect(page).toHaveURL(/mode=full/);
	await expect(cards.filter({ hasText: 'Alaphelyzet' }).first()).toContainText('x-1');
	await expect(cards.filter({ hasText: 'Kvint fordítás' }).first()).toContainText('x-');
});

test('the arpeggio page walks a position step by step, and keeps it in the URL', async ({
	page
}) => {
	// The route's first note, C3 on the low E's 8th fret (MIDI 48), is fetched ahead of play.
	const sample = page.waitForResponse((r) => r.url().endsWith('/sounds/guitar/48.mp3'));
	await page.goto('/arpeggios');
	expect((await sample).status()).toBe(200);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('C');
	// The variant editor only exists on the dev server.
	await expect(page.getByText('Saját változatok')).toHaveCount(0);
	const steps = page
		.getByRole('list', { name: 'A bejárás hangjai sorrendben' })
		.getByRole('button');
	// From the root (8–12): C E G C E G C E up, then back down.
	await expect(steps).toHaveCount(15);
	await expect(steps.nth(0)).toHaveAttribute('aria-current', 'step');
	await page.getByRole('button', { name: 'Következő hang' }).click();
	await expect(steps.nth(1)).toHaveAttribute('aria-current', 'step');
	await expect(page.getByText('2 / 15')).toBeVisible();

	// Playing moves on by itself; pausing stops it.
	await page.getByRole('button', { name: 'Lejátszás' }).click();
	await expect(page.getByText('3 / 15')).toBeVisible();
	await page.getByRole('button', { name: 'Szünet' }).click();

	await page.getByText('Tercről').click();
	await expect(page).toHaveURL(/pos=2/);
	await expect(steps.nth(0)).toHaveAttribute('aria-current', 'step');
	await expect(steps.nth(0)).toHaveAccessibleName(/E \(3\), E \(6\.\) húr, üres/);

	await page
		.getByRole('group', { name: 'A fekvés helye a nyakon' })
		.getByText('12–16. bund')
		.click();
	await expect(page).toHaveURL(/oct=1/);
	await expect(steps.nth(0)).toHaveAccessibleName(/E \(6\.\) húr, 12\. bund/);

	await page.reload();
	await expect(steps.nth(0)).toHaveAccessibleName(/12\. bund/);
});

test('a progression is built from degree blocks, reordered by dragging, and played', async ({
	page
}) => {
	// Tall enough to see the lane and the palette at once: a drag cannot scroll the page here.
	await page.setViewportSize({ width: 1280, height: 1100 });
	await page.goto('/progressions');
	const heading = page.getByRole('heading', { level: 1 });
	await expect(heading).toHaveText('A harmonikus moll');
	const triads = page.getByRole('list', { name: 'Hármashangzatok' }).getByRole('button');
	const sevenths = page.getByRole('list', { name: 'Négyeshangzatok' }).getByRole('button');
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
	const lane = page.getByRole('list', { name: 'A progresszió akkordjai' });
	const items = lane.locator('[data-lane-item] .block');
	for (let i = 0; i < 7; i++) await triads.nth(i).click();
	await expect(items).toHaveCount(7);
	await expect(heading).toContainText('G#dim');
	for (const symbol of ['Am', 'Bdim', 'Caug', 'Dm', 'E', 'F', 'G#dim']) {
		await page.getByRole('button', { name: 'Következő akkord' }).click();
		await expect(heading).toContainText(symbol);
	}
	await page.getByRole('button', { name: 'Ürítés' }).click();
	await expect(items).toHaveCount(0);

	// ii7 – V7 – i: built by clicking, then i is dragged to the front.
	await sevenths.nth(1).click();
	await sevenths.nth(4).click();
	await triads.nth(0).click();
	await expect(page).toHaveURL(/prog=2\.7-5\.7-1&step=3/);
	await items.nth(2).dragTo(items.nth(0), { targetPosition: { x: 5, y: 40 } });
	await expect(items.locator('.block-symbol')).toHaveText(['Am', 'Bm7b5', 'E7']);
	await expect(page).toHaveURL(/prog=1-2\.7-5\.7/);

	// A palette block dragged between two chords lands there.
	await sevenths.nth(3).dragTo(items.nth(2), { targetPosition: { x: 5, y: 40 } });
	await expect(items.locator('.block-symbol')).toHaveText(['Am', 'Bm7b5', 'Dm7', 'E7']);

	await page.getByRole('button', { name: '2. akkord (Bm7b5) törlése' }).click();
	await expect(items.locator('.block-symbol')).toHaveText(['Am', 'Dm7', 'E7']);

	// Playing goes through the arpeggios and on to the next chord.
	await items.nth(1).click();
	await expect(heading).toContainText('Dm7');
	await page.getByRole('button', { name: 'Lejátszás' }).click();
	await expect(heading).toContainText('E7', { timeout: 10_000 });
	await page.getByRole('button', { name: 'Szünet' }).click();

	// The progression comes back from the URL.
	await page.reload();
	await expect(items.locator('.block-symbol')).toHaveText(['Am', 'Dm7', 'E7']);
});

test('the metronome starts with space and remembers its settings', async ({ page }) => {
	await page.goto('/scales');
	const play = page.getByRole('button', { name: /Metronóm indítása/ });
	await play.click();
	await expect(page.getByRole('button', { name: /Metronóm megállítása/ })).toBeVisible();
	await page.locator('body').press(' ');
	await expect(play).toBeVisible();

	await page.getByLabel('Tempó (BPM)').fill('90');
	await page.getByLabel('Tempó (BPM)').press('Enter');
	await page.getByLabel('Ütemmutató').selectOption('3');
	await page.reload();
	await expect(page.getByLabel('Tempó (BPM)')).toHaveValue('90');
	await expect(page.getByLabel('Ütemmutató')).toHaveValue('3');
});

test('changing the tempo while the metronome runs changes the beat', async ({ page }) => {
	await page.goto('/scales');
	await page.getByLabel('Tempó (BPM)').fill('60');
	await page.getByLabel('Tempó (BPM)').press('Enter');
	await page.getByRole('button', { name: /Metronóm indítása/ }).click();
	await page.getByLabel('Tempó (BPM)').fill('240');
	await page.getByLabel('Tempó (BPM)').press('Enter');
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
		await expect(page.getByRole('group', { name: /Gitár fogólap/ })).toBeVisible();
	});

	test('a click skips it', async ({ page }) => {
		await page.goto('/scales');
		await page.waitForFunction(() => document.querySelector('.intro circle'));
		await page.mouse.click(10, 10);
		await expect(page.locator('.intro')).toHaveCount(0, { timeout: 2_000 });
	});
});
