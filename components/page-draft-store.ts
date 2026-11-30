// Keeps the /new draft (lib/page-draft.ts) in this browser's localStorage, so
// it survives reloads and leaving the site to sign in with Google or an
// emailed link. Falls back to memory when storage is blocked (private modes),
// which still covers everything except leaving the site.

const KEY = "bedside-news:new-page";

let memory: string | null = null;
const listeners = new Set<() => void>();

function read(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return memory;
  }
}

function write(value: string | null): void {
  memory = value;
  try {
    if (value === null) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, value);
  } catch {
    // Storage is blocked or full; the in-memory copy still works on this page.
  }
  for (const listener of listeners) listener();
}

// For useSyncExternalStore. Also hears changes made in other tabs.
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export const PageDraftStore = {
  read,
  write,
  clear: () => write(null),
  subscribe,
} as const;
