import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Flag, RotateCcw } from 'lucide-react';
import { formatCalendarDate, type DocumentTypeDTO } from '@expirea/shared';
import { apiFetch } from '../api/client';
import { useChecklistProgress } from '../hooks/useChecklistProgress';
import { useCompare } from '../contexts/CompareContext';
import { useToast } from '../contexts/ToastContext';
import { en } from '../locales/en';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { DisclaimerBanner } from '../components/DisclaimerBanner';

export default function DocumentDetailPage() {
  const { slug = '' } = useParams();
  const [doc, setDoc] = useState<DocumentTypeDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const { checkedOrders, toggle, reset } = useChecklistProgress(slug);
  const { toggleSlug, hasSlug } = useCompare();
  const { notify } = useToast();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiFetch<{ item: DocumentTypeDTO }>(`/document-types/${slug}`)
      .then((res) => {
        if (active) setDoc(res.item);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Document not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const handleReportSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!doc || reportReason.trim().length < 5) {
      notify('Please describe what appears outdated (at least 5 characters).', 'error');
      return;
    }
    setSubmittingReport(true);
    try {
      await apiFetch(`/document-types/${doc.slug}/report-outdated`, {
        method: 'POST',
        body: JSON.stringify({ reason: reportReason.trim() }),
      });
      notify('Report submitted to the review queue. Thank you!', 'success');
      setReportReason('');
      setReportOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not submit report.', 'error');
    } finally {
      setSubmittingReport(false);
    }
  };

  if (loading) {
    return (
      <div className="stack-md">
        <Skeleton height="2rem" width="50%" />
        <Skeleton height="8rem" />
        <Skeleton height="12rem" />
      </div>
    );
  }

  if (error || !doc) {
    return (
      <EmptyState
        title="Guidance not found"
        description={error ?? 'This document guidance record does not exist.'}
        action={
          <Link to="/documents">
            <Button variant="secondary">{en.common.backToDocuments}</Button>
          </Link>
        }
      />
    );
  }

  const feeDisplay =
    doc.status === 'verified' && doc.fee.amount !== null
      ? `${doc.fee.currency} ${doc.fee.amount}${doc.fee.notes ? ` — ${doc.fee.notes}` : ''}`
      : doc.fee.notes || en.status.notYetVerified;

  const isInCompare = hasSlug(doc.slug);

  return (
    <div className="stack-lg">
      <div>
        <Link to="/documents" className="btn btn-ghost btn-sm">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{en.common.backToDocuments}</span>
        </Link>
      </div>

      <DisclaimerBanner />

      {doc.isStale && (
        <div className="alert-danger" role="alert">
          <strong>Needs review:</strong> This guidance was last verified on{' '}
          {formatCalendarDate(doc.lastVerified)}, which is older than our review window. Double-check
          the official source before acting.
        </div>
      )}

      <div className="stack-sm">
        <div className="row-wrap">
          <Badge status="neutral" label={doc.category} />
          <Badge status="neutral" label={doc.region} />
          <Badge status={doc.status} />
          {doc.isStale && <Badge status="stale" />}
        </div>
        <h1 className="page-title">{doc.name}</h1>
        <p className="muted" style={{ margin: 0 }}>
          Issuing authority: <strong>{doc.authority}</strong>
        </p>
        <p style={{ margin: 0 }}>
          {doc.summary || en.status.notYetVerified}
        </p>

        <div className="row-wrap" style={{ marginTop: 'var(--space-2)' }}>
          <Button
            variant={isInCompare ? 'primary' : 'secondary'}
            onClick={() => {
              const res = toggleSlug(doc.slug);
              if (res.full) notify('Compare list is full (max 4).', 'info');
              else notify(res.added ? 'Added to compare.' : 'Removed from compare.', 'success');
            }}
          >
            {isInCompare ? 'In compare' : 'Add to compare'}
          </Button>
          <Button variant="secondary" onClick={() => setReportOpen(true)}>
            <Flag size={16} aria-hidden="true" />
            <span>Report outdated info</span>
          </Button>
        </div>
      </div>

      <div className="grid-cards">
        <Card className="stack-sm">
          <h2 className="section-title" style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
            Validity
          </h2>
          <p style={{ margin: 0 }}>{doc.validityRule || en.status.notYetVerified}</p>
        </Card>
        <Card className="stack-sm">
          <h2 className="section-title" style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
            Renewal window
          </h2>
          <p style={{ margin: 0 }}>{doc.renewalWindow || en.status.notYetVerified}</p>
        </Card>
        <Card className="stack-sm">
          <h2 className="section-title" style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
            Fee
          </h2>
          <p style={{ margin: 0 }}>{feeDisplay}</p>
        </Card>
      </div>

      <Card className="stack-md">
        <div className="row-between">
          <h2 className="section-title" style={{ margin: 0 }}>
            Step-by-step checklist
          </h2>
          {checkedOrders.length > 0 && (
            <Button variant="ghost" size="sm" onClick={reset}>
              <RotateCcw size={14} aria-hidden="true" />
              <span>Reset progress</span>
            </Button>
          )}
        </div>
        <p className="muted" style={{ margin: 0 }}>
          Checklist progress is saved automatically in your browser ({checkedOrders.length} of{' '}
          {doc.steps.length} done).
        </p>

        {doc.steps.length === 0 ? (
          <p className="muted">{en.status.notYetVerified}</p>
        ) : (
          <ol className="stack-sm" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {doc.steps.map((step) => {
              const checked = checkedOrders.includes(step.order);
              return (
                <li key={step.order} className="checklist-item">
                  <input
                    id={`step-${step.order}`}
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(step.order)}
                  />
                  <label htmlFor={`step-${step.order}`} style={{ cursor: 'pointer', flex: 1 }}>
                    <strong
                      style={{
                        textDecoration: checked ? 'line-through' : 'none',
                      }}
                    >
                      {step.order}. {step.title}
                    </strong>
                    <div className="muted">{step.detail}</div>
                  </label>
                </li>
              );
            })}
          </ol>
        )}
      </Card>

      <div className="grid-cards">
        <Card className="stack-sm">
          <h2 className="section-title" style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
            Required items
          </h2>
          {doc.requiredItems.length === 0 ? (
            <p className="muted">{en.status.notYetVerified}</p>
          ) : (
            <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
              {doc.requiredItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="stack-sm">
          <h2 className="section-title" style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
            Official links &amp; verification
          </h2>
          <p style={{ margin: 0 }}>
            <strong>Last verified:</strong> {formatCalendarDate(doc.lastVerified)}
          </p>
          {doc.sources.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              {en.status.notYetVerified} — no official source URL has been attached yet.
            </p>
          ) : (
            <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
              {doc.sources.map((src) => (
                <li key={src.sourceUrl}>
                  <a href={src.sourceUrl} target="_blank" rel="noopener noreferrer">
                    {src.sourceName}{' '}
                    <ExternalLink size={12} aria-hidden="true" style={{ verticalAlign: 'middle' }} />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Modal
        open={reportOpen}
        title="Report outdated information"
        onClose={() => setReportOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReportOpen(false)}>
              {en.common.cancel}
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="report-outdated-form"
              disabled={submittingReport}
            >
              {submittingReport ? 'Sending...' : 'Submit report'}
            </Button>
          </>
        }
      >
        <form id="report-outdated-form" onSubmit={handleReportSubmit} className="stack-sm">
          <label className="field-label" htmlFor="report-reason">
            What looks outdated or unclear?
          </label>
          <textarea
            id="report-reason"
            className="textarea"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Describe what needs verification (do not include personal or ID numbers)."
            required
          />
        </form>
      </Modal>
    </div>
  );
}
