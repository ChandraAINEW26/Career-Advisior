import { useCallback, useEffect, useRef, useState } from 'react';
import { errMsg } from '@/services/api';

/** Minimal data-fetching hook: loading / error / refetch with stale-request protection. */
export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[] = [], opts: { enabled?: boolean } = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(opts.enabled !== false);
  const seq = useRef(0);
  const run = useCallback(async (silent = false) => {
    const id = ++seq.current;
    if (!silent) setLoading(true);
    setError(null);
    try { const r = await fetcher(); if (id === seq.current) setData(r); }
    catch (e) { if (id === seq.current) setError(errMsg(e)); }
    finally { if (id === seq.current) setLoading(false); }
  }, deps);  
  useEffect(() => { if (opts.enabled !== false) void run(); }, [run, opts.enabled]);
  return { data, error, loading, refetch: () => run(true), reload: () => run(false), setData };
}
export function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}
