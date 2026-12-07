const KEY = "scalevestx_investor_watchlist_v1";

export function getWatchlistIds(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(arr) ? arr.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function setWatchlistIds(ids: string[]) {
  localStorage.setItem(KEY, JSON.stringify(ids));
}

export function isInWatchlist(id: string): boolean {
  return getWatchlistIds().includes(id);
}

export function toggleWatchlist(id: string): { nowInWatchlist: boolean; ids: string[] } {
  const ids = getWatchlistIds();
  const exists = ids.includes(id);
  const next = exists ? ids.filter((x) => x !== id) : [...ids, id];
  setWatchlistIds(next);
  return { nowInWatchlist: !exists, ids: next };
}

export function clearWatchlist() {
  localStorage.removeItem(KEY);
}
