import { useState } from 'react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { useToast } from '../contexts/ToastContext';

function StyleguideSpecimen({ theme }: { theme: 'light' | 'dark' }) {
  const [modalOpen, setModalOpen] = useState(false);
  const { notify } = useToast();

  return (
    <section
      className="theme-panel stack-lg"
      data-theme={theme}
      aria-label={`${theme} theme specimen`}
    >
      <div className="row-between">
        <h2 className="section-title" style={{ margin: 0 }}>
          {theme === 'light' ? 'Light theme' : 'Dark theme'}
        </h2>
        <Badge status="neutral" label={theme.toUpperCase()} />
      </div>

      <DisclaimerBanner />

      <div className="stack-sm">
        <h3 style={{ margin: 0, fontSize: 'var(--text-base)' }}>Status badges</h3>
        <div className="row-wrap">
          <Badge status="expired" />
          <Badge status="urgent" />
          <Badge status="upcoming" />
          <Badge status="valid" />
          <Badge status="unverified" />
          <Badge status="verified" />
          <Badge status="stale" />
        </div>
      </div>

      <div className="stack-sm">
        <h3 style={{ margin: 0, fontSize: 'var(--text-base)' }}>Buttons</h3>
        <div className="row-wrap">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="primary" disabled>
            Disabled
          </Button>
        </div>
      </div>

      <Card className="stack-md">
        <h3 style={{ margin: 0, fontSize: 'var(--text-base)' }}>Form controls</h3>
        <Input
          label="Nickname"
          placeholder="Example: Personal travel document"
          hint="Never enter document numbers."
        />
        <Input
          label="Invalid field example"
          defaultValue="Bad value"
          error="Expiry date must be after the issue date."
        />
        <Select label="Category" defaultValue="Transport">
          <option value="Transport">Transport</option>
          <option value="Travel & Identity">Travel &amp; Identity</option>
          <option value="Civic & Revenue">Civic &amp; Revenue</option>
        </Select>
      </Card>

      <div className="stack-sm">
        <h3 style={{ margin: 0, fontSize: 'var(--text-base)' }}>Modal &amp; Toast</h3>
        <div className="row-wrap">
          <Button variant="secondary" onClick={() => setModalOpen(true)}>
            Open modal
          </Button>
          <Button
            variant="secondary"
            onClick={() => notify(`Sample ${theme} toast notification`, 'success')}
          >
            Trigger toast
          </Button>
        </div>
        <Modal
          open={modalOpen}
          title={`Modal preview (${theme})`}
          onClose={() => setModalOpen(false)}
          footer={<Button onClick={() => setModalOpen(false)}>Close</Button>}
        >
          <p style={{ margin: 0 }}>
            Accessible modal with Escape-to-close and backdrop click dismissal.
          </p>
        </Modal>
      </div>

      <EmptyState
        title="No items yet"
        description="Empty states explain clearly what happens next and offer a simple action."
        action={
          <Button variant="secondary" size="sm">
            Sample action
          </Button>
        }
      />

      <Card className="stack-sm">
        <h3 style={{ margin: 0, fontSize: 'var(--text-base)' }}>Loading skeleton</h3>
        <Skeleton height="1.25rem" width="55%" />
        <Skeleton height="0.9rem" width="90%" />
        <Skeleton height="0.9rem" width="75%" />
      </Card>
    </section>
  );
}

export default function StyleguidePage() {
  return (
    <div className="stack-lg">
      <div className="page-header">
        <h1 className="page-title">Design System &amp; Styleguide</h1>
        <p className="page-subtitle">
          Calm, trustworthy, high-contrast components rendered in both light and dark themes.
          Designed mobile-first to fit cleanly at 360px width without horizontal overflow.
        </p>
      </div>

      <div className="stack-lg">
        <StyleguideSpecimen theme="light" />
        <StyleguideSpecimen theme="dark" />
      </div>
    </div>
  );
}
