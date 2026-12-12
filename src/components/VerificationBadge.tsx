import React from 'react';
import { AlertTriangle, FlaskConical, ShieldCheck } from 'lucide-react';
import { DataSourceOrigin, VerificationStatus } from '../types/dealflow';

interface VerificationBadgeProps {
  status: VerificationStatus;
  dataSource: DataSourceOrigin;
  compact?: boolean;
}

export const VerificationBadge: React.FC<VerificationBadgeProps> = ({
  status,
  dataSource,
  compact = false,
}) => {
  const originLabel =
    dataSource === 'hacknova_starter'
      ? 'Starter Seed'
      : dataSource === 'synthetic_seed'
      ? 'Synthetic Demo'
      : 'User Profile';

  if (status === 'verified_demo_registry') {
    return (
      <span
        title="Fictional demo dataset: simulated registry & certification format verified"
        className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-sm font-medium"
        style={{
          borderColor: 'var(--df-success)',
          color: 'var(--df-success)',
          backgroundColor: 'color-mix(in srgb, var(--df-success) 10%, transparent)',
        }}
      >
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
        {compact ? 'Demo Verified' : `${originLabel} · Simulated Verified`}
      </span>
    );
  }

  if (status === 'user_declared') {
    return (
      <span
        title="Entered by user in this session; self-declared and unverified"
        className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-sm font-medium"
        style={{
          borderColor: 'var(--df-secondary-accent)',
          color: 'var(--df-secondary-accent)',
          backgroundColor: 'var(--df-secondary-soft)',
        }}
      >
        <FlaskConical className="h-3.5 w-3.5 shrink-0" />
        {compact ? 'Self-Declared' : 'User Entered · Unverified'}
      </span>
    );
  }

  return (
    <span
      title="Unverified claim — no supporting registry or certification record"
      className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-sm font-medium"
      style={{
        borderColor: 'var(--df-warning)',
        color: 'var(--df-warning)',
        backgroundColor: 'color-mix(in srgb, var(--df-warning) 10%, transparent)',
      }}
    >
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
      {compact ? 'Unverified' : `${originLabel} · Unverified`}
    </span>
  );
};
