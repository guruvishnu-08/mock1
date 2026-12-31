import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Edit3, Plus, Trash2 } from 'lucide-react';
import {
  DEFAULT_REMINDER_OFFSETS,
  DEFAULT_STATUS_THRESHOLDS,
  compareCalendarDates,
  formatCalendarDate,
  isValidCalendarDate,
  todayCalendarDate,
  type CalendarDate,
  type DocumentTypeDTO,
  type PaginatedResponse,
  type ReminderDTO,
  type UserDocumentDTO,
} from '@expirea/shared';
import { apiFetch, apiUrl } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { en } from '../locales/en';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';

export default function MyDocumentsPage() {
  const { user, refreshUser } = useAuth();
  const { notify } = useToast();

  const [docs, setDocs] = useState<UserDocumentDTO[]>([]);
  const [docTypes, setDocTypes] = useState<DocumentTypeDTO[]>([]);
  const [reminders, setReminders] = useState<ReminderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<UserDocumentDTO | null>(null);
  const [documentTypeId, setDocumentTypeId] = useState('');
  const [nickname, setNickname] = useState('');
  const [issueDate, setIssueDate] = useState<string>(todayCalendarDate());
  const [expiryDate, setExpiryDate] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<UserDocumentDTO | null>(null);

  const [offsetsInput, setOffsetsInput] = useState(
    (user?.reminderOffsets ?? [...DEFAULT_REMINDER_OFFSETS]).join(', '),
  );
  const [urgentMaxDays, setUrgentMaxDays] = useState(
    String(user?.thresholds?.urgentMaxDays ?? DEFAULT_STATUS_THRESHOLDS.urgentMaxDays),
  );
  const [upcomingMaxDays, setUpcomingMaxDays] = useState(
    String(user?.thresholds?.upcomingMaxDays ?? DEFAULT_STATUS_THRESHOLDS.upcomingMaxDays),
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [docRes, typeRes, remRes] = await Promise.all([
        apiFetch<{ items: UserDocumentDTO[] }>('/documents'),
        apiFetch<PaginatedResponse<DocumentTypeDTO>>('/document-types?limit=50'),
        apiFetch<{ items: ReminderDTO[]; reminderOffsets: number[] }>('/reminders'),
      ]);
      setDocs(docRes.items);
      setDocTypes(typeRes.items);
      setReminders(remRes.items);
      setOffsetsInput(remRes.reminderOffsets.join(', '));
      if (!documentTypeId && typeRes.items[0]) {
        setDocumentTypeId(typeRes.items[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load your documents.');
    } finally {
      setLoading(false);
    }
  }, [documentTypeId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openCreate = () => {
    setEditing(null);
    setDocumentTypeId(docTypes[0]?.id ?? '');
    setNickname('');
    setIssueDate(todayCalendarDate());
    setExpiryDate('');
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (doc: UserDocumentDTO) => {
    setEditing(doc);
    setDocumentTypeId(doc.documentTypeId);
    setNickname(doc.nickname);
    setIssueDate(doc.issueDate);
    setExpiryDate(doc.expiryDate);
    setFormError(null);
    setFormOpen(true);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (!isValidCalendarDate(issueDate) || !isValidCalendarDate(expiryDate)) {
      setFormError('Enter valid YYYY-MM-DD dates for both issue and expiry date.');
      return;
    }
    if (compareCalendarDates(expiryDate as CalendarDate, issueDate as CalendarDate) <= 0) {
      setFormError('Expiry date must be after the issue date.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await apiFetch(`/documents/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ documentTypeId, nickname: nickname.trim(), issueDate, expiryDate }),
        });
        notify('Document updated.', 'success');
      } else {
        await apiFetch('/documents', {
          method: 'POST',
          body: JSON.stringify({ documentTypeId, nickname: nickname.trim(), issueDate, expiryDate }),
        });
        notify('Document added to your tracker.', 'success');
      }
      setFormOpen(false);
      await loadAll();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save document.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiFetch(`/documents/${deleteTarget.id}`, { method: 'DELETE' });
      notify('Tracked document deleted.', 'info');
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete document.', 'error');
    }
  };

  const handleSaveReminderSettings = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsedOffsets = offsetsInput
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= 0 && n <= 365);

    if (parsedOffsets.length === 0) {
      notify('Enter at least one offset between 0 and 365 (for example: 90, 30, 7).', 'error');
      return;
    }

    try {
      await apiFetch('/reminders/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          reminderOffsets: parsedOffsets,
          thresholds: {
            urgentMaxDays: Number(urgentMaxDays),
            upcomingMaxDays: Number(upcomingMaxDays),
          },
        }),
      });
      notify('Reminder settings updated.', 'success');
      await refreshUser();
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update reminder settings.', 'error');
    }
  };

  const dismissReminder = async (id: string) => {
    try {
      await apiFetch(`/reminders/${id}/dismiss`, { method: 'PATCH' });
      setReminders((prev) => prev.map((r) => (r.id === id ? { ...r, dismissed: true } : r)));
      notify('Reminder dismissed.', 'info');
    } catch {
      notify('Could not dismiss reminder.', 'error');
    }
  };

  const activeReminders = reminders.filter((r) => !r.dismissed);

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <h1 className="page-title">My Documents</h1>
          <p className="page-subtitle">
            Track only issue and expiry dates with a nickname. {en.privacyNoticeShort}
          </p>
        </div>
        <div className="row-wrap">
          <a
            href={apiUrl('/reminders/calendar.ics')}
            className="btn btn-secondary btn-sm"
            download="expirea-reminders.ics"
          >
            <Calendar size={16} aria-hidden="true" />
            <span>Download .ics</span>
          </a>
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus size={16} aria-hidden="true" />
            <span>Add document</span>
          </Button>
        </div>
      </div>

      <div className="alert-info">{en.reminderDisclaimer}</div>

      {loading && <Skeleton height="10rem" />}
      {error && <div className="alert-danger">{error}</div>}

      {!loading && !error && docs.length === 0 && (
        <EmptyState
          title="No tracked documents yet"
          description="Add a document with its issue date and expiry date. Expirea never asks for ID numbers or document scans."
          action={
            <Button variant="primary" onClick={openCreate}>
              Add your first document
            </Button>
          }
        />
      )}

      {!loading && !error && docs.length > 0 && (
        <div className="stack-sm">
          {docs.map((doc) => (
            <Card key={doc.id} className="row-between">
              <div className="stack-sm" style={{ gap: '0.25rem' }}>
                <div className="row-wrap">
                  <strong style={{ fontSize: 'var(--text-lg)' }}>{doc.nickname}</strong>
                  <Badge status={doc.status} />
                </div>
                <div className="muted">
                  <Link to={`/documents/${doc.documentTypeSlug}`}>{doc.documentTypeName}</Link> ·
                  Issued: {formatCalendarDate(doc.issueDate)} · Target expiry:{' '}
                  <strong>{formatCalendarDate(doc.expiryDate)}</strong> (
                  {doc.daysRemaining < 0
                    ? `${Math.abs(doc.daysRemaining)} days overdue`
                    : `${doc.daysRemaining} days remaining`}
                  )
                </div>
              </div>
              <div className="row-wrap">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => openEdit(doc)}
                  aria-label={`Edit ${doc.nickname}`}
                >
                  <Edit3 size={14} aria-hidden="true" />
                  <span>{en.common.edit}</span>
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setDeleteTarget(doc)}
                  aria-label={`Delete ${doc.nickname}`}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  <span>{en.common.delete}</span>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <section className="stack-md">
        <h2 className="section-title" style={{ margin: 0 }}>
          In-app reminders
        </h2>

        <Card>
          <form onSubmit={handleSaveReminderSettings} className="filters-grid">
            <Input
              label="Reminder offsets (days before)"
              value={offsetsInput}
              onChange={(e) => setOffsetsInput(e.target.value)}
              hint="Comma-separated, e.g. 90, 30, 7"
            />
            <Input
              label="Urgent max days"
              type="number"
              min={1}
              max={180}
              value={urgentMaxDays}
              onChange={(e) => setUrgentMaxDays(e.target.value)}
            />
            <Input
              label="Upcoming max days"
              type="number"
              min={2}
              max={365}
              value={upcomingMaxDays}
              onChange={(e) => setUpcomingMaxDays(e.target.value)}
            />
            <Button type="submit" variant="secondary">
              Save thresholds
            </Button>
          </form>
        </Card>

        {activeReminders.length === 0 ? (
          <p className="muted">No active reminders. Add a tracked document to generate alerts.</p>
        ) : (
          <div className="stack-sm">
            {activeReminders.map((rem) => (
              <Card key={rem.id} className="row-between">
                <div>
                  <strong>{rem.documentNickname}</strong> — {rem.offsetDays} days before expiry (
                  {formatCalendarDate(rem.triggerDate)})
                </div>
                <div className="row-wrap">
                  <Badge status={rem.status} />
                  <Button variant="ghost" size="sm" onClick={() => dismissReminder(rem.id)}>
                    Dismiss
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={formOpen}
        title={editing ? 'Edit tracked document' : 'Add tracked document'}
        onClose={() => setFormOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              {en.common.cancel}
            </Button>
            <Button variant="primary" type="submit" form="tracked-doc-form" disabled={saving}>
              {saving ? 'Saving...' : en.common.save}
            </Button>
          </>
        }
      >
        <form id="tracked-doc-form" onSubmit={handleSave} className="stack-md">
          <div className="alert-info">{en.privacyNoticeShort}</div>
          {formError && <div className="alert-danger">{formError}</div>}
          <Select
            label="Document type"
            value={documentTypeId}
            onChange={(e) => setDocumentTypeId(e.target.value)}
            required
          >
            {docTypes.map((dt) => (
              <option key={dt.id} value={dt.id}>
                {dt.name}
              </option>
            ))}
          </Select>
          <Input
            label="Nickname"
            placeholder="e.g. Family car policy"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            required
          />
          <Input
            label="Issue date (YYYY-MM-DD)"
            type="date"
            value={issueDate}
            onChange={(e) => setIssueDate(e.target.value)}
            required
          />
          <Input
            label="Expiry date (YYYY-MM-DD)"
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            required
          />
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        title="Confirm delete"
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              {en.common.cancel}
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              {en.common.confirmDelete}
            </Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>
          Remove <strong>{deleteTarget?.nickname}</strong> and its reminders from your tracker?
        </p>
      </Modal>
    </div>
  );
}
