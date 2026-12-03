import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ask, buildMessages } from '../src/ask-adto/chat.ts';
import { renderMarkdown } from '../src/ask-adto/markdown.ts';

const FENCE = '```';

test('underscores in code and in plain text survive', () => {
	const html = renderMarkdown(
		`Set \`adto_pub_your_sdk_key\`, or adto_pub_your_sdk_key.\n\n${FENCE}dart\nfinal adto = FlutterAdto();\n\nawait adto.initialize(AdtoConfig(\n  apiKey: 'adto_pub_your_sdk_key',\n));\n${FENCE}`
	);
	assert.equal(html.match(/adto_pub_your_sdk_key/g).length, 3);
	assert.equal(html.match(/<pre>/g).length, 1);
	assert.doesNotMatch(html, /<em>/);
});

test('HTML, script links and images in an answer do nothing', () => {
	const html = renderMarkdown(
		'<img src=x onerror=alert(1)>\n\n[a](javascript:alert(1))\n\n![b](https://example.com/b.png)'
	);
	assert.doesNotMatch(html, /<img|href="javascript/);
});

test('the answer is asked for whole: the stream loses quotes', async (t) => {
	const fetched = t.mock.method(globalThis, 'fetch', async () =>
		Response.json({ choices: [{ message: { content: 'typeof a !== "string"' } }] })
	);
	assert.equal(await ask('q', undefined, new AbortController().signal), 'typeof a !== "string"');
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
