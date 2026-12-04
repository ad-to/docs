import { ask, ChatError, type Turn } from './chat';
import { renderMarkdown } from './markdown';
import { load, save } from './store';

const FAILURES = {
	busy: 'Too many questions are coming in right now. Wait a minute, then try again.',
	// Also what a refusal looks like when the browser may not read it, so it does not blame the network.
	failed: 'No answer came back. Try again in a minute, or search the docs.',
};

const panels = new WeakMap<HTMLElement, (focus: boolean) => void>();

export function openPanel(host: HTMLElement, trigger: HTMLButtonElement, focus: boolean) {
	let open = panels.get(host);
	if (!open) panels.set(host, (open = createPanel(host, trigger)));
	open(focus);
}

function createPanel(host: HTMLElement, trigger: HTMLButtonElement) {
	const template = host.querySelector('template')!;
	const pages = new Set(template.dataset.pages!.split(' '));
	host.append(template.content.cloneNode(true));
	const find = <T extends HTMLElement>(selector: string) => host.querySelector<T>(selector)!;
	const dialog = find<HTMLDialogElement>('.ask-panel');
	const log = find('.ask-log');
	const empty = find('.ask-empty');
	const form = find<HTMLFormElement>('.ask-form');
	const field = find<HTMLTextAreaElement>('textarea');
	const send = find<HTMLButtonElement>('.ask-send');
	const stop = find<HTMLButtonElement>('.ask-stop');
	const fresh = find<HTMLButtonElement>('.ask-new');
	const status = find('[role="status"]');
	const wide = matchMedia('(min-width: 50em)');

	let turns: Turn[] = load().turns;
	let running: AbortController | undefined;

	const remember = () => save({ open: dialog.open, turns });

	function open(focus: boolean) {
		if (dialog.open) return;
		// Beside the page on a wide screen; on a phone it covers the page, so it takes the focus too.
		if (wide.matches) dialog.show();
		else dialog.showModal();
		trigger.hidden = true;
		trigger.setAttribute('aria-expanded', 'true');
		// The field's height can only be measured while it is on the screen.
		update();
		log.scrollTop = log.scrollHeight;
		if (focus) field.focus();
		// show() moves the focus into the dialog; a chat that reopens by itself must not take it.
		else if (dialog.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
		remember();
	}

	dialog.addEventListener('close', () => {
		trigger.hidden = false;
		trigger.setAttribute('aria-expanded', 'false');
		trigger.focus();
		remember();
	});
	dialog.addEventListener('keydown', (event) => {
		if (event.key === 'Escape') dialog.close();
	});
	find('.ask-close').addEventListener('click', () => dialog.close());
	// A chat opened for one layout does not fit the other.
	wide.addEventListener('change', () => dialog.open && dialog.close());

	function update() {
		const busy = running !== undefined;
		send.hidden = busy;
		stop.hidden = !busy;
		send.disabled = field.value.trim() === '';
		fresh.hidden = log.childElementCount === 1;
		empty.hidden = log.childElementCount > 1;
		field.style.height = 'auto';
		field.style.height = `${field.scrollHeight}px`;
	}

	function add(className: string, text = '') {
		const element = document.createElement('div');
		element.className = className;
		element.dir = 'auto';
		element.textContent = text;
		log.append(element);
		return element;
	}

	function show(element: HTMLElement, answer: string) {
		element.innerHTML = renderMarkdown(answer, pages);
		for (const link of element.querySelectorAll('a')) {
			if (link.origin !== location.origin && link.protocol !== 'mailto:') {
				link.target = '_blank';
				link.rel = 'noopener';
			}
		}
		for (const block of element.querySelectorAll<HTMLElement>('pre, table')) {
			const frame = document.createElement('div');
			frame.className = block.matches('pre') ? 'ask-code' : 'ask-table';
			block.replaceWith(frame);
			frame.append(block);
			if (block.matches('pre')) block.dir = 'ltr';
		}
	}

	function addCopyButtons(element: HTMLElement) {
		for (const frame of element.querySelectorAll<HTMLElement>('.ask-code')) {
			const button = document.createElement('button');
			button.type = 'button';
			button.textContent = 'Copy';
			button.addEventListener('click', async () => {
				try {
					await navigator.clipboard.writeText(frame.querySelector('pre')!.textContent ?? '');
					button.textContent = 'Copied';
				} catch {
					button.textContent = 'Not copied';
				}
				setTimeout(() => (button.textContent = 'Copy'), 2000);
			});
			frame.append(button);
		}
	}

	async function submit(question: string) {
		if (running) return;
		const run = (running = new AbortController());
		const previous = turns.at(-1);
		const asked = add('ask-question', question);
		const reply = add('ask-answer ask-waiting', 'Searching the docs');
		status.textContent = 'Searching the docs';
		field.value = '';
		update();
		log.scrollTop = log.scrollHeight;

		let turn: Turn | undefined;
		let failure: ChatError | undefined;
		try {
			turn = await ask(question, previous, run.signal);
		} catch (error) {
			if (!run.signal.aborted) failure = error instanceof ChatError ? error : new ChatError('failed');
		}
		// "New chat" was pressed meanwhile: this answer belongs to nothing on the screen.
		if (!reply.isConnected) return;
		running = undefined;

		if (failure) {
			reply.remove();
			const notice = add('ask-failure', FAILURES[failure.reason]);
			const retry = document.createElement('button');
			retry.type = 'button';
			retry.textContent = 'Try again';
			retry.addEventListener('click', () => {
				if (running) return;
				asked.remove();
				notice.remove();
				field.focus();
				submit(question);
			});
			notice.append(retry);
			status.textContent = FAILURES[failure.reason];
			log.scrollTop = log.scrollHeight;
		} else if (turn) {
			reply.classList.remove('ask-waiting');
			show(reply, turn.answer);
			addCopyButtons(reply);
			// A long answer is read from its start: the question moves to the top of the panel.
			log.scrollTop += asked.getBoundingClientRect().top - log.getBoundingClientRect().top - 20;
			turns.push(turn);
			remember();
			status.textContent = 'The answer is ready';
		} else {
			// Stopped: give the question back.
			asked.remove();
			reply.remove();
			if (!field.value) field.value = question;
			status.textContent = 'Stopped';
		}
		update();
	}

	form.addEventListener('submit', (event) => {
		event.preventDefault();
		const question = field.value.trim();
		if (question) submit(question);
	});
	field.addEventListener('input', update);
	field.addEventListener('keydown', (event) => {
		if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
			event.preventDefault();
			form.requestSubmit();
		}
	});
	stop.addEventListener('click', () => {
		running?.abort();
		field.focus();
	});
	fresh.addEventListener('click', () => {
		running?.abort();
		running = undefined;
		turns = [];
		log.replaceChildren(empty);
		status.textContent = '';
		update();
		field.focus();
		remember();
	});
	for (const button of empty.querySelectorAll('button')) {
		button.addEventListener('click', () => {
			field.focus();
			submit(button.textContent!.trim());
		});
	}

	for (const turn of turns) {
		add('ask-question', turn.question);
		const reply = add('ask-answer');
		show(reply, turn.answer);
		addCopyButtons(reply);
	}
	update();
	return open;
}
