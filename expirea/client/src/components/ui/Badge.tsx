import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  HelpCircle,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { BadgeStatus } from '@expirea/shared';
import { en } from '../../locales/en';

export interface BadgeProps {
  status: BadgeStatus | 'neutral' | 'stale';
  label?: string;
}

const BADGE_CONFIG: Record<
  BadgeStatus | 'neutral' | 'stale',
  { defaultLabel: string; className: string; Icon: typeof AlertTriangle }
> = {
  expired: { defaultLabel: en.status.expired, className: 'badge-expired', Icon: XCircle },
  urgent: { defaultLabel: en.status.urgent, className: 'badge-urgent', Icon: AlertTriangle },
  upcoming: { defaultLabel: en.status.upcoming, className: 'badge-upcoming', Icon: CalendarClock },
  valid: { defaultLabel: en.status.valid, className: 'badge-valid', Icon: CheckCircle2 },
  verified: { defaultLabel: en.status.verified, className: 'badge-verified', Icon: ShieldCheck },
  unverified: { defaultLabel: en.status.unverified, className: 'badge-unverified', Icon: HelpCircle },
  stale: { defaultLabel: en.status.stale, className: 'badge-stale', Icon: AlertTriangle },
  neutral: { defaultLabel: '', className: 'badge-neutral', Icon: HelpCircle },
};

export function Badge({ status, label }: BadgeProps) {
  const { defaultLabel, className, Icon } = BADGE_CONFIG[status];
  return (
    <span className={`badge ${className}`}>
      {status !== 'neutral' && <Icon size={14} aria-hidden="true" />}
      <span>{label ?? defaultLabel}</span>
    </span>
  );
}
