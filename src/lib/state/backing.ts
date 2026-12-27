/**
 * Backing track settings: which plan and style the user picked, the volume and the parts that play.
 * Kept in localStorage; anything invalid falls back to its default.
 */
import type { PlanId } from '../theory/backing.ts';
import { BACKING_PARTS, STYLES, type BackingPart, type Style } from '../theory/grooves.ts';

export interface BackingSettings {
	/** '' = the default of whatever is being practised. */
	plan: PlanId | '';
	style: Style;
	/** 0–100. */
	volume: number;
	parts: Record<BackingPart, boolean>;
}

export const BACKING_STORAGE_KEY = 'fretnoesis-backing';

const PLANS: readonly PlanId[] = ['vamp', 'static', 'oneFourFive', 'twoFiveOne', 'pop', 'blues'];

export const defaultBackingSettings = (): BackingSettings => ({
	plan: '',
	style: 'rock',
	volume: 70,
	parts: { guitar: true, bass: true, drums: true }
});

export function parseBackingSettings(raw: string | null): BackingSettings {
	const out = defaultBackingSettings();
	let data: Record<string, unknown> = {};
	try {
		const parsed: unknown = raw ? JSON.parse(raw) : null;
		if (parsed && typeof parsed === 'object') data = parsed as Record<string, unknown>;
	} catch {
		// Not JSON: use the defaults.
	}
	if (PLANS.includes(data.plan as PlanId)) out.plan = data.plan as PlanId;
	if (STYLES.includes(data.style as Style)) out.style = data.style as Style;
	if (typeof data.volume === 'number' && Number.isFinite(data.volume))
		out.volume = Math.min(100, Math.max(0, Math.round(data.volume)));
	const parts = data.parts;
	if (parts && typeof parts === 'object')
		for (const part of BACKING_PARTS)
			if ((parts as Record<string, unknown>)[part] === false) out.parts[part] = false;
	return out;
}
