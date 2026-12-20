/**
 * Metronome settings: tempo, beats per bar (1/4 … 4/4) and volume. They are kept in
 * localStorage, so the metronome comes back as it was left; anything invalid falls back
 * to its default.
 */

export const METERS = [1, 2, 3, 4] as const;
export type Meter = (typeof METERS)[number];

export const MIN_BPM = 30;
export const MAX_BPM = 300;

export interface MetronomeSettings {
	bpm: number;
	/** Quarter notes per bar. */
	beats: Meter;
	/** 0–100. */
	volume: number;
}

export const DEFAULT_SETTINGS: MetronomeSettings = { bpm: 120, beats: 4, volume: 70 };

export const STORAGE_KEY = 'fretlore:metronome';

function clamp(n: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, Math.round(n)));
}

/** A typed-in tempo, rounded and kept within MIN_BPM–MAX_BPM; `fallback` if it is not a number. */
export function clampBpm(value: unknown, fallback = DEFAULT_SETTINGS.bpm): number {
	const n = typeof value === 'string' && value.trim() === '' ? NaN : Number(value);
	return Number.isFinite(n) ? clamp(n, MIN_BPM, MAX_BPM) : fallback;
}

/**
 * One step of the tempo buttons: ±1, or with `coarse` to the next multiple of ten in that
 * direction (123 → 130 up, 120 down), kept within MIN_BPM–MAX_BPM.
 */
export function stepBpm(bpm: number, direction: 1 | -1, coarse = false): number {
	const next = coarse
		? (direction > 0 ? Math.floor(bpm / 10) + 1 : Math.ceil(bpm / 10) - 1) * 10
		: bpm + direction;
	return clamp(next, MIN_BPM, MAX_BPM);
}

export function isMeter(value: unknown): value is Meter {
	return METERS.includes(value as Meter);
}

/** The first beat of the bar is accented; in 1/4 every click is the same. */
export function isAccent(beat: number, beats: Meter): boolean {
	return beats > 1 && beat === 0;
}

export function parseSettings(raw: string | null): MetronomeSettings {
	let data: Record<string, unknown> = {};
	try {
		const parsed: unknown = raw ? JSON.parse(raw) : null;
		if (parsed && typeof parsed === 'object') data = parsed as Record<string, unknown>;
	} catch {
		// Not JSON: use the defaults.
	}
	const { volume } = data;
	return {
		bpm: clampBpm(data.bpm),
		beats: isMeter(data.beats) ? data.beats : DEFAULT_SETTINGS.beats,
		volume:
			typeof volume === 'number' && Number.isFinite(volume)
				? clamp(volume, 0, 100)
				: DEFAULT_SETTINGS.volume
	};
}

export function serializeSettings(settings: MetronomeSettings): string {
	return JSON.stringify(settings);
}
