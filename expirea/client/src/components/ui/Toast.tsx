import { X } from 'lucide-react';
import { Button } from './Button';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

export function Toast({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      className={`toast toast-${item.tone}`}
      role={item.tone === 'error' ? 'alert' : 'status'}
      aria-live={item.tone === 'error' ? 'assertive' : 'polite'}
    >
      <span>{item.message}</span>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onDismiss(item.id)}
        aria-label="Dismiss notification"
        style={{ minHeight: '28px', padding: '0 6px' }}
      >
        <X size={14} aria-hidden="true" />
      </Button>
    </div>
  );
}
