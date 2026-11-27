import {expect, test} from 'vite-plus/test';
import * as Style from '../src/style';
import {pixelSizeInvalid, pixelSizeValid} from './.fixtures/style.fixture';

test('getPixelSize', () => {
	const invalidLength = pixelSizeInvalid.length;

	for (let index = 0; index < invalidLength; index += 1) {
		const input = pixelSizeInvalid[index];

		expect(Style.getPixelSize(input), `invalid: ${String(input)}`).toBeNaN();
	}

	const validLength = pixelSizeValid.length;

	for (let index = 0; index < validLength; index += 1) {
		const {expected, input} = pixelSizeValid[index];

		expect(Style.getPixelSize(input), `valid: ${String(input)}`).toBe(expected);
	}

	const div = document.createElement('div');

	document.body.append(div);

	div.style.width = '10px';

	expect(Style.getPixelSize(Style.getStyle(div, 'width', true))).toBe(10);

	div.remove();
});

test('getStyle(s) & setStyle(s)', () =>
	new Promise<void>(done => {
		const div = document.createElement('div');

		document.body.append(div);

		div.style.display = 'none';

		Style.setStyle(div, 'color', 'red');

		Style.setStyle(div, '--custom-1', 'customValue');

		Style.setStyles(div, {
			'--custom-2': 'anotherCustomValue',
			backgroundColor: 'green',
			position: 'absolute',
		});

		expect(Style.getStyle(123 as never, 'color')).toBeUndefined();
		expect(Style.getStyles(123 as never, ['color'])).toEqual({});

		setTimeout(() => {
			const names = [
				'--custom-1',
				'--custom-2',
				'color',
				'display',
				'backgroundColor',
				'position',
				123 as never,
				(() => {}) as never,
			] as never;

			expect(Style.getStyles(div, names)).toEqual({
				'--custom-1': 'customValue',
				'--custom-2': 'anotherCustomValue',
				color: 'red',
				display: 'none',
				backgroundColor: 'green',
				position: 'absolute',
			});

			expect(Style.getStyles(div, names, true)).toEqual({
				'--custom-1': 'customValue',
				'--custom-2': 'anotherCustomValue',
				color: 'rgb(255, 0, 0)',
				display: 'none',
				backgroundColor: 'rgb(0, 128, 0)',
				position: 'absolute',
			});

			const computedStyles = Style.getStyles(div, true);
			const uncomputedStyles = Style.getStyles(div);

			expect(computedStyles).toBeInstanceOf(CSSStyleDeclaration);
			expect(uncomputedStyles).toBeInstanceOf(CSSStyleDeclaration);

			expect(computedStyles.color).toBe('rgb(255, 0, 0)');
			expect(uncomputedStyles.color).toBe('red');

			Style.setStyle(div, '--custom-1');
			Style.setStyle(div, 'display');
		}, 125);

		setTimeout(() => {
			expect(Style.getStyle(div, '--custom-1')).toBe('');
			expect(Style.getStyle(div, 'display')).toBe('');

			Style.setStyles(div, {
				'--custom-1': undefined,
				'--custom-2': undefined,
				color: undefined,
				display: undefined,
				backgroundColor: undefined,
				position: undefined,
			});

			expect(div.hasAttribute('style')).toBe(false);

			div.remove();

			done();
		}, 250);
	}));

test('getTextDirection', () => {
	const parent = document.createElement('div');

	document.body.append(parent);

	parent.id = 'parent';

	parent.innerHTML = `<div id="outer" dir="rtl">
	<div id="inner">
		<span id="text" style="direction: ltr">A little bit of text</span>
	</div>
</div>`;

	const parentElement = document.getElementById('parent');
	const outerElement = document.getElementById('outer');
	const innerElement = document.getElementById('inner');
	const textElement = document.getElementById('text');
	const textNode = textElement?.firstChild;

	if (
		parentElement == null ||
		outerElement == null ||
		innerElement == null ||
		textElement == null ||
		textNode == null
	) {
		return;
	}

	expect(Style.getTextDirection(parentElement.ownerDocument)).toBe('ltr');
	expect(Style.getTextDirection(parentElement)).toBe('ltr');
	expect(Style.getTextDirection(outerElement)).toBe('rtl');
	expect(Style.getTextDirection(textElement)).toBe('ltr');
	expect(Style.getTextDirection(innerElement)).toBe('rtl');

	expect(Style.getTextDirection(textNode as never)).toBe('ltr');

	expect(Style.getTextDirection(123 as never)).toBe('ltr');
	expect(Style.getTextDirection()).toBe('ltr');

	parentElement.ownerDocument.documentElement.setAttribute('dir', 'rtl');

	expect(Style.getTextDirection()).toBe('rtl');

	parentElement.ownerDocument.documentElement.style.direction = 'ltr';

	expect(Style.getTextDirection()).toBe('ltr');

	parent.remove();
});

test('toggleStyles', () => {
	const div = document.createElement('div');

	document.body.append(div);

	const toggler = Style.toggleStyles(div, {
		color: 'red',
		backgroundColor: 'green',
		position: 'absolute',
	});

	expect(Style.getStyles(div, ['color', 'backgroundColor', 'position'])).toEqual({
		color: '',
		backgroundColor: '',
		position: '',
	});

	toggler.set();
	toggler.set();

	expect(Style.getStyles(div, ['color', 'backgroundColor', 'position'])).toEqual({
		color: 'red',
		backgroundColor: 'green',
		position: 'absolute',
	});

	toggler.remove();
	toggler.remove();

	expect(Style.getStyles(div, ['color', 'backgroundColor', 'position'])).toEqual({
		color: '',
		backgroundColor: '',
		position: '',
	});

	div.remove();
});
