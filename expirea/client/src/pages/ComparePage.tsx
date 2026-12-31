import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookmarkPlus, Trash2 } from 'lucide-react';
import {
  MAX_COMPARE_ITEMS,
  MIN_COMPARE_ITEMS,
  formatCalendarDate,
  todayCalendarDate,
  type DocumentTypeDTO,
  type PaginatedResponse,
} from '@expirea/shared';
import { apiFetch } from '../api/client';
import { useCompare } from '../contexts/CompareContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { DisclaimerBanner } from '../components/DisclaimerBanner';

interface RowDef {
  key: string;
  label: string;
  render: (doc: DocumentTypeDTO) => string;
}

const COMPARE_ROWS: RowDef[] = [
  { key: 'authority', label: 'Authority', render: (d) => d.authority || 'Not yet verified' },
  { key: 'validityRule', label: 'Validity rule', render: (d) => d.validityRule || 'Not yet verified' },
  { key: 'renewalWindow', label: 'Renewal window', render: (d) => d.renewalWindow || 'Not yet verified' },
  {
    key: 'fee',
    label: 'Fee',
    render: (d) =>
      d.status === 'verified' && d.fee.amount !== null
        ? `${d.fee.currency} ${d.fee.amount}`
        : d.fee.notes || 'Not yet verified',
  },
  {
    key: 'requiredItems',
    label: 'Required items',
    render: (d) => (d.requiredItems.length > 0 ? d.requiredItems.join('; ') : 'Not yet verified'),
  },
  {
    key: 'status',
    label: 'Verification status',
    render: (d) => `${d.status === 'verified' ? 'Verified' : 'Unverified'} (${formatCalendarDate(d.lastVerified)})`,
  },
];

