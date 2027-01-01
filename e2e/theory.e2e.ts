import { expect, test } from '@playwright/test';
import { makeQuiz } from '../src/lib/theory/quiz.ts';
import { STANDARD } from '../src/lib/theory/tuning.ts';

test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => sessionStorage.setItem('fretnoesis-intro', 'seen'));
});

test('the home page and the sidebar lead to the course', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: 'Start with the basics' }).click();
	await expect(page).toHaveURL(/\/theory$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('What You Need to Know');
	const course = page.getByRole('link', { name: /Music Theory Basics/ });
	await expect(course).toHaveAttribute('aria-current', 'page');
	await page.getByRole('link', { name: /Notes & Semitones/ }).click();
	await expect(page).toHaveURL(/\/theory\/notes/);
	await expect(course).toHaveAttribute('aria-current', 'true');
	await expect(page).toHaveTitle('Notes & Semitones · FretNoesis');
	await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
		'content',
		'Notes & Semitones · FretNoesis'
	);
});

test('notes: a key, a fret and the counter move the same two notes', async ({ page }) => {
	await page.goto('/theory/notes?key=E&up=1');
	await expect(page.getByText('E + 1 semitone = F')).toBeVisible();

	const piano = page.getByRole('group', { name: 'Piano keyboard' });
	await piano.getByRole('button', { name: 'B', exact: true }).first().click();
	await expect(page.getByText('B + 1 semitone = C')).toBeVisible();
	await expect(page).toHaveURL(/key=B/);

	await page.getByRole('button', { name: 'Semitones up: one more' }).click();
	await expect(page.getByText('B + 2 semitones = C#')).toBeVisible();
	await page.getByRole('group', { name: 'Note names' }).getByText('Flats').click();
	await expect(page.getByText('B + 2 semitones = Db')).toBeVisible();

	await page.locator('g.note[role="button"][aria-label^="G ("]').first().press('Enter');
	await expect(page.getByText('G + 2 semitones = A')).toBeVisible();
});

test('notes: the arrow keys walk along the piano', async ({ page }) => {
	await page.goto('/theory/notes?key=E');
	// The page has read the URL: it is hydrated.
	await expect(page.getByText('E + 3 semitones = G')).toBeVisible();
	const piano = page.getByRole('group', { name: 'Piano keyboard' });
	await expect(piano.locator('button[tabindex="0"]')).toHaveCount(1);
	await piano.locator('button[tabindex="0"]').focus();
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('Enter');
	await expect(page.getByText('F + 3 semitones = G#')).toBeVisible();
});

test('intervals: dragging a marker and building the fifth solves the exercise', async ({
	page
}) => {
	await page.goto('/theory/intervals');
	await expect(page.getByText('C → E: major third')).toBeVisible();
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByText('Not yet. Try again.')).toBeVisible();

	const ring = page.getByRole('group', { name: 'The twelve notes in a circle' });
	await ring.getByRole('button', { name: 'E', exact: true }).hover();
	await page.mouse.down();
	await ring.getByRole('button', { name: 'G', exact: true }).hover();
	await page.mouse.up();
	await expect(page.getByText('C → G: perfect fifth')).toBeVisible();
	await expect(page).toHaveURL(/up=7/);

	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByText('That’s it!')).toBeVisible();
});

test('intervals: six semitones have two names', async ({ page }) => {
	await page.goto('/theory/intervals?up=6');
	await expect(page.getByText('C → F#: augmented fourth')).toBeVisible();
	await page.getByRole('button', { name: 'Other spelling' }).click();
	await expect(page.getByText('C → Gb: diminished fifth')).toBeVisible();
});

test('scales: the recipe moves to G, plays, and opens on the Scales page', async ({ page }) => {
	await page.goto('/theory/scales');
	await expect(page.getByText('This is C major.')).toBeVisible();
	await page.getByLabel('Tonic').selectOption('G');
	await expect(page.getByText('This is G major.')).toBeVisible();
	await expect(page.locator('g.note[aria-label^="F#,"]')).not.toHaveCount(0);

	await page.getByRole('button', { name: 'Play up' }).click();
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Play up' })).toBeVisible();

	await page.getByRole('link', { name: 'Open in the Scales page' }).click();
	await expect(page).toHaveURL(/\/scales\?key=G/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('G major');
});

test('scales: steps that miss the octave are an experiment', async ({ page }) => {
	await page.goto('/theory/scales?tuning=D2-A2-D3-G3-B3-E4');
	const steps = page.getByRole('group', { name: 'Steps of the scale' });
	await steps
		.first()
		.getByRole('button', { name: /^Step 3:/ })
		.click();
	await expect(page.getByText(/overshoots the octave by 1 semitone/)).toBeVisible();
	await expect(page.getByRole('link', { name: 'Open in the Scales page' })).toHaveCount(0);
	await steps
		.first()
		.getByRole('button', { name: /^Step 4:/ })
		.click();
	await expect(page.getByText('This is C Lydian.')).toBeVisible();
	await expect(page.getByRole('link', { name: 'Open in the Scales page' })).toHaveAttribute(
		'href',
		/scale=lydian.*tuning=D2/
	);

	for (const n of [3, 7])
		await steps
			.last()
			.getByRole('button', { name: new RegExp(`^Step ${n}:`) })
			.click();
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByText('That’s it!')).toBeVisible();
});

/** A repeatable Math.random, here and in the page (which gets it as source). */
function seeded(seed: number) {
	return () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
}

test('the test completes the lesson, and the progress can be reset', async ({ page }) => {
	await page.goto('/theory/scales?key=G');
	await expect(page.getByText('This is G major.')).toBeVisible();
	await page.evaluate(`Math.random = (${seeded.toString()})(42)`);
	const questions = makeQuiz('scales', STANDARD, seeded(42));
	await page.getByRole('button', { name: 'Start the test' }).click();

	for (const [i, q] of questions.entries()) {
		await expect(page.getByText(`Question ${i + 1} of 8`)).toBeVisible();
		const options = page.locator('.quiz .options button');
		// One mistake still passes.
		await options.nth(i === 0 ? (q.answer + 1) % q.options.length : q.answer).click();
		await expect(page.getByText(i === 0 ? /^Not quite/ : 'Right!')).toBeVisible();
		await page.getByRole('button', { name: /^(Next question|See the result)$/ }).click();
	}
	await expect(page.getByText('7 of 8 right')).toBeVisible();
	await expect(page.getByText('Lesson completed', { exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'Practise the missed ones' }).click();
	await expect(page.getByText('Question 1 of 1')).toBeVisible();

	await page.goto('/');
	await expect(page.getByRole('link', { name: 'Continue: Notes & Semitones' })).toBeVisible();
	const course = page.getByRole('link', { name: /1 of 3 lessons completed/ });
	await course.click();
	await page.getByRole('button', { name: 'Reset progress' }).click();
	await page.getByRole('button', { name: 'Cancel' }).click();
	await expect(course).toBeVisible();
	await page.getByRole('button', { name: 'Reset progress' }).click();
	await page.getByRole('button', { name: 'Yes, reset' }).click();
	await expect(page.getByRole('link', { name: /0 of 3 lessons completed/ })).toBeVisible();
	await page.reload();
	await expect(page.getByRole('link', { name: /0 of 3 lessons completed/ })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Reset progress' })).toHaveCount(0);
});
