import { describe, expect, it } from 'vitest';
import { advance, nextLesson, parseProgress } from './theory-progress.ts';

describe('theory progress', () => {
	it('drops anything it does not know', () => {
		expect(parseProgress('{"notes":"completed","intervals":"half","magic":"completed"}')).toEqual({
			notes: 'completed'
		});
		for (const raw of [null, 'null', '[', '3']) expect(parseProgress(raw)).toEqual({});
	});

	it('never takes a completed lesson back', () => {
		expect(advance({ notes: 'completed' }, 'notes', 'explored')).toEqual({ notes: 'completed' });
		expect(advance({ notes: 'explored' }, 'notes', 'completed')).toEqual({ notes: 'completed' });
	});

	it('continues with the first lesson left', () => {
		expect(nextLesson({}).id).toBe('notes');
		expect(nextLesson({ notes: 'completed', intervals: 'explored' }).id).toBe('intervals');
	});
});