export default function ComparePage() {
  const { slugs, removeSlug, addSlug, clear } = useCompare();
  const { user } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [allDocs, setAllDocs] = useState<DocumentTypeDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [diffOnly, setDiffOnly] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch<PaginatedResponse<DocumentTypeDTO>>('/document-types?limit=50')
      .then((res) => {
        if (active) setAllDocs(res.items);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selected = slugs
    .map((slug) => allDocs.find((d) => d.slug === slug))
    .filter((d): d is DocumentTypeDTO => Boolean(d));

  const isDiffRow = (row: RowDef) => {
    if (selected.length < 2) return false;
    const values = selected.map(row.render);
    return new Set(values).size > 1;
  };

  const visibleRows = diffOnly ? COMPARE_ROWS.filter(isDiffRow) : COMPARE_ROWS;

  const handleSaveSnapshot = async () => {
    if (!user) {
      notify('Sign in to save a comparison snapshot to Records.', 'info');
      navigate('/login');
      return;
    }
    if (selected.length < MIN_COMPARE_ITEMS) return;

    setSaving(true);
    try {
      await apiFetch('/records', {
        method: 'POST',
        body: JSON.stringify({
          type: 'decision',
          title: `Comparison: ${selected.map((d) => d.name).join(' vs ')}`,
          note: 'Saved comparison snapshot captured from the Compare view.',
          tags: ['comparison'],
          linkedDocumentTypeIds: selected.map((d) => d.id),
          comparisonSnapshot: {
            capturedAt: todayCalendarDate(),
            items: selected.map((d) => ({
              documentTypeId: d.id,
              slug: d.slug,
              name: d.name,
              category: d.category,
              region: d.region,
              authority: d.authority,
              validityRule: d.validityRule,
              renewalWindow: d.renewalWindow,
              feeText:
                d.status === 'verified' && d.fee.amount !== null
                  ? `${d.fee.currency} ${d.fee.amount}`
                  : d.fee.notes || 'Not yet verified',
              requiredItems: d.requiredItems,
              status: d.status,
              lastVerified: d.lastVerified,
              sources: d.sources,
            })),
          },
        }),
      });
      notify('Saved immutable comparison snapshot to Records.', 'success');
      navigate('/records');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save snapshot.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const availableToAdd = allDocs.filter((d) => !slugs.includes(d.slug));

  return (
    <div className="stack-lg">
      <div className="page-header">
        <h1 className="page-title">Compare documents</h1>
        <p className="page-subtitle">
          Compare {MIN_COMPARE_ITEMS} to {MAX_COMPARE_ITEMS} document types side by side. Selection
          persists across reloads, and unverified values are clearly labeled.
        </p>
      </div>

      <DisclaimerBanner />

      <Card className="row-between">
        <label className="row-wrap" style={{ cursor: 'pointer', fontWeight: 600 }}>
          <input
            type="checkbox"
            checked={diffOnly}
            onChange={(e) => setDiffOnly(e.target.checked)}
          />
          <span>Show differences only</span>
        </label>

        <div className="row-wrap">
          {selected.length >= MIN_COMPARE_ITEMS && (
            <Button variant="primary" size="sm" onClick={handleSaveSnapshot} disabled={saving}>
              <BookmarkPlus size={16} aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save snapshot to Records'}</span>
            </Button>
          )}
          {selected.length > 0 && (
            <Button variant="secondary" size="sm" onClick={clear}>
              <Trash2 size={16} aria-hidden="true" />
              <span>Clear compare</span>
            </Button>
          )}
        </div>
      </Card>

      {loading ? (
        <Skeleton height="12rem" />
      ) : selected.length < MIN_COMPARE_ITEMS ? (
        <EmptyState
          title={`Select at least ${MIN_COMPARE_ITEMS} documents to compare`}
          description={`Currently selected: ${selected.length} of ${MAX_COMPARE_ITEMS}. Add documents from the catalog or pick one below.`}
          action={
            <div className="row-wrap" style={{ justifyContent: 'center' }}>
              {availableToAdd.slice(0, 4).map((doc) => (
                <Button key={doc.id} variant="secondary" size="sm" onClick={() => addSlug(doc.slug)}>
                  + {doc.name}
                </Button>
              ))}
              <Link to="/documents" className="btn btn-primary btn-sm">
                Browse Documents
              </Link>
            </div>
          }
        />
      ) : (
        <>
          {/* Desktop table view */}
          <div className="compare-table-wrapper">
            <table className="compare-table">
              <thead>
                <tr>
                  <th scope="col">Field</th>
                  {selected.map((doc) => (
                    <th key={doc.id} scope="col">
                      <div className="stack-sm">
                        <Link to={`/documents/${doc.slug}`}>{doc.name}</Link>
                        <div className="row-wrap">
                          <Badge status={doc.status} />
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeSlug(doc.slug)}
                            aria-label={`Remove ${doc.name} from comparison`}
                          >
                            Remove
                          </Button>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => (
                  <tr key={row.key} className={isDiffRow(row) ? 'compare-diff-row' : undefined}>
                    <th scope="row">{row.label}</th>
                    {selected.map((doc) => (
                      <td key={doc.id}>{row.render(doc)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked cards view */}
          <div className="compare-mobile-cards stack-md">
            {selected.map((doc) => (
              <Card key={doc.id} className="stack-sm">
                <div className="row-between">
                  <h2 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
                    <Link to={`/documents/${doc.slug}`}>{doc.name}</Link>
                  </h2>
                  <Button variant="ghost" size="sm" onClick={() => removeSlug(doc.slug)}>
                    Remove
                  </Button>
                </div>
                <div className="row-wrap">
                  <Badge status={doc.status} />
                  {doc.isStale && <Badge status="stale" />}
                </div>
                <dl className="stack-sm" style={{ margin: 0 }}>
                  {visibleRows.map((row) => (
                    <div
                      key={row.key}
                      style={{
                        padding: 'var(--space-2)',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: isDiffRow(row) ? 'var(--color-diff-bg)' : undefined,
                      }}
                    >
                      <dt className="muted" style={{ fontWeight: 700 }}>
                        {row.label}
                      </dt>
                      <dd style={{ margin: 0, fontSize: 'var(--text-sm)' }}>{row.render(doc)}</dd>
                    </div>
                  ))}
                </dl>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
