import { Info } from 'lucide-react';
import { en } from '../locales/en';

export function DisclaimerBanner({ text = en.disclaimer }: { text?: string }) {
  return (
    <div className="disclaimer-box" role="note">
      <Info size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
      <span>{text}</span>
    </div>
  );
}
