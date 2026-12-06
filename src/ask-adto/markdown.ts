// Renders an answer. The text comes from a language model, so it is never trusted: micromark's
// defaults escape raw HTML and drop links with unsafe protocols, and images are turned off.
import { micromark } from 'micromark';
import { gfmAutolinkLiteral, gfmAutolinkLiteralHtml } from 'micromark-extension-gfm-autolink-literal';
import { gfmTable, gfmTableHtml } from 'micromark-extension-gfm-table';

const SITE = 'https://docs.adto.app';
const LINK = /<a href="([^"]*)"[^>]*>([^]*?)<\/a>/g;
/** A link that ends the answer and is no part of a sentence. */
const LAST_LINK = /(<p>|[.!?؟]\s)\s*<a href="([^"]*)"[^>]*>[^<]*<\/a>\.?<\/p>$/;

/** The page a link opens, the same with or without the host, the last slash and the #section. */
function target(href: string) {
	try {
		const url = new URL(href, SITE);
		return { origin: url.origin, path: url.pathname.replace(/\/?$/, '/') };
	} catch {
		return { origin: SITE, path: '' };
	}
}

/** `pages` holds the path of every docs page. The model makes some up; those links become plain text. */
export function renderMarkdown(text: string, pages: ReadonlySet<string>): string {
	const html = micromark(text, {
		extensions: [gfmTable(), gfmAutolinkLiteral(), { disable: { null: ['labelStartImage'] } }],
		htmlExtensions: [gfmTableHtml(), gfmAutolinkLiteralHtml()],
	}).replace(LINK, (link, href, label) => {
		const { origin, path } = target(href);
		return origin === SITE && !pages.has(path) ? label : link;
	});
	return dropRepeatedLink(html);
}

/** An answer ends with a link to its page, sometimes one that its text already has. */
function dropRepeatedLink(html: string) {
	const last = html.match(LAST_LINK);
	if (!last) return html;
	const before = html.slice(0, last.index) + last[1].trimEnd();
	const same = (href: string) => JSON.stringify(target(href)) === JSON.stringify(target(last[2]));
	if (![...before.matchAll(LINK)].some((link) => same(link[1]))) return html;
	return `${before}</p>`.replace(/\s*<p><\/p>$/, '');
}
