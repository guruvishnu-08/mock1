import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { DocumentTypeDTO, PaginatedResponse } from '@expirea/shared';
import { apiFetch } from '../api/client';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useCompare } from '../contexts/CompareContext';
import { en } from '../locales/en';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { DocumentCard } from '../components/DocumentCard';

interface Facets {
  categories: string[];
  regions: string[];
}

export default function DocumentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { slugs } = useCompare();

  const initialSearch = searchParams.get('search') ?? '';
  const [searchInput, setSearchInput] = useState(initialSearch);
  const debouncedSearch = useDebouncedValue(searchInput, 250);

  const category = searchParams.get('category') ?? '';
  const region = searchParams.get('region') ?? '';
  const sort = searchParams.get('sort') ?? 'name';
  const order = searchParams.get('order') ?? 'asc';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);

  const [facets, setFacets] = useState<Facets>({ categories: [], regions: [] });
  const [data, setData] = useState<PaginatedResponse<DocumentTypeDTO> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Sync external URL changes (e.g. back/forward navigation) into search input
  useEffect(() => {
    setSearchInput(searchParams.get('search') ?? '');
  }, [searchParams]);

  // Write debounced search to URL
  useEffect(() => {
    const current = searchParams.get('search') ?? '';
    if (debouncedSearch.trim() === current) return;
    const next = new URLSearchParams(searchParams);
    if (debouncedSearch.trim()) {
      next.set('search', debouncedSearch.trim());
    } else {
      next.delete('search');
    }
    next.set('page', '1');
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, searchParams, setSearchParams]);

  useEffect(() => {
    apiFetch<Facets>('/document-types/facets')
      .then(setFacets)
      .catch(() => {
        // Non-fatal
      });
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      page: String(page),
      limit: '9',
      sort,
      order,
    });
    const urlSearch = searchParams.get('search') ?? '';
    if (urlSearch) params.set('search', urlSearch);
    if (category) params.set('category', category);
    if (region) params.set('region', region);

    apiFetch<PaginatedResponse<DocumentTypeDTO>>(`/document-types?${params.toString()}`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load documents.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, sort, order, category, region, searchParams]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.set('page', '1');
    setSearchParams(next);
  };

  const clearAll = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <h1 className="page-title">Documents</h1>
          <p className="page-subtitle">
            Browse expiry guidance loaded directly from the Expirea API. Unverified entries use
            sample placeholders until verified against official sources.
          </p>
        </div>
        {slugs.length > 0 && (
          <Link to="/compare" className="btn btn-primary btn-sm">
            Compare ({slugs.length})
          </Link>
        )}
      </div>

      <Card>
        <div className="filters-grid">
          <Input
            label="Search"
            placeholder="Name, authority, category..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <Select
            label="Category"
            value={category}
            onChange={(e) => updateParam('category', e.target.value)}
          >
            <option value="">All categories</option>
            {facets.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>
          <Select
            label="Region"
            value={region}
            onChange={(e) => updateParam('region', e.target.value)}
          >
            <option value="">All regions</option>
            {facets.regions.map((reg) => (
              <option key={reg} value={reg}>
                {reg}
              </option>
            ))}
          </Select>
          <Select
            label="Sort by"
            value={`${sort}:${order}`}
            onChange={(e) => {
              const [s, o] = e.target.value.split(':');
              const next = new URLSearchParams(searchParams);
              next.set('sort', s);
              next.set('order', o);
              next.set('page', '1');
              setSearchParams(next);
            }}
          >
            <option value="name:asc">Name (A–Z)</option>
            <option value="name:desc">Name (Z–A)</option>
            <option value="category:asc">Category</option>
            <option value="recent:desc">Recently updated</option>
            <option value="lastVerified:desc">Last verified</option>
          </Select>
          <Button variant="secondary" onClick={clearAll}>
            {en.common.clearAll}
          </Button>
        </div>
      </Card>

      {loading && (
        <div className="grid-cards" aria-busy="true">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Card key={n} className="stack-sm">
              <Skeleton height="1.2rem" width="35%" />
              <Skeleton height="1.4rem" width="80%" />
              <Skeleton height="3rem" />
            </Card>
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="alert-danger row-between">
          <span>{error}</span>
          <Button variant="secondary" size="sm" onClick={() => setSearchParams(new URLSearchParams(searchParams))}>
            {en.common.retry}
          </Button>
        </div>
      )}

      {!loading && !error && data && data.items.length === 0 && (
        <EmptyState
          title="No matching documents found"
          description="Try clearing a filter or searching with a broader keyword."
          action={
            <Button variant="secondary" onClick={clearAll}>
              {en.common.clearAll}
            </Button>
          }
        />
      )}

      {!loading && !error && data && data.items.length > 0 && (
        <>
          <div className="muted">
            Showing {data.items.length} of {data.total} document types
          </div>
          <div className="grid-cards">
            {data.items.map((doc) => (
              <DocumentCard key={doc.id} doc={doc} />
            ))}
          </div>

          {data.totalPages > 1 && (
            <div className="row-between">
              <Button
                variant="secondary"
                disabled={data.page <= 1}
                onClick={() => updateParam('page', String(data.page - 1))}
              >
                {en.common.previous}
              </Button>
              <span className="muted">
                Page {data.page} of {data.totalPages}
              </span>
              <Button
                variant="secondary"
                disabled={data.page >= data.totalPages}
                onClick={() => updateParam('page', String(data.page + 1))}
              >
                {en.common.next}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
