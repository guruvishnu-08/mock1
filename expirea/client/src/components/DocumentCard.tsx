import { Link } from 'react-router-dom';
import { ArrowRight, Check, Plus } from 'lucide-react';
import { MAX_COMPARE_ITEMS, type DocumentTypeDTO } from '@expirea/shared';
import { useCompare } from '../contexts/CompareContext';
import { useToast } from '../contexts/ToastContext';
import { Card } from './ui/Card';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';

export function DocumentCard({ doc }: { doc: DocumentTypeDTO }) {
  const { toggleSlug, hasSlug } = useCompare();
  const { notify } = useToast();
  const selected = hasSlug(doc.slug);

  const handleCompare = () => {
    const result = toggleSlug(doc.slug);
    if (result.full) {
      notify(`You can compare up to ${MAX_COMPARE_ITEMS} documents at once.`, 'info');
      return;
    }
    notify(
      result.added ? `Added ${doc.name} to compare.` : `Removed ${doc.name} from compare.`,
      'success',
    );
  };

  return (
    <Card interactive className="stack-md" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
        <Badge status="neutral" label={doc.category} />
        <div className="row-wrap">
          <Badge status={doc.status} />
          {doc.isStale && <Badge status="stale" />}
        </div>
      </div>

      <div className="stack-sm">
        <h3 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
          <Link to={`/documents/${doc.slug}`} style={{ textDecoration: 'none' }}>
            {doc.name}
          </Link>
        </h3>
        <p className="muted" style={{ margin: 0 }}>
          {doc.authority}
        </p>
      </div>

      <p style={{ margin: 0, fontSize: 'var(--text-sm)', flex: 1 }}>
        <strong>Validity:</strong>{' '}
        {doc.validityRule || 'Not yet verified'}
      </p>

      <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
        <Button
          variant={selected ? 'primary' : 'secondary'}
          size="sm"
          onClick={handleCompare}
          aria-pressed={selected}
        >
          {selected ? <Check size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}
          <span>{selected ? 'In compare' : 'Add to compare'}</span>
        </Button>

        <Link to={`/documents/${doc.slug}`} className="btn btn-ghost btn-sm">
          <span>Guidance</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}
