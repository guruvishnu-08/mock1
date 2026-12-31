import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { MAX_COMPARE_ITEMS } from '@expirea/shared';

const STORAGE_KEY = 'expirea:compare-slugs';

interface CompareContextValue {
  slugs: string[];
  addSlug: (slug: string) => { ok: boolean; reason?: 'full' | 'exists' };
  removeSlug: (slug: string) => void;
  toggleSlug: (slug: string) => { added: boolean; full?: boolean };
  clear: () => void;
  hasSlug: (slug: string) => boolean;
}

const CompareContext = createContext<CompareContextValue | null>(null);

function loadSlugs(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((s): s is string => typeof s === 'string').slice(0, MAX_COMPARE_ITEMS)
      : [];
  } catch {
    return [];
  }
}

export function CompareProvider({ children }: { children: ReactNode }) {
  const [slugs, setSlugs] = useState<string[]>(loadSlugs);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slugs));
    } catch {
      // Ignore storage quota issues
    }
  }, [slugs]);

  const addSlug = useCallback(
    (slug: string): { ok: boolean; reason?: 'full' | 'exists' } => {
      if (slugs.includes(slug)) return { ok: false, reason: 'exists' };
      if (slugs.length >= MAX_COMPARE_ITEMS) return { ok: false, reason: 'full' };
      setSlugs((prev) => [...prev, slug]);
      return { ok: true };
    },
    [slugs],
  );

  const removeSlug = useCallback((slug: string) => {
    setSlugs((prev) => prev.filter((item) => item !== slug));
  }, []);

  const toggleSlug = useCallback(
    (slug: string) => {
      if (slugs.includes(slug)) {
        setSlugs((prev) => prev.filter((item) => item !== slug));
        return { added: false };
      }
      if (slugs.length >= MAX_COMPARE_ITEMS) {
        return { added: false, full: true };
      }
      setSlugs((prev) => [...prev, slug]);
      return { added: true };
    },
    [slugs],
  );

  const clear = useCallback(() => setSlugs([]), []);
  const hasSlug = useCallback((slug: string) => slugs.includes(slug), [slugs]);

  return (
    <CompareContext.Provider value={{ slugs, addSlug, removeSlug, toggleSlug, clear, hasSlug }}>
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used within CompareProvider');
  return ctx;
}
