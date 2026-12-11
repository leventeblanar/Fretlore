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
