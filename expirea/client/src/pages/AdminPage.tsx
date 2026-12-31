import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  formatCalendarDate,
  todayCalendarDate,
  type AuditLogDTO,
  type DocumentTypeDTO,
  type OutdatedReportDTO,
} from '@expirea/shared';
import { apiFetch } from '../api/client';
import { useToast } from '../contexts/ToastContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';

type Tab = 'docs' | 'queue' | 'reports' | 'audit';

export default function AdminPage() {
  const { notify } = useToast();
  const [tab, setTab] = useState<Tab>('docs');
  const [docs, setDocs] = useState<DocumentTypeDTO[]>([]);
  const [queue, setQueue] = useState<DocumentTypeDTO[]>([]);
  const [reports, setReports] = useState<OutdatedReportDTO[]>([]);
  const [logs, setLogs] = useState<AuditLogDTO[]>([]);
  const [staleDays, setStaleDays] = useState(180);

  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<DocumentTypeDTO | null>(null);
  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Transport');
  const [region, setRegion] = useState('India (Sample)');
  const [authority, setAuthority] = useState('');
  const [summary, setSummary] = useState('');
  const [validityRule, setValidityRule] = useState('');
  const [renewalWindow, setRenewalWindow] = useState('');
  const [feeNotes, setFeeNotes] = useState('');
  const [sourceName, setSourceName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [lastVerified, setLastVerified] = useState('');
  const [status, setStatus] = useState<'verified' | 'unverified'>('unverified');

  const loadAll = useCallback(async () => {
    try {
      const [docsRes, queueRes, reportsRes, logsRes] = await Promise.all([
        apiFetch<{ items: DocumentTypeDTO[] }>('/admin/document-types'),
        apiFetch<{ items: DocumentTypeDTO[]; staleDays: number }>('/admin/review-queue'),
        apiFetch<{ items: OutdatedReportDTO[] }>('/admin/reports'),
        apiFetch<{ items: AuditLogDTO[] }>('/admin/audit-logs'),
      ]);
      setDocs(docsRes.items);
      setQueue(queueRes.items);
      setStaleDays(queueRes.staleDays);
      setReports(reportsRes.items);
      setLogs(logsRes.items);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load admin data.', 'error');
    }
  }, [notify]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openCreate = () => {
    setEditing(null);
    setSlug('');
    setName('');
    setCategory('Transport');
    setRegion('India (Sample)');
    setAuthority('');
    setSummary('');
    setValidityRule('[SAMPLE] Placeholder rule');
    setRenewalWindow('[SAMPLE] Placeholder renewal window');
    setFeeNotes('[SAMPLE] Not yet verified');
    setSourceName('');
    setSourceUrl('');
    setLastVerified('');
    setStatus('unverified');
    setEditOpen(true);
  };

  const openEdit = (doc: DocumentTypeDTO) => {
    setEditing(doc);
    setSlug(doc.slug);
    setName(doc.name);
    setCategory(doc.category);
    setRegion(doc.region);
    setAuthority(doc.authority);
    setSummary(doc.summary);
    setValidityRule(doc.validityRule);
    setRenewalWindow(doc.renewalWindow);
    setFeeNotes(doc.fee.notes);
    setSourceName(doc.sources[0]?.sourceName ?? '');
    setSourceUrl(doc.sources[0]?.sourceUrl ?? '');
    setLastVerified(doc.lastVerified ?? todayCalendarDate());
    setStatus(doc.status);
    setEditOpen(true);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    const sources =
      sourceUrl.trim() && sourceName.trim()
        ? [{ sourceName: sourceName.trim(), sourceUrl: sourceUrl.trim() }]
        : [];
    const payload = {
      slug: slug.trim(),
      name: name.trim(),
      category: category.trim(),
      region: region.trim(),
      authority: authority.trim(),
      summary: summary.trim(),
      validityRule: validityRule.trim(),
      renewalWindow: renewalWindow.trim(),
      fee: { amount: null, currency: 'INR', notes: feeNotes.trim() },
      sources,
      lastVerified: lastVerified.trim() ? lastVerified.trim() : null,
      status,
    };

    try {
      if (editing) {
        const res = await apiFetch<{ resetToUnverified?: boolean }>(
          `/admin/document-types/${editing.id}`,
          { method: 'PATCH', body: JSON.stringify(payload) },
        );
        notify(
          res.resetToUnverified
            ? 'Updated. Rule change reset status to unverified.'
            : 'Document type updated.',
          'success',
        );
      } else {
        await apiFetch('/admin/document-types', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Document type created.', 'success');
      }
      setEditOpen(false);
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.', 'error');
    }
  };

  const toggleArchive = async (doc: DocumentTypeDTO) => {
    try {
      await apiFetch(`/admin/document-types/${doc.id}/archive`, { method: 'POST' });
      notify(doc.archived ? 'Document type restored.' : 'Document type archived.', 'info');
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  };

  const updateReportStatus = async (id: string, nextStatus: OutdatedReportDTO['status']) => {
    try {
      await apiFetch(`/admin/reports/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      notify(`Report marked ${nextStatus}.`, 'success');
      await loadAll();
    } catch {
      notify('Could not update report.', 'error');
    }
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <h1 className="page-title">Admin Console</h1>
          <p className="page-subtitle">
            Manage guidance records, review unverified or stale items (&gt;{staleDays} days),
            triage outdated reports, and inspect audit logs.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={openCreate}>
          New document type
        </Button>
      </div>

      <div className="tabs-row" role="tablist" aria-label="Admin sections">
        <Button
          role="tab"
          aria-selected={tab === 'docs'}
          variant={tab === 'docs' ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => setTab('docs')}
        >
          Documents ({docs.length})
        </Button>
        <Button
          role="tab"
          aria-selected={tab === 'queue'}
          variant={tab === 'queue' ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => setTab('queue')}
        >
          Review queue ({queue.length})
        </Button>
        <Button
          role="tab"
          aria-selected={tab === 'reports'}
          variant={tab === 'reports' ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => setTab('reports')}
        >
          Reports ({reports.length})
        </Button>
        <Button
          role="tab"
          aria-selected={tab === 'audit'}
          variant={tab === 'audit' ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => setTab('audit')}
        >
          Audit log ({logs.length})
        </Button>
      </div>

      {tab === 'docs' && (
        <div className="stack-sm">
          {docs.map((doc) => (
            <Card key={doc.id} className="row-between">
              <div className="stack-sm" style={{ gap: '0.2rem' }}>
                <div className="row-wrap">
                  <strong>{doc.name}</strong>
                  <Badge status={doc.status} />
                  {doc.isStale && <Badge status="stale" />}
                  {doc.archived && <Badge status="neutral" label="Archived" />}
                </div>
                <span className="muted">
                  /{doc.slug} · {doc.category} · Verified: {formatCalendarDate(doc.lastVerified)}
                </span>
              </div>
              <div className="row-wrap">
                {!doc.archived && (
                  <Link to={`/documents/${doc.slug}`} className="btn btn-ghost btn-sm">
                    Preview
                  </Link>
                )}
                <Button variant="secondary" size="sm" onClick={() => openEdit(doc)}>
                  Edit
                </Button>
                <Button variant="ghost" size="sm" onClick={() => toggleArchive(doc)}>
                  {doc.archived ? 'Restore' : 'Archive'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'queue' && (
        <div className="stack-sm">
          {queue.length === 0 ? (
            <p className="muted">All active records are freshly verified.</p>
          ) : (
            queue.map((doc) => (
              <Card key={doc.id} className="row-between">
                <div>
                  <div className="row-wrap">
                    <strong>{doc.name}</strong>
                    <Badge status={doc.status} />
                    {doc.isStale && <Badge status="stale" />}
                  </div>
                  <div className="muted">Last verified: {formatCalendarDate(doc.lastVerified)}</div>
                </div>
                <Button variant="primary" size="sm" onClick={() => openEdit(doc)}>
                  Review / Verify
                </Button>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'reports' && (
        <div className="stack-sm">
          {reports.length === 0 ? (
            <p className="muted">No outdated-information reports submitted yet.</p>
          ) : (
            reports.map((rep) => (
              <Card key={rep.id} className="row-between">
                <div className="stack-sm" style={{ gap: '0.2rem' }}>
                  <div className="row-wrap">
                    <strong>{rep.documentTypeName}</strong>
                    <Badge status="neutral" label={rep.status} />
                  </div>
                  <p style={{ margin: 0, fontSize: 'var(--text-sm)' }}>{rep.reason}</p>
                </div>
                <div className="row-wrap">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => updateReportStatus(rep.id, 'resolved')}
                  >
                    Resolve
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => updateReportStatus(rep.id, 'dismissed')}
                  >
                    Dismiss
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'audit' && (
        <div className="stack-sm">
          {logs.length === 0 ? (
            <p className="muted">No audit log entries yet.</p>
          ) : (
            logs.map((log) => (
              <Card key={log.id}>
                <div className="row-between">
                  <strong>
                    {log.action} — {log.targetLabel}
                  </strong>
                  <span className="muted">{new Date(log.createdAt).toLocaleString()}</span>
                </div>
                <div className="muted">By: {log.actorEmail}</div>
                <div className="muted">Changed fields: {Object.keys(log.changes).join(', ') || '—'}</div>
              </Card>
            ))
          )}
        </div>
      )}

      <Modal
        open={editOpen}
        title={editing ? `Edit ${editing.name}` : 'Create document type'}
        onClose={() => setEditOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="admin-doc-form">
              Save
            </Button>
          </>
        }
      >
        <form id="admin-doc-form" onSubmit={handleSave} className="stack-sm">
          <Input label="Slug" value={slug} onChange={(e) => setSlug(e.target.value)} required />
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          />
          <Input
            label="Region"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            required
          />
          <Input
            label="Authority"
            value={authority}
            onChange={(e) => setAuthority(e.target.value)}
            required
          />
          <Input
            label="Summary"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
          <Input
            label="Validity rule"
            value={validityRule}
            onChange={(e) => setValidityRule(e.target.value)}
            required
          />
          <Input
            label="Renewal window"
            value={renewalWindow}
            onChange={(e) => setRenewalWindow(e.target.value)}
            required
          />
          <Input
            label="Fee notes"
            value={feeNotes}
            onChange={(e) => setFeeNotes(e.target.value)}
          />
          <Input
            label="Official source name"
            value={sourceName}
            onChange={(e) => setSourceName(e.target.value)}
          />
          <Input
            label="Official source URL"
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
          />
          <Input
            label="Last verified (YYYY-MM-DD)"
            type="date"
            value={lastVerified}
            onChange={(e) => setLastVerified(e.target.value)}
          />
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as 'verified' | 'unverified')}
            hint="Verified requires both an official sourceUrl and a lastVerified date."
          >
            <option value="unverified">unverified</option>
            <option value="verified">verified</option>
          </Select>
        </form>
      </Modal>
    </div>
  );
}
