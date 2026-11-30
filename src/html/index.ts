import {isPlainObject} from '@oscarpalmer/atoms/is';
import {SizedMap} from '@oscarpalmer/atoms/sized/map';
import {getString} from '@oscarpalmer/atoms/string';
import type {HtmlOptions, Tagged} from '../models/html.model';
import {sanitizeNodes} from './sanitize';

// #region Functions

/**
 * Clear cache of template elements
 */
function clearHtmlTemplates(): void {
	templates.clear();
}

function createHtml(value: string | HTMLTemplateElement): HTMLBodyElement {
	const body = getParser()
		.parseFromString(getHtml(value), PARSE_TYPE_HTML)
		.documentElement.querySelector(TAG_BODY) as HTMLBodyElement;

	body.normalize();

	sanitizeNodes([body]);

	return body;
}

function createTemplate(
	value: string | HTMLTemplateElement,
	options: Required<HtmlOptions>,
): HTMLTemplateElement {
	const template = document.createElement(TAG_TEMPLATE);

	template.content.append(...createHtml(value).childNodes);

	if (typeof value === 'string' && options.cache) {
		templates.set(value, template);
	}

	return template;
}

function getComment(index: number): string {
	return COMMENT_TEMPLATE.replace(COMMENT_INDEX, String(index));
}

function getHtml(value: string | HTMLTemplateElement): string {
	return `${TEMPORARY_ELEMENT}${typeof value === 'string' ? value : value.innerHTML}${TEMPORARY_ELEMENT}`;
}

function getNodes(value: unknown, options: Required<HtmlOptions>, nodes?: Node[]): Node[] {
	if (typeof value !== 'string' && !(value instanceof HTMLTemplateElement)) {
		return [];
	}

	const template = getTemplate(value, options);

	if (template == null) {
		return [];
	}

	const cloned = [...template.content.cloneNode(true).childNodes];

	if (nodes != null) {
		replaceComments(cloned, nodes);
	}

	return cloned;
}

function getOptions(input?: unknown): Required<HtmlOptions> {
	const options = isPlainObject(input) ? input : {};

	options.cache = typeof options.cache === 'boolean' ? options.cache : true;

	return options as Required<HtmlOptions>;
}

function getParser(): DOMParser {
	parser ??= new DOMParser();

	return parser;
}

function getTagged(strings: TemplateStringsArray, values: unknown[]): Tagged {
	const tagged: Tagged = {
		index: 0,
		nodes: [],
		template: '',
	};

	const stringsLength = strings.length;

	for (let stringIndex = 0; stringIndex < stringsLength; stringIndex += 1) {
		const value = values[stringIndex];

		tagged.template += strings[stringIndex];

		if (value instanceof Node) {
			getTaggedNode(tagged, value);
		} else if (hasNodes(value)) {
			getTaggedNodes(tagged, value);
		} else if (Array.isArray(value)) {
			getTaggedStrings(tagged, value);
		} else {
			tagged.template += getString(value);
		}
	}

	return tagged;
}

function getTaggedNode(tagged: Tagged, value: Node): void {
	tagged.nodes.push(value);

	tagged.template += getComment(tagged.index);

	tagged.index += 1;
}

function getTaggedNodes(tagged: Tagged, value: HTMLCollection | NodeList | Node[]): void {
	const items = [...value];
	const itemsLength = items.length;

	for (let itemIndex = 0; itemIndex < itemsLength; itemIndex += 1) {
		const item = items[itemIndex];

		if (item instanceof Node) {
			tagged.nodes.push(item);

			tagged.template += getComment(tagged.index);

			tagged.index += 1;
		} else {
			tagged.template += getString(item);
		}
	}
}

function getTaggedStrings(tagged: Tagged, value: unknown[]): void {
	const valueLength = value.length;

	for (let valueIndex = 0; valueIndex < valueLength; valueIndex += 1) {
		tagged.template += getString(value[valueIndex]);
	}
}

