import { useCallback, useEffect, useState } from 'react';

const BOOKMARKS_STORAGE_KEY = 'wiki_feyli_bookmarks_v1';

function readStoredBookmarks(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  } catch {
    return [];
  }
}

export function useBookmarks() {
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => readStoredBookmarks());

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === BOOKMARKS_STORAGE_KEY) {
        setBookmarkedIds(readStoredBookmarks());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const persist = useCallback((next: string[]) => {
    try {
      window.localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota / private-mode storage errors
    }
  }, []);

  const toggleBookmark = useCallback(
    (articleId: string) => {
      setBookmarkedIds((prev) => {
        const exists = prev.includes(articleId);
        const next = exists ? prev.filter((id) => id !== articleId) : [articleId, ...prev];
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const removeBookmark = useCallback(
    (articleId: string) => {
      setBookmarkedIds((prev) => {
        const next = prev.filter((id) => id !== articleId);
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const clearBookmarks = useCallback(() => {
    setBookmarkedIds([]);
    persist([]);
  }, [persist]);

  const isBookmarked = useCallback(
    (articleId: string) => bookmarkedIds.includes(articleId),
    [bookmarkedIds]
  );

  return {
    bookmarkedIds,
    isBookmarked,
    toggleBookmark,
    removeBookmark,
    clearBookmarks
  };
}
