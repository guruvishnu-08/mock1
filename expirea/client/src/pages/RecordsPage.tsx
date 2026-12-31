import { useCallback, useEffect, useState } from 'react';
import { Download, Edit3, Plus, Trash2 } from 'lucide-react';
import {
  formatCalendarDate,
  type DocumentTypeDTO,
  type PaginatedResponse,
  type RecordDTO,
  type RecordType,
} from '@expirea/shared';
import { apiFetch, apiUrl } from '../api/client';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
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

export default function RecordsPage() {
  const { notify } = useToast();
  const [records, setRecords] = useState<RecordDTO[]>([]);
  const [docTypes, setDocTypes] = useState<DocumentTypeDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 250);
  const [typeFilter, setTypeFilter] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RecordDTO | null>(null);
  const [recType, setRecType] = useState<RecordType>('decision');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [linkedIds, setLinkedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<RecordDTO | null>(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
    if (typeFilter) params.set('type', typeFilter);

    try {
      const res = await apiFetch<{ items: RecordDTO[] }>(`/records?${params.toString()}`);
      setRecords(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load records.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, typeFilter]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    apiFetch<PaginatedResponse<DocumentTypeDTO>>('/document-types?limit=50')
      .then((res) => setDocTypes(res.items))
      .catch(() => {
        // Non-fatal
      });
  }, []);

  const openCreate = () => {
    setEditing(null);
    setRecType('decision');
    setTitle('');
    setNote('');
    setTagsInput('');
    setLinkedIds([]);
    setFormOpen(true);
  };

  const openEdit = (rec: RecordDTO) => {
    setEditing(rec);
    setRecType(rec.type);
    setTitle(rec.title);
    setNote(rec.note);
    setTagsInput(rec.tags.join(', '));
    setLinkedIds(rec.linkedDocumentTypeIds);
    setFormOpen(true);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    const tags = tagsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      if (editing) {
        await apiFetch(`/records/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            type: recType,
            title: title.trim(),
            note: note.trim(),
            tags,
            linkedDocumentTypeIds: linkedIds,
          }),
        });
        notify('Record updated (comparison snapshot stays unchanged).', 'success');
      } else {
        await apiFetch('/records', {
          method: 'POST',
          body: JSON.stringify({
            type: recType,
            title: title.trim(),
            note: note.trim(),
            tags,
            linkedDocumentTypeIds: linkedIds,
          }),
        });
        notify('Record saved.', 'success');
      }
      setFormOpen(false);
      await loadRecords();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save record.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiFetch(`/records/${deleteTarget.id}`, { method: 'DELETE' });
      notify('Record deleted.', 'info');
      setDeleteTarget(null);
      await loadRecords();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete record.', 'error');
    }
  };

  const toggleLinked = (id: string) => {
    setLinkedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <h1 className="page-title">Records</h1>
          <p className="page-subtitle">
            Keep a log of decisions, learning notes, and immutable comparison snapshots. CSV export
            automatically escapes spreadsheet formulas.
          </p>
        </div>
        <div className="row-wrap">
          <a
            href={apiUrl('/records/export.csv')}
            className="btn btn-secondary btn-sm"
            download="expirea-records.csv"
          >
            <Download size={16} aria-hidden="true" />
            <span>Export CSV</span>
          </a>
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus size={16} aria-hidden="true" />
            <span>New record</span>
          </Button>
        </div>
      </div>

      <Card>
        <div className="filters-grid">
          <Input
            label="Search records"
            placeholder="Title, note, or tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select
            label="Type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="">All types</option>
            <option value="decision">Decisions</option>
            <option value="learning">Learning notes</option>
          </Select>
          <Button
            variant="secondary"
            onClick={() => {
              setSearch('');
              setTypeFilter('');
            }}
          >
            {en.common.clearAll}
          </Button>
        </div>
      </Card>

      {loading && <Skeleton height="10rem" />}
      {error && <div className="alert-danger">{error}</div>}

      {!loading && !error && records.length === 0 && (
        <EmptyState
          title="No records yet"
          description="Save a decision note, learning takeaway, or snapshot from the Compare page."
          action={
            <Button variant="primary" onClick={openCreate}>
              Add your first record
            </Button>
          }
        />
      )}

      {!loading && !error && records.length > 0 && (
        <div className="stack-md">
          {records.map((rec) => (
            <Card key={rec.id} className="stack-sm">
              <div className="row-between">
                <div className="row-wrap">
                  <Badge
                    status={rec.type === 'decision' ? 'upcoming' : 'valid'}
                    label={rec.type === 'decision' ? 'Decision' : 'Learning'}
                  />
                  {rec.tags.map((tag) => (
                    <span key={tag} className="tag-chip">
                      #{tag}
                    </span>
                  ))}
                </div>
                <div className="row-wrap">
                  <Button variant="secondary" size="sm" onClick={() => openEdit(rec)}>
                    <Edit3 size={14} aria-hidden="true" />
                    <span>{en.common.edit}</span>
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => setDeleteTarget(rec)}>
                    <Trash2 size={14} aria-hidden="true" />
                    <span>{en.common.delete}</span>
                  </Button>
                </div>
              </div>

              <h2 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>{rec.title}</h2>
              <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{rec.note}</p>

              {rec.linkedDocumentTypeNames.length > 0 && (
                <div className="muted">
                  Linked: {rec.linkedDocumentTypeNames.join(', ')}
                </div>
              )}

              {rec.comparisonSnapshot && (
                <div
                  style={{
                    backgroundColor: 'var(--color-bg-subtle)',
                    padding: 'var(--space-3)',
                    borderRadius: 'var(--radius-sm)',
                  }}
                  className="stack-sm"
                >
                  <strong>
                    Immutable comparison snapshot (captured{' '}
                    {formatCalendarDate(rec.comparisonSnapshot.capturedAt)})
                  </strong>
                  <div className="grid-cards">
                    {rec.comparisonSnapshot.items.map((item) => (
                      <div
                        key={item.documentTypeId}
                        style={{
                          backgroundColor: 'var(--color-surface)',
                          padding: 'var(--space-3)',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--color-border)',
                          fontSize: 'var(--text-sm)',
                        }}
                      >
                        <div className="row-between">
                          <strong>{item.name}</strong>
                          <Badge status={item.status} />
                        </div>
                        <div className="muted">
                          Verified: {formatCalendarDate(item.lastVerified)}
                        </div>
                        <div>Validity: {item.validityRule}</div>
                        <div>Fee: {item.feeText}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={formOpen}
        title={editing ? 'Edit record' : 'New record'}
        onClose={() => setFormOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              {en.common.cancel}
            </Button>
            <Button variant="primary" type="submit" form="record-form" disabled={saving}>
              {saving ? 'Saving...' : en.common.save}
            </Button>
          </>
        }
      >
        <form id="record-form" onSubmit={handleSave} className="stack-md">
          <Select
            label="Type"
            value={recType}
            onChange={(e) => setRecType(e.target.value as RecordType)}
          >
            <option value="decision">Decision</option>
            <option value="learning">Learning note</option>
          </Select>
          <Input
            label="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <div className="field">
            <label className="field-label" htmlFor="record-note">
              Note
            </label>
            <textarea
              id="record-note"
              className="textarea"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              required
            />
          </div>
          <Input
            label="Tags (comma-separated)"
            placeholder="renewal, checklist, transport"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
          />
          <div className="field">
            <span className="field-label">Link document types</span>
            <div className="row-wrap">
              {docTypes.map((dt) => (
                <label
                  key={dt.id}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: 'var(--text-sm)' }}
                >
                  <input
                    type="checkbox"
                    checked={linkedIds.includes(dt.id)}
                    onChange={() => toggleLinked(dt.id)}
                  />
                  <span>{dt.name}</span>
                </label>
              ))}
            </div>
          </div>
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
          Delete record <strong>{deleteTarget?.title}</strong>?
        </p>
      </Modal>
    </div>
  );
}
