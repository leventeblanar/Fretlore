export interface Tuning {
	name: string;
	/** Open strings from the lowest: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4']. */
	strings: readonly string[];
}

export const STANDARD: Tuning = {
	name: 'Standard E',
	strings: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4']
};
