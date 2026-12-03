// The chat lives in the tab: it follows the reader from page to page and goes with the tab.
import type { Turn } from './chat';

const KEY = 'ask-adto';

interface Saved {
	open: boolean;
	turns: Turn[];
}

export function load(): Saved {
	try {
		const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
		if (saved && Array.isArray(saved.turns)) return saved;
	} catch {
		// Storage is blocked or holds something else: start empty.
	}
	return { open: false, turns: [] };
}

export function save(saved: Saved) {
	try {
		sessionStorage.setItem(KEY, JSON.stringify(saved));
	} catch {
		// Storage is blocked or full: the chat still works on this page.
	}
}

export const hasOpenChat = () => load().open;
