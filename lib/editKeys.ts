// Secret per-listing edit keys, kept in this browser (no login). The database stores only a SHA-256 hash.

const STORE = "marketplace:edit-keys";
const listeners = new Set<() => void>();

function readAll(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

export function newEditKey() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hashEditKey(key: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function getEditKey(listingId: string): string | null {
  return readAll()[listingId] ?? null;
}

export function rememberEditKey(listingId: string, key: string) {
  try {
    localStorage.setItem(STORE, JSON.stringify({ ...readAll(), [listingId]: key }));
  } catch {
    // Storage blocked (e.g. private mode): the private edit link still works.
  }
  listeners.forEach((l) => l());
}

/** For useSyncExternalStore: re-render when a key is saved here or in another tab. */
export function subscribeEditKeys(callback: () => void) {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

/** Saves a key passed as #key=… in the URL, then removes it from the address bar. */
export function captureEditKeyFromUrl(listingId: string) {
  const match = window.location.hash.match(/key=([0-9a-f]{32,128})/i);
  if (!match) return;
  rememberEditKey(listingId, match[1]);
  history.replaceState(null, "", window.location.pathname + window.location.search);
}

export function editLink(listingId: string, key: string) {
  return `${window.location.origin}/listings/${listingId}/edit#key=${key}`;
}
