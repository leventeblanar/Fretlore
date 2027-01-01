import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => sessionStorage.setItem('fretnoesis-intro', 'seen'));
});

const SOLVED = 'That’s it!';

test('degrees: the third moves with the tonic and the scale', async ({ page }) => {
	await page.goto('/theory/degrees?key=A');
	await expect(page.getByText('Degree 3 from A is C# · mediant')).toBeVisible();
	await page.getByRole('group', { name: 'Scale', exact: true }).getByText('Natural minor').click();
	await expect(page.getByText('Degree 3 from A is C · mediant')).toBeVisible();
	const degrees = page.getByRole('group', { name: 'Degree', exact: true });
	await degrees.getByRole('button', { name: /^7/ }).click();
	await expect(page.getByText('Degree 7 from A is G · subtonic')).toBeVisible();

	await page.getByRole('group', { name: 'Scale', exact: true }).getByText('Major').click();
	await page.getByLabel('Tonic').selectOption('G');
	await degrees.getByRole('button', { name: /^3/ }).click();
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByText(SOLVED)).toBeVisible();
	await expect(page.getByRole('link', { name: 'Open in the Scales page' })).toHaveAttribute(
		'href',
		/\/scales\?key=G/
	);
});

test('triads: a key lowers the third, dragging raises the fifth', async ({ page }) => {
	await page.goto('/theory/triads');
	await expect(page.getByText('C – E – G = C', { exact: true })).toBeVisible();
	const third = page.getByRole('slider', { name: 'Third' });
	await third.press('ArrowLeft');
	await expect(page.getByText('C – Eb – G = Cm')).toBeVisible();
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByText(SOLVED)).toBeVisible();
	await expect(page.getByRole('link', { name: 'Open in the Chords page' })).toHaveAttribute(
		'href',
		/\/chords\?.*m/
	);

	// Minor with a raised fifth has no name of its own here, so there is no link.
	const fifth = page.getByRole('slider', { name: 'Fifth' });
	await fifth.scrollIntoViewIfNeeded();
	const box = (await fifth.boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width / 2 + 70, box.y + box.height / 2, { steps: 4 });
	await page.mouse.up();
	await expect(fifth).toHaveAttribute('aria-valuenow', '8');
	await expect(page.getByText(/no common name/)).toBeVisible();
	await expect(page.getByRole('link', { name: 'Open in the Chords page' })).toHaveCount(0);
});

test('sevenths: one semitone turns Cmaj7 into C7', async ({ page }) => {
	await page.goto('/theory/sevenths');
	await expect(page.getByText('C – E – G – B = Cmaj7')).toBeVisible();
	await expect(page.getByText('(changed)')).toHaveCount(2);
	await page.getByRole('slider', { name: 'Seventh' }).press('ArrowLeft');
	await expect(page.getByText('C – E – G – Bb = C7')).toBeVisible();
	await expect(page.getByText('These two are the same chord.')).toBeVisible();
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByText(SOLVED)).toBeVisible();
});

test('arpeggios: the window moves, the scale appears, and the exercise wants two notes', async ({
	page
}) => {
	await page.goto('/theory/arpeggios?key=G&q=7&fret=2');
	await expect(page.getByText('Frets 2–6')).toBeVisible();
	await page.getByRole('button', { name: 'Next position' }).click();
	await expect(page.getByText('Frets 3–7')).toBeVisible();
	await page.getByRole('group', { name: 'Show' }).getByText('With the scale').click();
	await expect(page.getByText('A scale that fits around it: G Mixolydian')).toBeVisible();
	await page.getByRole('button', { name: 'Note by note' }).click();
	await page.getByRole('button', { name: 'Stop', exact: true }).click();

	const choice = page.getByRole('group', { name: 'Notes to choose from' });
	await choice.getByRole('button', { name: 'B', exact: true }).click();
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByText('Not yet. Try again.')).toBeVisible();
	await choice.getByRole('button', { name: 'F', exact: true }).click();
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByText(SOLVED)).toBeVisible();
});

test('keys: chords go into the slots by dragging and by menu, and open as a progression', async ({
	page
}) => {
	await page.goto('/theory/keys?key=G');
	const chords = page.getByRole('group', { name: 'Chords of the key' });
	await chords.getByRole('button', { name: /^ii/ }).first().click();
	await expect(page.getByText('ii = Am: A – C – E')).toBeVisible();
	// Both ends of the drag have to be on the screen.
	const slot = page.getByRole('group', { name: 'Chord 2' });
	await slot.scrollIntoViewIfNeeded();
	await chords.getByRole('button', { name: /^vi/ }).first().dragTo(slot);
	await expect(page).toHaveURL(/prog=1-6-5-1/);
	await page.getByLabel('Chord 3').last().selectOption('4');
	await expect(page).toHaveURL(/prog=1-6-4-1/);
	await page.getByRole('button', { name: 'Play the progression' }).click();
	await page.getByRole('button', { name: 'Stop', exact: true }).click();

	const choice = page.getByRole('group', { name: 'Chords to choose from' });
	for (const name of ['C', 'F', 'G'])
		await choice.getByRole('button', { name, exact: true }).click();
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByText(SOLVED)).toBeVisible();

	await page.getByRole('link', { name: 'Open in the Progressions page' }).click();
	await expect(page).toHaveURL(/\/progressions\?.*key=G/);
});

test('playground: D F# A C over V7 in G solves the last exercise', async ({ page }) => {
	await page.goto('/theory/playground?key=G&degree=5&sevenths=1');
	await expect(page.getByText('No notes yet.')).toBeVisible();
	// Strings count from 0 = the lowest: D on A5, F# on D4, A on G2, C on B1.
	for (const note of ['D', 'F#', 'A', 'C'])
		await page.locator(`g.note[role="button"][aria-label^="${note} ("]`).first().press('Enter');
	const line = page.getByRole('region', { name: 'Your line' });
	await expect(line.getByRole('listitem')).toHaveCount(4);
	await expect(line.getByText('b7 of the chord')).toBeVisible();
	await expect(page.getByText(/this is an arpeggio/)).toBeVisible();

	await page.goto('/theory/playground?key=G&degree=5&sevenths=1&notes=1.5-2.4-3.2-4.1');
	await expect(line.getByRole('listitem')).toHaveCount(4);
	await page.getByRole('button', { name: 'Check' }).click();
	await expect(page.getByText(SOLVED)).toBeVisible();

	// The same notes over another chord: the roles change, the degrees do not.
	await page.getByRole('group', { name: 'Chord', exact: true }).getByRole('button').first().click();
	await expect(line.getByText('degree 5')).toBeVisible();
	await expect(line.getByText('not a chord tone')).not.toHaveCount(0);

	await page.getByRole('button', { name: 'Start the test' }).click();
	await expect(page.getByText('Question 1 of 12')).toBeVisible();
});

test('every lesson fits a phone and has no errors', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await page.setViewportSize({ width: 390, height: 844 });
	for (const id of ['degrees', 'triads', 'sevenths', 'arpeggios', 'keys', 'playground']) {
		await page.goto(`/theory/${id}`);
		await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth
		);
		expect(overflow, id).toBeLessThanOrEqual(0);
	}
	expect(errors).toEqual([]);
});
