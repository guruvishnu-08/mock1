import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';
import {
  formatCalendarDate,
  type DocumentTypeDTO,
  type PaginatedResponse,
  type ReminderDTO,
  type UserDocumentDTO,
} from '@expirea/shared';
import { apiFetch } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { en } from '../locales/en';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { DocumentCard } from '../components/DocumentCard';

function LoggedOutHome() {
  const [docs, setDocs] = useState<DocumentTypeDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<PaginatedResponse<DocumentTypeDTO>>('/document-types?limit=6&sort=name')
      .then((res) => {
        if (active) setDocs(res.items);
      })
      .catch(() => {
        if (active) setError('Could not load the guidance catalog right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="stack-lg">
      <Card className="stack-md">
        <h1 className="page-title">{en.home.heroTitle}</h1>
        <p className="page-subtitle">{en.home.heroSubtitle}</p>
        <div className="row-wrap">
          <Link to="/documents" className="btn btn-primary">
            <span>{en.home.ctaBrowse}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link to="/assistant" className="btn btn-secondary">
            <Compass size={16} aria-hidden="true" />
            <span>{en.home.ctaWizard}</span>
          </Link>
          <Link to="/login" className="btn btn-ghost">
            {en.home.ctaLogin}
          </Link>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          {en.privacyNoticeShort}
        </p>
      </Card>

      <section className="stack-md">
        <div className="row-between">
          <h2 className="section-title" style={{ margin: 0 }}>
            {en.home.catalogPreview}
          </h2>
          <Link to="/documents">View all</Link>
        </div>

        {loading && (
          <div className="grid-cards">
            {[1, 2, 3].map((n) => (
              <Card key={n} className="stack-sm">
                <Skeleton height="1.2rem" width="40%" />
                <Skeleton height="1.4rem" width="75%" />
                <Skeleton height="2.5rem" />
              </Card>
            ))}
          </div>
        )}

        {error && <div className="alert-danger">{error}</div>}

        {!loading && !error && docs.length === 0 && (
          <EmptyState
            title="No guidance documents yet"
            description="Run the seed script or add document types in the admin console to populate the catalog."
          />
        )}

        {!loading && !error && docs.length > 0 && (
          <div className="grid-cards">
            {docs.map((doc) => (
              <DocumentCard key={doc.id} doc={doc} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function LoggedInDashboard({ userName }: { userName: string }) {
  const [docs, setDocs] = useState<UserDocumentDTO[]>([]);
  const [reminders, setReminders] = useState<ReminderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ items: UserDocumentDTO[] }>('/documents'),
      apiFetch<{ items: ReminderDTO[] }>('/reminders'),
    ])
      .then(([docRes, remRes]) => {
        if (!active) return;
        setDocs(docRes.items);
        setReminders(remRes.items.filter((r) => !r.dismissed));
      })
      .catch(() => {
        if (active) setError('Could not load your dashboard right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const counts = {
    expired: docs.filter((d) => d.status === 'expired').length,
    urgent: docs.filter((d) => d.status === 'urgent').length,
    upcoming: docs.filter((d) => d.status === 'upcoming').length,
    valid: docs.filter((d) => d.status === 'valid').length,
  };

  const nextDoc = docs[0] ?? null;

  return (
    <div className="stack-lg">
      <div className="page-header">
        <h1 className="page-title">{en.home.dashboardTitle}</h1>
        <p className="page-subtitle">
          Welcome back, {userName}. {en.reminderDisclaimer}
        </p>
      </div>

      {loading && (
        <div className="stack-md">
          <div className="grid-stats">
            {[1, 2, 3, 4].map((n) => (
              <Card key={n}>
                <Skeleton height="2.4rem" width="40%" />
              </Card>
            ))}
          </div>
          <Skeleton height="8rem" />
        </div>
      )}

      {error && <div className="alert-danger">{error}</div>}

      {!loading && !error && (
        <>
          <div className="grid-stats">
            <Card>
              <div className="stat-value" style={{ color: 'var(--status-expired-text)' }}>
                {counts.expired}
              </div>
              <div className="stat-label">{en.status.expired}</div>
            </Card>
            <Card>
              <div className="stat-value" style={{ color: 'var(--status-urgent-text)' }}>
                {counts.urgent}
              </div>
              <div className="stat-label">{en.status.urgent}</div>
            </Card>
            <Card>
              <div className="stat-value" style={{ color: 'var(--status-upcoming-text)' }}>
                {counts.upcoming}
              </div>
              <div className="stat-label">{en.status.upcoming}</div>
            </Card>
            <Card>
              <div className="stat-value" style={{ color: 'var(--status-valid-text)' }}>
                {counts.valid}
              </div>
              <div className="stat-label">{en.status.valid}</div>
            </Card>
          </div>

          {docs.length === 0 ? (
            <EmptyState
              title="No tracked documents yet"
              description="Add a document's issue and expiry date in My Documents (never enter ID numbers) to see status counts, next actions, and reminders."
              action={
                <div className="row-wrap" style={{ justifyContent: 'center' }}>
                  <Link to="/my-documents">
                    <Button variant="primary">Track your first document</Button>
                  </Link>
                  <Link to="/assistant">
                    <Button variant="secondary">{en.home.ctaWizard}</Button>
                  </Link>
                </div>
              }
            />
          ) : (
            <div className="stack-lg">
              {nextDoc && (
                <Card className="stack-sm">
                  <div className="row-between">
                    <h2 className="section-title" style={{ margin: 0 }}>
                      {en.home.nextAction}
                    </h2>
                    <Badge status={nextDoc.status} />
                  </div>
                  <p style={{ margin: 0 }}>
                    <strong>{nextDoc.nickname}</strong> ({nextDoc.documentTypeName}) — target date{' '}
                    <strong>{formatCalendarDate(nextDoc.expiryDate)}</strong> (
                    {nextDoc.daysRemaining < 0
                      ? `${Math.abs(nextDoc.daysRemaining)} days past`
                      : `${nextDoc.daysRemaining} days left`}
                    ).
                  </p>
                  <div className="row-wrap">
                    <Link
                      to={`/documents/${nextDoc.documentTypeSlug}`}
                      className="btn btn-primary btn-sm"
                    >
                      Open renewal guidance
                    </Link>
                    <Link to="/my-documents" className="btn btn-secondary btn-sm">
                      Manage My Documents
                    </Link>
                  </div>
                </Card>
              )}

              <section className="stack-sm">
                <h2 className="section-title">{en.home.upcomingList}</h2>
                <div className="stack-sm">
                  {docs.slice(0, 6).map((doc) => (
                    <Card key={doc.id} className="row-between">
                      <div className="stack-sm" style={{ gap: '0.15rem' }}>
                        <strong>{doc.nickname}</strong>
                        <span className="muted">
                          {doc.documentTypeName} · {formatCalendarDate(doc.expiryDate)} (
                          {doc.daysRemaining < 0
                            ? `${Math.abs(doc.daysRemaining)}d overdue`
                            : `${doc.daysRemaining}d left`}
                          )
                        </span>
                      </div>
                      <div className="row-wrap">
                        <Badge status={doc.status} />
                        <Link
                          to={`/documents/${doc.documentTypeSlug}`}
                          className="btn btn-ghost btn-sm"
                        >
                          Steps
                        </Link>
                      </div>
                    </Card>
                  ))}
                </div>
              </section>

              <section className="stack-sm">
                <h2 className="section-title">{en.home.timelineTitle}</h2>
                {reminders.length === 0 ? (
                  <p className="muted">No active reminders scheduled.</p>
                ) : (
                  <Card>
                    <ol className="timeline">
                      {reminders.slice(0, 6).map((rem) => (
                        <li key={rem.id} className="timeline-item">
                          <span className="timeline-dot" aria-hidden="true" />
                          <div className="row-between">
                            <div>
                              <strong>{formatCalendarDate(rem.triggerDate)}</strong> —{' '}
                              {rem.documentNickname} ({rem.offsetDays} days before)
                            </div>
                            <Badge status={rem.status} />
                          </div>
                        </li>
                      ))}
                    </ol>
                  </Card>
                )}
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function HomePage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="stack-md">
        <Skeleton height="2.5rem" width="50%" />
        <Skeleton height="8rem" />
      </div>
    );
  }

  return user ? <LoggedInDashboard userName={user.name} /> : <LoggedOutHome />;
}
