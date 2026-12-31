import { useCallback, useEffect, useState } from 'react';

function storageKey(slug: string) {
  return `expirea:checklist:${slug}`;
}

function loadChecked(slug: string): number[] {
  try {
    const raw = window.localStorage.getItem(storageKey(slug));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

export function useChecklistProgress(slug: string) {
  const [checkedOrders, setCheckedOrders] = useState<number[]>(() =>
    typeof window === 'undefined' ? [] : loadChecked(slug),
  );

  useEffect(() => {
    setCheckedOrders(loadChecked(slug));
  }, [slug]);

  const toggle = useCallback(
    (order: number) => {
      setCheckedOrders((prev) => {
        const next = prev.includes(order)
          ? prev.filter((item) => item !== order)
          : [...prev, order].sort((a, b) => a - b);
        try {
          window.localStorage.setItem(storageKey(slug), JSON.stringify(next));
        } catch {
          // Ignore storage quota issues
        }
        return next;
      });
    },
    [slug],
  );

  const reset = useCallback(() => {
    setCheckedOrders([]);
    try {
      window.localStorage.removeItem(storageKey(slug));
    } catch {
      // Ignore storage issues
    }
  }, [slug]);

  return { checkedOrders, toggle, reset };
}
