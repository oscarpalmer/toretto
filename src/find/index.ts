import type {PlainObject} from '@oscarpalmer/atoms';
import {isEventPosition, isHTMLOrSVGElement} from '../internal/is';
import type {FindResult} from '../models/find.model';
import {
	FIND_QUERY_SELECTOR_ALL,
	FIND_QUERY_SELECTOR_SINGLE,
	FIND_STYLE_HIDDEN,
	FIND_STYLE_IMPORTANT,
	FIND_STYLE_NONE,
	FIND_STYLE_POINTER_EVENTS,
	FIND_SUFFIX_HOVER,
	FIND_TAG_HEAD,
} from '../models/find.model';
import type {EventPosition, Selector} from '../models/index';

// #region Functions

/**
 * Find the first element that matches the tag name
 *
 * @param tagName Tag name of element to find
 * @param context Context to search within _(defaults to `document`)_
 * @returns Found element or `null`
 */
export function findElement<TagName extends keyof HTMLElementTagNameMap>(
	tagName: TagName,
	context?: Selector | null,
): HTMLElementTagNameMap[TagName] | null;

/**
 * Find the first element that matches the selector
 *
 * @param selector Selector to find element for
 * @param context Context to search within _(defaults to `document`)_
 * @returns Found element or `null`
 */
export function findElement(selector: string, context?: Selector | null): Element | null;

export function findElement(selector: string, context?: Selector | null): Element | null {
	return findElementOrElements(selector, context, true) as never;
}

function findElementOrElements(
	selector: Selector,
	context: Selector | null | undefined,
	single: boolean,
): FindResult {
	const callback = single ? FIND_QUERY_SELECTOR_SINGLE : FIND_QUERY_SELECTOR_ALL;

	const contexts =
		context == null
			? [document]
			: (findElementOrElements(context, undefined, false) as Element[]).filter(isContext);

	if (typeof selector === 'string') {
		return findElementOrElementsForSelector(selector, contexts, callback, single);
	}

	let array: unknown[];

	if (Array.isArray(selector)) {
		array = selector;
	} else {
		array = selector instanceof Node ? [selector] : [...selector];
	}

	return findElementOrElementsFromNodes(array, context, contexts);
}

function findElementOrElementsForSelector(
	selector: string,
	contexts: Array<Document | Element>,
	callback: typeof FIND_QUERY_SELECTOR_SINGLE | typeof FIND_QUERY_SELECTOR_ALL,
	single: boolean,
): FindResult {
	const contextsLength = contexts.length;

	const result: Element[] = [];

	for (let contextIndex = 0; contextIndex < contextsLength; contextIndex += 1) {
		const value = (contexts[contextIndex][callback] as (selector: string) => Node | Node[] | null)(
			selector,
		) as Element | Element[] | null;

		if (single) {
			if (value == null) {
				continue;
			}

			return value;
		}

		const elements = value as Element[];
		const elementsLength = elements.length;

		for (let elementIndex = 0; elementIndex < elementsLength; elementIndex += 1) {
			result.push(elements[elementIndex]);
		}
	}

	return single ? null : [...new Set(result)];
}

function findElementOrElementsFromNodes(
	array: unknown[],
	context: unknown,
	contexts: Array<Document | Element>,
): Element | Element[] | null {
	const result = new Set<Element>();

	const nodes = array.filter(node => node instanceof Node);
	const {length} = nodes;

	for (let index = 0; index < length; index += 1) {
		const node = nodes[index];

		let element: Element | undefined;

		if (node instanceof Document) {
			element = node.body;
		} else {
			element = node instanceof Element ? node : undefined;
		}

		if (
			element != null &&
			(context == null ||
				contexts.length === 0 ||
				contexts.some(ctx => ctx === element || ctx.contains(element))) &&
			!result.has(element)
		) {
			result.add(element);
		}
	}

	return [...result];
}

/**
 * Find elements that match the selector
 *
 * @param tagName tagName to find elements for
 * @param context Context to search within _(defaults to `document`)_
 * @returns Found elements
 */
export function findElements(
	tagName: keyof HTMLElementTagNameMap,
	context?: Selector | null,
): HTMLElementTagNameMap[typeof tagName][];

/**
 * Find elements that match the selector
 *
 * @param selector Selector to find elements for
 * @param context Context to search within _(defaults to `document`)_
 * @returns Found elements
 */
export function findElements(selector: Selector, context?: Selector | null): Element[];

export function findElements(selector: Selector, context?: Selector | null): Element[] {
	return findElementOrElements(selector, context, false) as never;
}

/**
 * Get elements from an event position
 *
 * @param position Event position
 * @returns Elements at the event position
 */
export function getElementFromPosition(position: EventPosition): Element[] {
	if (!isEventPosition(position) || typeof document.elementFromPoint !== 'function') {
		return [];
	}

	const {x, y} = position;

	const elements: Element[] = [];
	const events: {value: string; priority: string}[] = [];

	let current: Element | null;

	while (true) {
		current = document.elementFromPoint(x, y);

		if (current == null || elements.includes(current)) {
			break;
		}

		// Elements without inline styles cannot be hidden, so nothing beneath them can be reached
		if (!isHTMLOrSVGElement(current)) {
			break;
		}

		elements.push(current);

		events.push({
			value: current.style.getPropertyValue(FIND_STYLE_POINTER_EVENTS),
			priority: current.style.getPropertyPriority(FIND_STYLE_POINTER_EVENTS),
		});

		current.style.setProperty(FIND_STYLE_POINTER_EVENTS, FIND_STYLE_NONE, FIND_STYLE_IMPORTANT);
	}

	const {length} = elements;

	for (let index = 0; index < length; index += 1) {
		const event = events[index];

		(elements[index] as HTMLElement).style.setProperty(
			FIND_STYLE_POINTER_EVENTS,
			event.value,
			event.priority,
		);
	}

	return elements;
}

/**
 * Get the most specific element under the pointer
 *
 * - Ignores elements with `pointer-events: none` and `visibility: hidden`
 * - _(If `skipIgnore` is `true`, no elements are ignored)_
 *
 * @param skipIgnore Skip ignored elements?
 * @returns Found element or `null`
 */
export function getElementUnderPointer(skipIgnore?: boolean): Element | null {
	const elements = [...document.querySelectorAll(FIND_SUFFIX_HOVER)];
	const {length} = elements;

	for (let index = length - 1; index >= 0; index -= 1) {
		const element = elements[index];

		if (element.tagName === FIND_TAG_HEAD) {
			continue;
		}

		const style = getComputedStyle(element);

		if (
			skipIgnore === true ||
			(style.pointerEvents !== FIND_STYLE_NONE && style.visibility !== FIND_STYLE_HIDDEN)
		) {
			return element;
		}
	}

	return null;
}

function isContext(value: unknown): boolean {
	return (
		typeof (value as PlainObject)?.querySelector === 'function' &&
		typeof (value as PlainObject)?.querySelectorAll === 'function'
	);
}

// #endregion

// #region Exports

export {findAncestor, findRelatives, getDistance} from './relative';
export {findElement as $, findElements as $$};

// #endregion
