import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

type Entry<T> = { data?: T; error?: Error; loading: boolean; stale?: boolean; promise?: Promise<void> };

/** Caché mínima compartida entre pantallas: misma clave, misma petición. */
const cache = new Map<string, Entry<unknown>>();
const listeners = new Set<() => void>();
let version = 0;

function notify() {
  version += 1;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function load<T>(key: string, fetcher: () => Promise<T>) {
  const current = cache.get(key) as Entry<T> | undefined;
  if (current?.promise) return current.promise;
  const entry: Entry<T> = { ...current, stale: false, loading: true };
  entry.promise = fetcher()
    .then((data) => {
      cache.set(key, { data, loading: false });
    })
    .catch((error: Error) => {
      cache.set(key, { data: current?.data, error, loading: false });
    })
    .finally(notify);
  cache.set(key, entry);
  notify();
  return entry.promise;
}

/** Después de guardar: todo queda viejo y las pantallas abiertas lo vuelven a pedir, sin borrar lo que muestran. */
export function invalidateAll() {
  for (const [key, entry] of cache) cache.set(key, { data: entry.data, loading: false, stale: true });
  notify();
}

export function useQuery<T>(key: string | null, fetcher: () => Promise<T>) {
  const seen = useSyncExternalStore(subscribe, () => version, () => version);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!key) return;
    const entry = cache.get(key);
    if (!entry || entry.stale || (!entry.data && !entry.loading && !entry.error)) void load(key, fetcher);
    // fetcher cambia en cada render; la clave es la identidad de la petición.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, seen]);

  const refetch = useCallback(async () => {
    if (!key) return;
    setRefreshing(true);
    const entry = cache.get(key);
    if (entry) cache.set(key, { ...entry, promise: undefined });
    await load(key, fetcher);
    setRefreshing(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const entry = key ? (cache.get(key) as Entry<T> | undefined) : undefined;
  return {
    data: entry?.data,
    error: entry?.error,
    loading: !!key && (!entry || entry.loading) && !entry?.data,
    refreshing,
    refetch,
  };
}
