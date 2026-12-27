// Progressions offers only PROGRESSION_SCALES from this tree. Membership uses the stable URL scale ids.
export const quickScales = [
	'major',
	'aeolian',
	'major pentatonic',
	'minor pentatonic',
	'minor blues'
];
export const scaleTree = [
	{
		id: 'foundations',
		branches: [
			{ id: 'core', scales: ['major', 'aeolian', 'harmonic minor', 'melodic minor'] },
			{ id: 'modes', scales: ['dorian', 'phrygian', 'lydian', 'mixolydian', 'locrian'] }
		]
	},
	{
		id: 'pentas',
		branches: [
			{
				id: 'sixNine',
				scales: [
					'major pentatonic',
					'major 6 b9 pentatonic',
					'major b6 9 pentatonic',
					'major b6 b9 pentatonic',
					'minor 6 9 pentatonic',
					'minor 6 b9 pentatonic',
					'minor b6 9 pentatonic',
					'minor b6 b9 pentatonic',
					'6 9 sus 4 pentatonic'
				]
			},
			{
				id: 'eleven',
				scales: [
					'minor pentatonic',
					'minor 7 11 b5 pentatonic',
					'minor 7 sharp 11 pentatonic',
					'minor natural 7 11 pentatonic',
					'minor natural 7 sharp 11 pentatonic',
					'7 11 pentatonic',
					'7 sharp 11 pentatonic',
					'7 11 b5 pentatonic',
					'maj7 11 pentatonic',
					'maj7 sharp 11 pentatonic'
				]
			},
			{
				id: 'dominantNine',
				scales: [
					'dominant ninth pentatonic',
					'9 sus 4 pentatonic',
					'9 b5 pentatonic',
					'7 b5 b9 pentatonic',
					'7 b5 b9 sus 4 pentatonic',
					'7 b5 sharp 9 pentatonic',
					'9 sharp 5 pentatonic',
					'7 sharp 5 b9 pentatonic',
					'7 sharp 5 sharp 9 pentatonic',
					'7 b9 pentatonic',
					'7 sharp 9 pentatonic',
					'7 b9 sus 4 pentatonic'
				]
			},
			{
				id: 'minorMajorNine',
				scales: [
					'major ninth pentatonic',
					'm9 pentatonic',
					'm9 b5 pentatonic',
					'm9 natural 7 pentatonic',
					'm9 natural 7 b5 pentatonic',
					'maj9 b5 pentatonic',
					'maj9 sharp 5 pentatonic'
				]
			},
			{
				id: 'sevenSix',
				scales: [
					'dominant 7 6 pentatonic',
					'7 6 b5 pentatonic',
					'minor 7 6 pentatonic',
					'minor 7 6 b5 pentatonic',
					'maj7 6 pentatonic'
				]
			}
		]
	},
	{
		id: 'expanded',
		branches: [
			{
				id: 'blues',
				scales: ['minor blues', '7 sharp 9 11 hexatonic', 'minor 6 9 add sharp 5 hexatonic']
			},
			{
				id: 'sixEleven',
				scales: [
					'6 9 11 hexatonic',
					'm6 9 11 hexatonic',
					'dominant 11 hexatonic',
					'9 sharp 11 hexatonic',
					'minor 11 hexatonic',
					'maj9 sharp 11 hexatonic'
				]
			},
			{
				id: 'nineSix',
				scales: ['dominant 9 6 hexatonic', 'minor 9 6 hexatonic', 'maj9 6 hexatonic']
			},
			{ id: 'added', scales: ['minor 7 11 add sharp 4 add 7', 'major 6 9 add sharp 2 add sharp 5'] }
		]
	},
	{
		id: 'bright',
		branches: [
			{
				id: 'majorFlat',
				scales: [
					'major b2',
					'major b2 b5',
					'major b2 sharp 5',
					'major b2 b6',
					'major b2 sharp 6',
					'major b2 b3 b4'
				]
			},
			{
				id: 'majorSharp',
				scales: ['major sharp 2', 'major sharp 2 b5', 'major sharp 2 sharp 5', 'major sharp 2 b6']
			},
			{
				id: 'majorOther',
				scales: [
					'major b3 b4',
					'major b5',
					'major b5 b6',
					'major sharp 5',
					'major sharp 5 sharp 6',
					'major b6',
					'major sharp 6'
				]
			},
			{
				id: 'lydianFlat',
				scales: [
					'lydian b2',
					'lydian b2 sharp 5',
					'lydian b2 b6',
					'lydian b2 sharp 6',
					'lydian b2 sharp 5 sharp 6'
				]
			},
			{
				id: 'lydianSharp',
				scales: [
					'lydian sharp 2',
					'lydian sharp 2 sharp 5',
					'lydian sharp 2 b6',
					'lydian sharp 2 sharp 6'
				]
			},
			{
				id: 'lydianOther',
				scales: ['lydian sharp 5', 'lydian sharp 5 sharp 6', 'lydian b6', 'lydian sharp 6']
			}
		]
	},
	{
		id: 'dominants',
		branches: [
			{
				id: 'flatTwo',
				scales: [
					'phrygian dominant',
					'mixolydian b2',
					'mixolydian b2 sharp 4',
					'mixolydian b2 b5',
					'mixolydian b2 sharp 5',
					'mixolydian b2 sharp 4 b6',
					'mixolydian b2 b3 b4'
				]
			},
			{
				id: 'sharpTwo',
				scales: [
					'mixolydian sharp 2',
					'mixolydian sharp 2 sharp 4',
					'mixolydian sharp 2 b5',
					'mixolydian sharp 2 sharp 5',
					'mixolydian sharp 2 b6'
				]
			},
			{
				id: 'fourth',
				scales: [
					'mixolydian b3 b4',
					'mixolydian b3 b4 b6',
					'mixolydian sharp 4',
					'mixolydian sharp 4 sharp 5',
					'mixolydian sharp 4 b6'
				]
			},
			{
				id: 'fifthSixth',
				scales: ['mixolydian b5', 'mixolydian b5 b6', 'mixolydian sharp 5', 'mixolydian b6']
			}
		]
	},
	{
		id: 'minors',
		branches: [
			{
				id: 'dorian',
				scales: [
					'dorian b2',
					'dorian b2 sharp 4',
					'dorian b2 sharp 5',
					'dorian sharp 4',
					'dorian sharp 4 sharp 5',
					'dorian b5',
					'dorian sharp 5'
				]
			},
			{
				id: 'aeolian',
				scales: [
					'aeolian sharp 4',
					'phrygian b4',
					'phrygian b4 natural 7',
					'phrygian sharp 4',
					'phrygian sharp 4 natural 7'
				]
			},
			{
				id: 'melodic',
				scales: [
					'melodic minor b2',
					'melodic minor b2 sharp 4',
					'melodic minor sharp 4',
					'melodic minor sharp 4 sharp 5',
					'melodic minor sharp 4 b6',
					'melodic minor sharp 4 sharp 6',
					'melodic minor b5',
					'melodic minor sharp 6'
				]
			}
		]
	},
	{
		id: 'locrians',
		branches: [
			{
				id: 'perfect',
				scales: [
					'locrian natural 2',
					'locrian natural 7',
					'locrian natural 6',
					'locrian natural 6 natural 7',
					'locrian bb7'
				]
			},
			{
				id: 'lowered',
				scales: [
					'locrian natural 2 b4',
					'locrian natural 2 b4 natural 6',
					'locrian b4',
					'locrian b4 natural 6',
					'locrian b4 natural 7',
					'locrian b4 bb7'
				]
			}
		]
	},
	{
		id: 'symmetry',
		branches: [
			{ id: 'six', scales: ['whole tone', 'augmented'] },
			{ id: 'eight', scales: ['half whole diminished', 'whole half diminished'] },
			{ id: 'twelve', scales: ['chromatic'] }
		]
	}
] as const;
