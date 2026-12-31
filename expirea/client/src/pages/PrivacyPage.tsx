import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, Trash2 } from 'lucide-react';
import { apiFetch, apiUrl } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';

export default function PrivacyPage() {
  const { user, clearLocalUser } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await apiFetch('/privacy/account', { method: 'DELETE' });
      clearLocalUser();
      setDeleteOpen(false);
      notify('Account and all personal data permanently deleted.', 'info');
      navigate('/');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete account.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="stack-lg">
      <div className="page-header">
        <h1 className="page-title">Privacy &amp; Your Data</h1>
        <p className="page-subtitle">
          Expirea is built for minimal data collection and full user control.
        </p>
      </div>

      <Card className="stack-sm">
        <h2 className="section-title" style={{ margin: 0 }}>
          What we never collect
        </h2>
        <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
          <li>No document numbers or policy numbers</li>
          <li>No ID scans, photos, or file uploads</li>
          <li>No Aadhaar, PAN, passport, or licence numbers</li>
          <li>No personal data written to server request logs</li>
        </ul>
      </Card>

      <Card className="stack-sm">
        <h2 className="section-title" style={{ margin: 0 }}>
          What we store for signed-in accounts
        </h2>
        <p style={{ margin: 0 }}>
          Your name, email, hashed password (bcrypt), httpOnly session token hash, tracked document
          nicknames and YYYY-MM-DD dates, decision/learning records, reminder preferences, and
          in-app reminder rows.
        </p>
      </Card>

      <Card className="stack-md">
        <h2 className="section-title" style={{ margin: 0 }}>
          Export or delete your data
        </h2>
        {!user ? (
          <p style={{ margin: 0 }}>
            <Link to="/login">Sign in</Link> to download a JSON export of your data or permanently
            delete your account.
          </p>
        ) : (
          <div className="row-wrap">
            <a
              href={apiUrl('/privacy/export')}
              className="btn btn-secondary"
              download="expirea-my-data.json"
            >
              <Download size={16} aria-hidden="true" />
              <span>Export my data (JSON)</span>
            </a>
            <Button variant="danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 size={16} aria-hidden="true" />
              <span>Delete my account</span>
            </Button>
          </div>
        )}
      </Card>

      <Modal
        open={deleteOpen}
        title="Delete account permanently?"
        onClose={() => setDeleteOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={confirmText !== 'DELETE' || deleting}
              onClick={handleDeleteAccount}
            >
              {deleting ? 'Deleting...' : 'Permanently delete'}
            </Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>
          This removes your account, tracked documents, records, reminders, and active sessions.
          Type <strong>DELETE</strong> to confirm.
        </p>
        <Input
          label="Confirmation"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder="DELETE"
        />
      </Modal>
    </div>
  );
}
