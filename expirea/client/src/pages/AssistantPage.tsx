import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import {
  DEFAULT_STATUS_THRESHOLDS,
  addCalendarDays,
  evaluateExpiry,
  formatCalendarDate,
  isValidCalendarDate,
  todayCalendarDate,
  type CalendarDate,
  type DocumentTypeDTO,
  type PaginatedResponse,
} from '@expirea/shared';
import { apiFetch } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { en } from '../locales/en';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { DisclaimerBanner } from '../components/DisclaimerBanner';

export default function AssistantPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [docTypes, setDocTypes] = useState<DocumentTypeDTO[]>([]);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch<PaginatedResponse<DocumentTypeDTO>>('/document-types?limit=50')
      .then((res) => {
        setDocTypes(res.items);
        if (res.items[0]) setSelectedSlug(res.items[0].slug);
      })
      .catch(() => {
        notify('Could not load document types.', 'error');
      });
  }, [notify]);

  const selectedDoc = docTypes.find((d) => d.slug === selectedSlug) ?? null;
  const thresholds = user?.thresholds ?? DEFAULT_STATUS_THRESHOLDS;
  const result =
    selectedDoc && isValidCalendarDate(expiryDate)
      ? evaluateExpiry(expiryDate as CalendarDate, todayCalendarDate(), thresholds)
      : null;

  const branchMessage = (status: 'expired' | 'urgent' | 'upcoming' | 'valid') => {
    switch (status) {
      case 'expired':
        return 'Your recorded expiry date has passed. Check the official source immediately for lapse or renewal steps, and track the updated date once renewed.';
      case 'urgent':
        return 'Your recorded expiry date is within your urgent reminder window. Review the step-by-step checklist and prepare required items now.';
      case 'upcoming':
        return 'Your recorded expiry date is coming up soon. Save it to My Documents so you get reminders and can plan ahead calmly.';
      case 'valid':
        return 'Your recorded expiry date is outside the upcoming reminder window. Save it to My Documents to monitor future reminders automatically.';
    }
  };

  const handleSaveToTracker = async () => {
    if (!selectedDoc || !result) return;
    if (!user) {
      notify('Sign in to save this document to My Documents.', 'info');
      navigate('/login');
      return;
    }
    setSaving(true);
    try {
      const safeIssue = addCalendarDays(expiryDate as CalendarDate, -365);
      await apiFetch('/documents', {
        method: 'POST',
        body: JSON.stringify({
          documentTypeId: selectedDoc.id,
          nickname: `My ${selectedDoc.name}`,
          issueDate: safeIssue,
          expiryDate,
        }),
      });
      notify('Saved to My Documents.', 'success');
      navigate('/my-documents');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save document.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveToRecords = async () => {
    if (!selectedDoc || !result) return;
    if (!user) {
      notify('Sign in to save a note to Records.', 'info');
      navigate('/login');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/records', {
        method: 'POST',
        body: JSON.stringify({
          type: 'decision',
          title: `Next step plan: ${selectedDoc.name}`,
          note: `Checked date ${expiryDate} (${result.status}, ${result.daysRemaining} days remaining). Guidance status: ${selectedDoc.status}. ${branchMessage(result.status)}`,
          tags: ['next-step', selectedDoc.slug],
          linkedDocumentTypeIds: [selectedDoc.id],
        }),
      });
      notify('Saved plan to Records.', 'success');
      navigate('/records');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save record.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="stack-lg">
      <div className="page-header">
        <h1 className="page-title">What should I do?</h1>
        <p className="page-subtitle">
          A deterministic, rule-based helper using only your entered expiry date and stored
          guidance records. No AI-generated government advice.
        </p>
      </div>

      <DisclaimerBanner />

      <Card className="stack-md">
        <Select
          label="1. Pick a document type"
          value={selectedSlug}
          onChange={(e) => setSelectedSlug(e.target.value)}
        >
          {docTypes.map((dt) => (
            <option key={dt.id} value={dt.slug}>
              {dt.name} ({dt.status === 'verified' ? 'Verified' : 'Unverified'})
            </option>
          ))}
        </Select>

        <Input
          label="2. Enter the recorded expiry date (YYYY-MM-DD)"
          type="date"
          value={expiryDate}
          onChange={(e) => setExpiryDate(e.target.value)}
          hint={en.privacyNoticeShort}
        />
      </Card>

      {selectedDoc && result && (
        <Card className="stack-md">
          <div className="row-between">
            <h2 className="section-title" style={{ margin: 0 }}>
              3. Recommended next steps
            </h2>
            <div className="row-wrap">
              <Badge status={result.status} />
              <Badge status={selectedDoc.status} />
            </div>
          </div>

          <p style={{ margin: 0 }}>
            <strong>
              {result.daysRemaining < 0
                ? `${Math.abs(result.daysRemaining)} days overdue`
                : `${result.daysRemaining} days remaining`}
            </strong>{' '}
            until {formatCalendarDate(expiryDate as CalendarDate)}. {branchMessage(result.status)}
          </p>

          <p className="muted" style={{ margin: 0 }}>
            {en.reminderDisclaimer}
          </p>

          {selectedDoc.steps.length > 0 && (
            <div className="stack-sm">
              <strong>Guidance steps ({selectedDoc.status})</strong>
              <ol style={{ margin: 0, paddingLeft: '1.25rem' }}>
                {selectedDoc.steps.map((s) => (
                  <li key={s.order}>
                    <strong>{s.title}:</strong> {s.detail}
                  </li>
                ))}
              </ol>
            </div>
          )}

          <div className="stack-sm">
            <strong>Official links</strong>
            {selectedDoc.sources.length === 0 ? (
              <span className="muted">{en.status.notYetVerified}</span>
            ) : (
              <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
                {selectedDoc.sources.map((src) => (
                  <li key={src.sourceUrl}>
                    <a href={src.sourceUrl} target="_blank" rel="noopener noreferrer">
                      {src.sourceName} <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="row-wrap">
            <Button variant="primary" onClick={handleSaveToTracker} disabled={saving}>
              Save to My Documents
            </Button>
            <Button variant="secondary" onClick={handleSaveToRecords} disabled={saving}>
              Save to Records
            </Button>
            <Link to={`/documents/${selectedDoc.slug}`} className="btn btn-ghost">
              Open full guidance
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
}