function getTemplate(
	value: string | HTMLTemplateElement,
	options: Required<HtmlOptions>,
): HTMLTemplateElement | undefined {
	if (value instanceof HTMLTemplateElement) {
		return createTemplate(value, options);
	}

	if (value.trim().length === 0) {
		return;
	}

	let template = templates.get(value);

	if (template != null) {
		return template;
	}

	const element = EXPRESSION_ID.test(value) ? document.querySelector(`#${value}`) : null;

	return createTemplate(element instanceof HTMLTemplateElement ? element : value, options);
}

function hasNodes(value: unknown): value is HTMLCollection | NodeList | Node[] {
	if (value instanceof HTMLCollection || value instanceof NodeList) {
		return true;
	}

	return Array.isArray(value) && value.some(item => item instanceof Node);
}

/**
 * Create nodes from a template string
 *
 * @returns Created nodes
 */
export function html(strings: TemplateStringsArray, ...values: unknown[]): Node[];

/**
 * Create nodes from an _HTML_ string or a template element
 *
 * @param value _HTML_ string or ID for a template element
 * @param options Options for creating nodes
 * @returns Created nodes
 */
export function html(value: string, options?: HtmlOptions): Node[];

/**
 * Create nodes from a template element
 *
 * @param template Template element
 * @param options Options for creating nodes
 * @returns Created nodes
 */
export function html(template: HTMLTemplateElement, options?: HtmlOptions): Node[];

export function html(first: unknown, ...second: unknown[]): Node[] {
	if (isTagged(first)) {
		const tagged = getTagged(first, second);

		return getNodes(tagged.template, getOptions(), tagged.nodes);
	}

	return getNodes(first, getOptions(second[0]));
}

function isTagged(value: unknown): value is TemplateStringsArray {
	return Array.isArray(value) && Array.isArray((value as unknown as TemplateStringsArray).raw);
}

/**
 * Remove cached template element for an _HTML_ string or _ID_
 *
 * @param template _HTML_ string or ID for a template element
 */
function removeHtmlTemplate(template: string): void {
	templates.delete(template);
}

function replaceComments(origin: NodeList | Node[], replacements: Node[]): void {
	const nodes = [...origin];
	const {length} = nodes;

	for (let nodeIndex = 0; nodeIndex < length; nodeIndex += 1) {
		const node = nodes[nodeIndex];

		if (node instanceof Comment) {
			const [, index] = EXPRESSION_COMMENT.exec(node.textContent) ?? [];

			if (index != null) {
				node.replaceWith(replacements[Number(index)]);
			}

			continue;
		}

		if (node.hasChildNodes()) {
			replaceComments(node.childNodes, replacements);
		}
	}
}

/**
 * Sanitize one or more nodes, recursively
 *
 * @param value Node or nodes to sanitize
 * @param options Sanitization options
 * @returns Sanitized nodes
 */
export function sanitize(value: Node | Node[]): Node[] {
	return sanitizeNodes(Array.isArray(value) ? value : [value]);
}

// #endregion

// #region Variables

const COMMENT_INDEX = '<index>';

const COMMENT_TEMPLATE = `<!--toretto.node:${COMMENT_INDEX}-->`;

const EXPRESSION_COMMENT = /^toretto\.node:(\d+)$/;

const EXPRESSION_ID = /^[a-z][\w-]*$/i;

const PARSE_TYPE_HTML = 'text/html';

const TAG_BODY = 'body';

const TAG_TEMPLATE = 'template';

const TEMPORARY_ELEMENT = '<toretto-temporary></toretto-temporary>';

const templates = new SizedMap<string, HTMLTemplateElement>(128);

let parser: DOMParser;

// #endregion

// #region Namespace

export declare namespace html {
	export var clear: typeof clearHtmlTemplates;
	export var remove: typeof removeHtmlTemplate;
}

// #endregion

// #region Initialization

html.clear = clearHtmlTemplates;
html.remove = removeHtmlTemplate;

// #endregion
