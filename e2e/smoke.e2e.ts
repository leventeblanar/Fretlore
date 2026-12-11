import { expect, test } from '@playwright/test';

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

test('the progressions page walks every degree of A harmonic minor', async ({ page }) => {
	await page.goto('/progressions');
	const tiles = page.getByRole('list', { name: 'A progresszió akkordjai' }).getByRole('button');
	await expect(tiles).toHaveCount(7);
	await expect(tiles.locator('.tile-numeral')).toHaveText([
		'i',
		'ii°',
		'III+',
		'iv',
		'V',
		'VI',
		'vii°'
	]);
	const heading = page.getByRole('heading', { level: 1 });
	await expect(heading).toHaveText(/i\s+Am/);

	// Step through all seven chords and back to the first.
	const symbols = ['Bdim', 'Caug', 'Dm', 'E', 'F', 'G#dim', 'Am'];
	for (const symbol of symbols) {
		await page.getByRole('button', { name: 'Következő akkord' }).click();
		await expect(heading).toContainText(symbol);
	}

	await page.getByRole('group', { name: 'Akkordok mérete' }).getByText('Négyeshangzat').click();
	await expect(page).toHaveURL(/chords=7/);
	await expect(tiles.nth(2)).toContainText('Cmaj7#5');

	await page
		.getByRole('group', { name: 'Progresszió', exact: true })
		.getByText('iiø7 – V7 – i(maj7)')
		.click();
	await expect(tiles).toHaveCount(3);
	await tiles.nth(1).click();
	await expect(page).toHaveURL(/prog=2-5-1&step=2/);
	await expect(heading).toContainText('E7');

	// Playing moves on through the arpeggio and into the next chord.
	await page.getByRole('button', { name: 'Lejátszás' }).click();
	await expect(heading).toContainText('Am(maj7)', { timeout: 10_000 });
	await page.getByRole('button', { name: 'Szünet' }).click();
});
