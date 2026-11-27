// Cases for the style tests.
//
// - `pixelSizeInvalid` are inputs that should all give `NaN`.
// - `pixelSizeValid` are `{input, expected}` pairs; compare the exact value, not just "not NaN".

// #region Variables

export const pixelSizeInvalid = [
	// Non-string, non-number

	undefined,
	null,
	true,
	123n,
	Symbol('px'),
	/regex/,
	[],
	{},
	() => {},
	new Date(),
	new Map(),
	new Set(),
	new Number(5),

	// Numbers that are not sizes

	Number.NEGATIVE_INFINITY,
	Number.POSITIVE_INFINITY,
	Number.NaN,

	// Strings with no number

	'',
	'px',
	'abc',
	'abcpx',

	// Other units

	'10em',
	'10rem',
	'10vh',
	'50%',
	'auto',

	// Oddly formatted or invalid pixel strings

	'5.',
	'px10',
	'123PX',
	'123Px',
	'12px34px',
	'12px34',
	'12.px',
	'1e3px',
	'0x10',
	'123 px',
	'9'.repeat(400),
];

export const pixelSizeValid = [
	// Numbers pass through

	{expected: 0, input: 0},
	{expected: 123, input: 123},
	{expected: 123.456, input: 123.456},
	{expected: -10, input: -10},
	{expected: Number.MIN_SAFE_INTEGER, input: Number.MIN_SAFE_INTEGER},
	{expected: Number.MAX_SAFE_INTEGER, input: Number.MAX_SAFE_INTEGER},

	// Pixel strings

	{expected: 0, input: '0px'},
	{expected: 123, input: '123px'},
	{expected: 123.456, input: '123.456px'},
	{expected: -10, input: '-10px'},
	{expected: 5, input: '+5px'},
	{expected: 0.5, input: '.5px'},
	{expected: -0.5, input: '-.5px'},
	{expected: 123, input: ' 123px'},

	{expected: 123.456, input: ' 123.456px'},
	{expected: 123.456, input: '123.456px '},
	{expected: 123.456, input: ' 123.456px '},

	// Unitless strings

	{expected: 0, input: '0'},
	{expected: 123, input: '123'},
	{expected: 123.456, input: '123.456'},
	{expected: -10, input: '-10'},
];

// #endregion
