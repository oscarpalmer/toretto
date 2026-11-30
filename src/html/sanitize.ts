import {setAttribute} from '../attribute/set.attribute';
import {isAttributeBad, isAttributeInvalidBoolean} from '../internal/attribute';
import {HTML_COMMENT_HARMFUL, HTML_REMOVE_SELECTORS} from '../models/html.model';

// #region Functions

function handleElement(element: Element): boolean {
	const remove = HTML_REMOVE_SELECTORS.has(element.localName);

	if (!remove) {
		sanitizeAttributes(element, [...element.attributes]);
	}

	return remove;
}

/**
 * Is the element clobbered?
 *
 * Thanks, DOMPurify _(https://github.com/cure53/DOMPurify)_
 */
function isClobbered(value: unknown): boolean {
	return (
		value instanceof HTMLFormElement &&
		(typeof value.nodeName !== 'string' ||
			typeof value.textContent !== 'string' ||
			typeof value.removeChild !== 'function' ||
			!(value.attributes instanceof NamedNodeMap) ||
			typeof value.removeAttribute !== 'function' ||
			typeof value.setAttribute !== 'function' ||
			typeof value.namespaceURI !== 'string' ||
			typeof value.insertBefore !== 'function' ||
			typeof value.hasChildNodes !== 'function')
	);
}

export function sanitizeAttributes(element: Element, attributes: Attr[]): void {
	const {length} = attributes;

	for (let index = 0; index < length; index += 1) {
		const {name, value} = attributes[index];

		if (isAttributeBad(name, value, false)) {
			element.removeAttribute(name);
		} else if (isAttributeInvalidBoolean(name, value, false)) {
			setAttribute(element, name, true);
		}
	}
}

export function sanitizeNodes(nodes: Node[] | NodeList): Node[] {
	const actual: Node[] = [];

	const {length} = nodes;

	for (let index = 0; index < length; index += 1) {
		const node = nodes[index];

		let remove = isClobbered(node);

		if (!remove) {
			switch (node.nodeType) {
				case Node.ELEMENT_NODE:
					remove = handleElement(node as Element);
					break;

				case Node.COMMENT_NODE:
					remove = HTML_COMMENT_HARMFUL.test((node as Comment).data);
					break;

				case Node.DOCUMENT_TYPE_NODE:
				case Node.PROCESSING_INSTRUCTION_NODE:
					remove = true;
					break;

				default:
					break;
			}
		}

		if (remove) {
			node.parentNode?.removeChild(node);

			continue;
		}

		if (node.hasChildNodes()) {
			sanitizeNodes([...node.childNodes]);
		}

		actual.push(node);
	}

	return actual;
}

// #endregion
