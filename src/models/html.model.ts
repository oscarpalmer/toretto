// #region Types

export type HtmlOptions = {
	/**
	 * Cache template element for the _HTML_ string? _(defaults to `true`)_
	 */
	cache?: boolean;
};

export type Tagged = {
	index: number;
	nodes: Node[];
	template: string;
};

// #endregion

// #region Variables

export const HTML_COMMENT_HARMFUL: RegExp = /<[/\w]/;

export const HTML_REMOVE_SELECTORS: Set<string> = new Set(['script', 'toretto-temporary']);

// #endregion
