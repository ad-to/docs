// Renders an answer. The text comes from a language model, so it is never trusted: micromark's
// defaults escape raw HTML and drop links with unsafe protocols, and images are turned off.
import { micromark } from 'micromark';
import { gfmAutolinkLiteral, gfmAutolinkLiteralHtml } from 'micromark-extension-gfm-autolink-literal';
import { gfmTable, gfmTableHtml } from 'micromark-extension-gfm-table';

export function renderMarkdown(text: string): string {
	return micromark(text, {
		extensions: [gfmTable(), gfmAutolinkLiteral(), { disable: { null: ['labelStartImage'] } }],
		htmlExtensions: [gfmTableHtml(), gfmAutolinkLiteralHtml()],
	});
}
