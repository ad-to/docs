// @ts-check
import { defineEcConfig } from '@astrojs/starlight/expressive-code';

// Code blocks in the adto.app identity, with the same syntax colours as adto.app
// (ad-to/adto apps/web/src/lib/syntax.ts): brand orange for keywords, one hue per role (strings,
// numbers and constants, functions, types, properties and named arguments) and italic comments.
// Each colour meets AA (4.5:1) on the code background: #232323 dark, #f5f5f5 light.
const palette = {
	dark: {
		background: '#232323',
		text: '#ededed',
		comment: '#8f9491',
		punctuation: '#a3a3a3',
		keyword: '#ff7732',
		string: '#a8d98a',
		number: '#c4a5ff',
		fn: '#7cc7ff',
		type: '#ffcf6b',
		property: '#7fd8cf',
	},
	light: {
		background: '#f5f5f5',
		text: '#1f1f1f',
		comment: '#6b6b6b',
		punctuation: '#5c5c5c',
		keyword: '#c2410c',
		string: '#2e7d32',
		number: '#7c3aed',
		fn: '#1d5fbf',
		type: '#a15c00',
		property: '#0e7470',
	},
};

/** @param {'light' | 'dark'} type */
const theme = (type) => {
	const p = palette[type];
	return {
		name: `adto-${type}`,
		type,
		colors: { 'editor.background': p.background, 'editor.foreground': p.text },
		settings: [
			{ settings: { background: p.background, foreground: p.text } },
			{
				scope: ['comment', 'punctuation.definition.comment'],
				settings: { foreground: p.comment, fontStyle: 'italic' },
			},
			{ scope: ['punctuation', 'meta.brace', 'keyword.operator'], settings: { foreground: p.punctuation } },
			{
				scope: [
					'keyword',
					'storage',
					'storage.type',
					'storage.modifier',
					'keyword.control',
					// Word operators (new, as, in) are keywords; symbol operators stay punctuation.
					'keyword.operator.new',
					'keyword.operator.expression',
					'keyword.operator.word',
					'keyword.operator.wordlike',
					'keyword.operator.logical.python',
				],
				settings: { foreground: p.keyword },
			},
			{ scope: ['string', 'punctuation.definition.string'], settings: { foreground: p.string } },
			{
				scope: ['constant.numeric', 'constant.language', 'constant.other'],
				settings: { foreground: p.number },
			},
			{ scope: ['entity.name.function', 'support.function'], settings: { foreground: p.fn } },
			{
				scope: [
					'entity.name.type',
					'entity.name.class',
					'support.class',
					'support.type',
					'entity.other.inherited-class',
				],
				settings: { foreground: p.type },
			},
			{
				scope: [
					'variable.parameter',
					'meta.object-literal.key',
					'support.type.property-name',
					'entity.name.tag',
					'entity.other.attribute-name',
				],
				settings: { foreground: p.property },
			},
		],
	};
};

/**
 * Dart's grammar gives named arguments (`customerId: id`) no scope; give the identifier directly
 * before a `:` the property colour, as TypeScript's object keys get. Only recolours: the text of
 * every line stays the same, which is all Expressive Code allows a transformer to do.
 * @type {import('shiki').ShikiTransformer}
 */
const dartNamedArgs = {
	name: 'adto-dart-named-args',
	tokens(lines) {
		if (this.options.lang !== 'dart') return;
		return lines.map((line) =>
			line.flatMap((token, i) => {
				const next = line[i + 1];
				if (!next?.content.startsWith(':')) return [token];
				const m = token.content.match(/^(.*?)([A-Za-z_]\w*)$/s);
				if (!m || /[;=?]/.test(m[1])) return [token];
				// Only a token still in a theme's plain text colour is recoloured (so `default:`,
				// `case Foo:` and `'$a: $b'` keep their role), and that colour says which theme it is.
				const colour = token.color?.toLowerCase();
				const theme = colour === palette.light.text ? 'light' : colour === palette.dark.text ? 'dark' : null;
				if (!theme) return [token];
				return [...(m[1] ? [{ ...token, content: m[1] }] : []), { ...token, content: m[2], color: palette[theme].property }];
			}),
		);
	},
};

export default defineEcConfig({
	themes: [theme('dark'), theme('light')],
	// The palette is chosen to meet AA (4.5:1); keep Expressive Code from shifting it further.
	minSyntaxHighlightingColorContrast: 4.5,
	shiki: { transformers: [dartNamedArgs] },
	// Shell blocks use the same frame as other code: no terminal title bar.
	defaultProps: {
		overridesByLang: { 'bash,sh,shell,zsh,console,powershell': { frame: 'code' } },
	},
	styleOverrides: {
		borderRadius: '0.75rem',
		borderColor: 'var(--dt-hairline)',
		codeBackground: 'var(--dt-surface)',
		codeFontSize: '0.875rem',
		codeLineHeight: '1.7',
		codePaddingBlock: '1rem',
		uiFontSize: '0.8125rem',
		focusBorder: 'var(--dt-accent-light)',
		frames: {
			frameBoxShadowCssValue: 'none',
			editorBackground: 'var(--dt-surface)',
			editorTabBarBackground: 'var(--dt-surface)',
			editorTabBarBorderColor: 'transparent',
			editorTabBarBorderBottomColor: 'var(--dt-hairline)',
			editorActiveTabBackground: 'transparent',
			editorActiveTabForeground: 'var(--dt-secondary)',
			editorActiveTabBorderColor: 'transparent',
			editorActiveTabIndicatorTopColor: 'transparent',
			editorActiveTabIndicatorBottomColor: 'transparent',
			terminalBackground: 'var(--dt-surface)',
			terminalTitlebarBackground: 'var(--dt-surface)',
			terminalTitlebarForeground: 'var(--dt-secondary)',
			terminalTitlebarBorderBottomColor: 'var(--dt-hairline)',
			terminalTitlebarDotsOpacity: '0',
			inlineButtonForeground: 'var(--dt-secondary)',
			inlineButtonBackground: 'var(--dt-secondary)',
			inlineButtonBorder: 'transparent',
			tooltipSuccessBackground: 'var(--dt-ink)',
			tooltipSuccessForeground: 'var(--dt-page)',
		},
	},
});
