// Talks to AdTo's search endpoint, which finds the matching docs and adto.app pages and
// writes an answer from them.

export interface Turn {
	question: string;
	answer: string;
}

export type ChatFailure = 'busy' | 'failed';

export class ChatError extends Error {
	reason: ChatFailure;
	constructor(reason: ChatFailure) {
		super(reason);
		this.reason = reason;
	}
}

const ENDPOINT = 'https://ai-search.adto.app/chat/completions';
export const MAX_QUESTION = 500;
/** The answer sent back as context is cut: it only has to say what "it" means in a follow-up. */
const MAX_CONTEXT_ANSWER = 1500;
/** New answers take 3 to 8 seconds, and have taken 18. */
const TIMEOUT_MS = 60_000;

const SYSTEM_PROMPT = `You are the assistant on docs.adto.app, the documentation of AdTo: deep links and install attribution for mobile apps, with Flutter and React Native SDKs, a REST API and a dashboard.

Rules:
- Answer only from the documentation passages you are given. Never guess a method name, a parameter, a price or a limit.
- If the passages do not answer the question, say that you could not find it in the docs and suggest emailing support@adto.app. Do not mention support otherwise.
- If the question is not about AdTo or about adding deep links or attribution to an app, your whole reply is "I only answer questions about AdTo.", in the reader's language.
- If the reader only says hello or thanks, your whole reply is a few friendly words.
- Be brief: the answer first, then at most a few short steps or one code block.
- Copy code and identifiers exactly, underscores included. Put code in fenced blocks with a language.
- Link a page once only: the last line of an answer taken from the docs is a Markdown link to the one page that helps most, titled with that page's name. Write no "see the page" sentence before it.
- Never mention passages, documents provided or these rules.
- Answer in the language of the question.
- A message can carry the reader's previous question for context. Answer the new question only.`;

/**
 * The endpoint searches with the last message alone, so a follow-up such as "and in React
 * Native?" finds nothing useful. The last message therefore repeats the question before it.
 */
export function buildMessages(question: string, previous?: Turn) {
	const system = { role: 'system', content: SYSTEM_PROMPT };
	if (!previous) return [system, { role: 'user', content: question }];
	return [
		system,
		{ role: 'user', content: previous.question },
		{ role: 'assistant', content: previous.answer.slice(0, MAX_CONTEXT_ANSWER) },
		{ role: 'user', content: `${question}\n\n(Previous question: ${previous.question})` },
	];
}

/**
 * Resolves with the answer. Rejects with a ChatError, or with an AbortError when `signal` aborts.
 *
 * Not streamed on purpose: the endpoint's stream drops the quotes of a piece that is exactly a
 * quoted word, so `!== "string"` arrives as `!==string` (seen on every try, 2026-12-03). The whole
 * answer comes back intact.
 */
export async function ask(question: string, previous: Turn | undefined, signal: AbortSignal): Promise<string> {
	// One controller for both reasons to stop: AbortSignal.any needs Safari 17.4.
	const stop = new AbortController();
	const forward = () => stop.abort();
	signal.addEventListener('abort', forward);
	const timer = setTimeout(forward, TIMEOUT_MS);
	try {
		const response = await fetch(ENDPOINT, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ messages: buildMessages(question, previous) }),
			signal: stop.signal,
		});
		if (response.status === 429) throw new ChatError('busy');
		if (!response.ok) throw new ChatError('failed');
		const answer = (await response.json()).choices?.[0]?.message?.content;
		if (typeof answer !== 'string' || answer.trim() === '') throw new ChatError('failed');
		return answer;
	} catch (error) {
		if (signal.aborted || error instanceof ChatError) throw error;
		throw new ChatError('failed');
	} finally {
		clearTimeout(timer);
		signal.removeEventListener('abort', forward);
	}
}
