/** One played note: a column of the tab. */
export interface TabColumn {
	/** Position in the whole run, passed back by `onselect`. */
	index: number;
	/** Index in the tuning (0 = the lowest string). */
	string: number;
	fret: number;
	/** Shown under the staff: a note name or an interval. */
	label: string;
	/** A second row under the label, e.g. the finger. */
	sub?: string;
	/** A new group starts here: drawn after a bar line. */
	groupStart?: boolean;
	ariaLabel: string;
}
