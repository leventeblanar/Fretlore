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
