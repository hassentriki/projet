import { useCallback, useEffect, useRef, useState } from 'react';
import type { Paginated } from '../shared';

/** Infinite-scroll helper over the API's page/pageSize pagination. */
export function usePaged<T>(fetchPage: (page: number) => Promise<Paginated<T>>, deps: unknown[]) {
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fetchRef = useRef(fetchPage);
  fetchRef.current = fetchPage;
  const generation = useRef(0);

  const loadPage = useCallback(async (p: number, replace: boolean) => {
    const mine = ++generation.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchRef.current(p);
      if (mine !== generation.current) return;
      setItems((prev) => (replace ? res.items : [...prev, ...res.items]));
      setTotal(res.total);
      setPage(p);
    } catch (e) {
      if (mine === generation.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (mine === generation.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    setItems([]);
    setTotal(0);
    setPage(0);
    loadPage(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps]);

  const loadMore = useCallback(() => {
    if (loading || page === 0 || items.length >= total) return;
    loadPage(page + 1, false);
  }, [loading, page, items.length, total, loadPage]);

  const refresh = useCallback(() => {
    setRefreshing(true);
    loadPage(1, true);
  }, [loadPage]);

  /** Optimistic local edit of one item (e.g. mark alert as read). */
  const patchItem = useCallback((match: (x: T) => boolean, patch: Partial<T>) => {
    setItems((prev) => prev.map((x) => (match(x) ? { ...x, ...patch } : x)));
  }, []);

  return { items, total, loading, refreshing, error, loadMore, refresh, patchItem };
}
