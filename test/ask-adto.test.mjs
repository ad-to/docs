import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ask, buildMessages } from '../src/ask-adto/chat.ts';
import { renderMarkdown } from '../src/ask-adto/markdown.ts';

const FENCE = '```';
const PAGES = new Set(['/', '/api/webhooks/', '/sdk/installation/']);

test('underscores in code and in plain text survive', () => {
	const html = renderMarkdown(
		`Set \`adto_pub_your_sdk_key\`, or adto_pub_your_sdk_key.\n\n${FENCE}dart\nfinal adto = FlutterAdto();\n\nawait adto.initialize(AdtoConfig(\n  apiKey: 'adto_pub_your_sdk_key',\n));\n${FENCE}`,
		PAGES
	);
	assert.equal(html.match(/adto_pub_your_sdk_key/g).length, 3);
	assert.equal(html.match(/<pre>/g).length, 1);
	assert.doesNotMatch(html, /<em>/);
});

test('HTML, script links and images in an answer do nothing', () => {
	const html = renderMarkdown(
		'<img src=x onerror=alert(1)>\n\n[a](javascript:alert(1))\n\n![b](https://example.com/b.png)',
		PAGES
	);
	assert.doesNotMatch(html, /<img|href="javascript/);
});

test('the answer is asked for whole: the stream loses quotes', async (t) => {
	const fetched = t.mock.method(globalThis, 'fetch', async () =>
		Response.json({ choices: [{ message: { content: 'typeof a !== "string"' } }] })
	);
	assert.equal((await ask('q', undefined, new AbortController().signal)).answer, 'typeof a !== "string"');
	assert.equal(JSON.parse(fetched.mock.calls[0].arguments[1].body).stream, undefined);
});

test('a rate limit, an error and an empty answer each reject with their reason', async (t) => {
	const { signal } = new AbortController();
	const replies = [
		[new Response('', { status: 429 }), 'busy'],
		[new Response('', { status: 500 }), 'failed'],
		[Response.json({ choices: [] }), 'failed'],
	];
	for (const [reply, reason] of replies) {
		t.mock.method(globalThis, 'fetch', async () => reply);
		await assert.rejects(ask('q', undefined, signal), { reason });
	}
});

test('a follow-up repeats the question before it, for the search', () => {
	const messages = buildMessages('and in React Native?', {
		question: 'How do I track an event in Flutter?',
		answer: 'x'.repeat(5000),
	});
	assert.deepEqual(
		messages.map((message) => message.role),
		['system', 'user', 'assistant', 'user']
	);
	assert.match(messages.at(-1).content, /^and in React Native\?[^]*track an event in Flutter/);
	assert.equal(messages[2].content.length, 1500);
});

test('a link to a docs page that does not exist becomes plain text', () => {
	for (const href of ['https://docs.adto.app/%D8%A7%D9%84%D8%AA%D8%AD%D9%82%D9%82', '/sdk/unity/', 'https://docs.adto.app/api/']) {
		assert.equal(renderMarkdown(`[Check it](${href})`, PAGES), '<p>Check it</p>');
	}
	assert.equal(renderMarkdown('https://docs.adto.app/nope/', PAGES), '<p>https://docs.adto.app/nope/</p>');
});

test('links to real docs pages and to other sites stay', () => {
	for (const href of [
		'https://docs.adto.app/api/webhooks/',
		'https://docs.adto.app/api/webhooks',
		'https://docs.adto.app',
		'/api/webhooks/#verify',
		'https://adto.app/pricing',
		'mailto:support@adto.app',
	]) {
		assert.match(renderMarkdown(`[Page](${href})`, PAGES), /^<p><a href="[^"]+">Page<\/a><\/p>$/);
	}
});

test('a page linked in the answer is not linked again at its end', () => {
	const page = '[Installation](https://docs.adto.app/sdk/installation/)';
	assert.equal(renderMarkdown(`See ${page}. ${page}`, PAGES).match(/Installation/g).length, 1);
	assert.equal(
		renderMarkdown(`See ${page}.\n\n[Installation](/sdk/installation)`, PAGES),
		renderMarkdown(`See ${page}.`, PAGES)
	);
	assert.equal(renderMarkdown(`Run it.\n\n${page}`, PAGES).match(/<a /g).length, 1);
	assert.equal(renderMarkdown(`See ${page}. Then go back to ${page}`, PAGES).match(/<a /g).length, 2);
});

test('a question in another script is searched in English and answered in its language', async (t) => {
	const replies = ['Language: Arabic\nEnglish: And in React Native?\nWith Expo.\n', 'الجواب'];
	const fetched = t.mock.method(globalThis, 'fetch', async () =>
		Response.json({ choices: [{ message: { content: replies.shift() } }] })
	);
	const question = 'وفي React Native؟';
	const previous = { question: 'كيف أثبت Flutter SDK؟', english: 'How do I install the Flutter SDK?', answer: '…' };
	assert.deepEqual(await ask(question, previous, new AbortController().signal), {
		question,
		english: 'And in React Native?\nWith Expo.',
		answer: 'الجواب',
	});
	const [first, second] = fetched.mock.calls.map((call) => JSON.parse(call.arguments[1].body));
	assert.equal(first.messages.at(-1).content, `<message>${question}</message>`);
	// The search reads the last message alone, so the language is asked for in an earlier turn.
	assert.deepEqual(
		second.messages.slice(1).map(({ role, content }) => [role, content]),
		[
			['user', 'Reply in Arabic from now on.'],
			['user', 'How do I install the Flutter SDK?'],
			['assistant', '…'],
			['user', 'And in React Native?\nWith Expo.\n\n(Previous question: How do I install the Flutter SDK?)'],
		]
	);
	assert.match(second.messages[0].content, /whole reply in Arabic/);
});

test('a translation that cannot be read leaves the question as it was', async (t) => {
	const replies = ['Sorry, no.', 'الجواب'];
	const fetched = t.mock.method(globalThis, 'fetch', async () =>
		Response.json({ choices: [{ message: { content: replies.shift() } }] })
	);
	await ask('شكرا', undefined, new AbortController().signal);
	const { messages } = JSON.parse(fetched.mock.calls[1].arguments[1].body);
	assert.equal(messages.at(-1).content, 'شكرا');
	assert.doesNotMatch(messages[0].content, /undefined/);
});

test('an English question takes one request', async (t) => {
	const fetched = t.mock.method(globalThis, 'fetch', async () =>
		Response.json({ choices: [{ message: { content: 'ok' } }] })
	);
	await ask('Where’s the “API key” — café? 🙂', undefined, new AbortController().signal);
	assert.equal(fetched.mock.callCount(), 1);
});
