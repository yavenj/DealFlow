import React, { useState } from 'react';
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  Network,
  Send,
  X,
} from 'lucide-react';
import {
  Company,
  ConnectionRequest,
  MatchResult,
  RFQDocument,
} from '../types/dealflow';
import {
  generateConnectionIntro,
  generateRfqDocument,
} from '../engine/matchingEngine';
import { formatInr } from '../engine/domainTaxonomy';
import { VerificationBadge } from './VerificationBadge';
import { LocationMapCard } from './LocationMapCard';

interface MatchDetailDrawerProps {
  sourceCompany: Company;
  match: MatchResult;
  existingRequestCount: number;
  onClose: () => void;
  onSendRequest: (req: ConnectionRequest) => void;
  onOpenSynergyMap: (match: MatchResult) => void;
}

export const MatchDetailDrawer: React.FC<MatchDetailDrawerProps> = ({
  sourceCompany,
  match,
  existingRequestCount,
  onClose,
  onSendRequest,
  onOpenSynergyMap,
}) => {
  const target = match.targetCompany;
  const [composerMode, setComposerMode] = useState<'none' | 'intro' | 'rfq'>('none');
  const [showScoreMath, setShowScoreMath] = useState(false);

  const draft = generateConnectionIntro(sourceCompany, match);
  const initialRfq = generateRfqDocument(sourceCompany, match, existingRequestCount + 1);

  const [subject, setSubject] = useState(draft.subject);
  const [introMessage, setIntroMessage] = useState(draft.body);
  const [rfq, setRfq] = useState<RFQDocument>(initialRfq);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const includeRfq = composerMode === 'rfq';

    const pairSummary =
      match.direction === 'reverse'
        ? `Your Offer (${match.reverseMatchedOffer?.title}) ↔ Their Need (${match.reverseMatchedNeed?.title})`
        : `Your Need (${match.matchedNeed?.title}) ↔ Their Offer (${match.matchedOffer?.title})`;

    const newReq: ConnectionRequest = {
      id: `req-${Date.now()}`,
      fromCompanyId: sourceCompany.id,
      fromCompanyName: sourceCompany.name,
      toCompanyId: target.id,
      toCompanyName: target.name,
      direction: match.direction,
      matchScore: match.score,
      matchReasons: match.reasons,
      matchedPairSummary: pairSummary,
      subject,
      introMessage,
      status: 'Requested',
      estimatedMonthlyValueInr: match.estimatedMonthlyValueInr,
      rfq: includeRfq ? rfq : undefined,
      createdAt: now,
      updatedAt: now,
      timeline: [
        {
          at: now,
          actor: sourceCompany.name,
          event: includeRfq
            ? `Sent introduction with Smart RFQ ${rfq.rfqNumber}`
            : 'Sent connection introduction',
        },
      ],
    };

    onSendRequest(newReq);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      <div
        className="flex h-full w-full max-w-2xl flex-col border-l"
        style={{
          backgroundColor: 'var(--df-bg)',
          borderColor: 'var(--df-border-strong)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-start justify-between gap-4 border-b px-6 py-5"
          style={{ borderColor: 'var(--df-border)' }}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <VerificationBadge
                status={target.verification.status}
                dataSource={target.dataSource}
              />
              {match.direction === 'two_sided' && (
                <span
                  className="rounded-md px-2.5 py-0.5 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--df-accent-soft)',
                    color: 'var(--df-accent)',
                  }}
                >
                  Two-Sided Fit
                </span>
              )}
              {match.direction === 'reverse' && (
                <span
                  className="rounded-md px-2.5 py-0.5 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--df-secondary-soft)',
                    color: 'var(--df-secondary-accent)',
                  }}
                >
                  Reverse Opportunity
                </span>
              )}
            </div>
            <h2 className="mt-2 font-display text-[26px] font-semibold text-[var(--df-text-primary)]">
              {target.name}
            </h2>
            <p className="mt-1 text-[15px] text-[var(--df-text-secondary)]">
              {target.industry} · {target.city}, {target.state} · {target.years_active} yrs active ·{' '}
              {target.employees} employees
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              {match.qualified ? (
                <>
                  <div
                    className="font-mono-data text-2xl font-bold"
                    style={{ color: 'var(--df-accent)' }}
                  >
                    {match.score}%
                  </div>
                  <div className="text-sm text-[var(--df-text-secondary)]">Match</div>
                </>
              ) : (
                <span
                  className="rounded-md border px-2.5 py-1 font-mono-data text-sm font-semibold"
                  style={{ borderColor: 'var(--df-danger)', color: 'var(--df-danger)' }}
                >
                  Excluded
                </span>
              )}
            </div>
            <button
              onClick={onClose}
              aria-label="Close match details"
              className="rounded-lg p-1.5 text-[var(--df-text-secondary)] hover:text-[var(--df-text-primary)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6 text-base">
          {/* Requirement-to-Capability Mapping */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--df-text-secondary)]">
                Requirement-to-Capability Mapping
              </h3>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSynergyMap(match);
                }}
                className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
                style={{ color: 'var(--df-secondary-accent)' }}
              >
                <Network className="h-4 w-4" />
                <span>Open in Synergy Map →</span>
              </button>
            </div>

            {match.matchedNeed && match.matchedOffer && (
              <div className="df-surface rounded-xl p-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <div className="text-sm text-[var(--df-text-secondary)]">Your Requirement</div>
                    <div className="mt-1 font-semibold text-[var(--df-text-primary)]">
                      {match.matchedNeed.title}
                    </div>
                    <div className="mt-1 text-sm text-[var(--df-text-secondary)]">
                      {match.matchedNeed.quantity || 'Flexible quantity'} ·{' '}
                      {match.matchedNeed.delivery_region || 'Flexible region'}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-[var(--df-text-secondary)]">Their Capability</div>
                    <div
                      className="mt-1 font-semibold"
                      style={{ color: 'var(--df-accent)' }}
                    >
                      {match.matchedOffer.title}
                    </div>
                    <div className="mt-1 text-sm text-[var(--df-text-secondary)]">
                      MOQ {match.matchedOffer.min_order || 'Flexible'}
                      {match.matchedOffer.price_inr_per_unit
                        ? ` · ₹${match.matchedOffer.price_inr_per_unit[0]}–₹${match.matchedOffer.price_inr_per_unit[1]}/unit`
                        : ''}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {match.reverseMatchedNeed && match.reverseMatchedOffer && (
              <div
                className="df-surface rounded-xl p-4"
                style={{ borderColor: 'var(--df-secondary-accent)' }}
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <div
                      className="text-sm font-medium"
                      style={{ color: 'var(--df-secondary-accent)' }}
                    >
                      Their Requirement
                    </div>
                    <div className="mt-1 font-semibold text-[var(--df-text-primary)]">
                      {match.reverseMatchedNeed.title}
                    </div>
                    <div className="mt-1 text-sm text-[var(--df-text-secondary)]">
                      {match.reverseMatchedNeed.quantity || 'Recurring'} ·{' '}
                      {match.reverseMatchedNeed.delivery_region || target.state}
                    </div>
                  </div>
                  <div>
                    <div
                      className="text-sm font-medium"
                      style={{ color: 'var(--df-secondary-accent)' }}
                    >
                      Your Capability
                    </div>
                    <div className="mt-1 font-semibold text-[var(--df-text-primary)]">
                      {match.reverseMatchedOffer.title}
                    </div>
                    <div className="mt-1 text-sm text-[var(--df-text-secondary)]">
                      MOQ {match.reverseMatchedOffer.min_order || 'Flexible'}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Hard-Constraint Results & Exclusion Reasons */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--df-text-secondary)]">
              Mandatory Constraint Checks
            </h3>
            <div
              className="df-surface divide-y rounded-xl"
              style={{ borderColor: 'var(--df-border)' }}
            >
              {match.constraints.map((c) => (
                <div
                  key={c.name}
                  className="flex items-start justify-between gap-4 p-4 text-[15px]"
                >
                  <div>
                    <div className="flex items-center gap-2 font-semibold text-[var(--df-text-primary)]">
                      {c.passed ? (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0"
                          style={{ color: 'var(--df-success)' }}
                        />
                      ) : (
                        <Ban
                          className="h-4 w-4 shrink-0"
                          style={{ color: 'var(--df-danger)' }}
                        />
                      )}
                      <span>{c.name}</span>
                    </div>
                    <p className="mt-1 text-[15px] text-[var(--df-text-secondary)]">{c.detail}</p>
                  </div>
                  <div className="shrink-0 text-right font-mono-data text-sm">
                    <div
                      className="font-semibold"
                      style={{ color: c.passed ? 'var(--df-success)' : 'var(--df-danger)' }}
                    >
                      {c.passed ? 'PASSED' : 'FAILED'}
                    </div>
                    <div className="mt-0.5 text-[var(--df-text-secondary)]">{c.actual}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Contextual Opportunity Analysis & Score Breakdown */}
          <section className="df-surface rounded-xl p-4 text-[15px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[var(--df-text-secondary)]">
                  Illustrative commercial value:{' '}
                </span>
                <strong className="font-mono-data text-[var(--df-text-primary)]">
                  {formatInr(match.estimatedMonthlyValueInr)}/month
                </strong>
              </div>
              <button
                type="button"
                onClick={() => setShowScoreMath((v) => !v)}
                className="inline-flex items-center gap-1 text-sm font-medium hover:underline"
                style={{ color: 'var(--df-secondary-accent)' }}
              >
                <span>Score breakdown</span>
                <ChevronDown
                  className={`h-4 w-4 transition ${showScoreMath ? 'rotate-180' : ''}`}
                />
              </button>
            </div>

            {showScoreMath && (
              <div
                className="mt-4 grid grid-cols-2 gap-3 border-t pt-4 text-sm sm:grid-cols-3"
                style={{ borderColor: 'var(--df-border)' }}
              >
                <div>
                  <span className="text-[var(--df-text-secondary)]">Capability Fit</span>
                  <div className="font-mono-data font-semibold text-[var(--df-text-primary)]">
                    {match.breakdown.capabilityFit}/45
                  </div>
                </div>
                <div>
                  <span className="text-[var(--df-text-secondary)]">Two-Sided Fit</span>
                  <div className="font-mono-data font-semibold text-[var(--df-text-primary)]">
                    {match.breakdown.twoSidedSymmetry}/20
                  </div>
                </div>
                <div>
                  <span className="text-[var(--df-text-secondary)]">Commercial Terms</span>
                  <div className="font-mono-data font-semibold text-[var(--df-text-primary)]">
                    {match.breakdown.commercialCompatibility}/15
                  </div>
                </div>
                <div>
                  <span className="text-[var(--df-text-secondary)]">Trust Signal</span>
                  <div className="font-mono-data font-semibold text-[var(--df-text-primary)]">
                    {match.breakdown.trustSignal}/10
                  </div>
                </div>
                <div>
                  <span className="text-[var(--df-text-secondary)]">Proximity</span>
                  <div className="font-mono-data font-semibold text-[var(--df-text-primary)]">
                    {match.breakdown.regionalProximity}/10
                  </div>
                </div>
                <div>
                  <span className="text-[var(--df-text-secondary)]">Trust Index</span>
                  <div
                    className="font-mono-data font-semibold"
                    style={{ color: 'var(--df-secondary-accent)' }}
                  >
                    {match.trustScore}/100
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Trust & Verification Note */}
          <section className="df-surface rounded-xl p-4 text-[15px] text-[var(--df-text-secondary)]">
            <div className="font-semibold text-[var(--df-text-primary)]">
              Trust &amp; Verification Status
            </div>
            <p className="mt-1">{target.verification.evidenceNote}</p>
            <p className="mt-1.5 font-mono-data text-sm">
              Simulated reply rate: {target.verification.responseRatePct}% · Avg reply:{' '}
              {target.verification.avgResponseHours}h · Certs:{' '}
              {target.certifications.join(', ') || 'None declared'}
            </p>
          </section>

          {/* Partner Business Location & Interactive Map */}
          <LocationMapCard mode="single" company={target} compact />

          {/* Inline Connection + Contextual Smart RFQ Composer */}
          {match.qualified && composerMode !== 'none' && (
            <form
              id="drawer-connect-form"
              onSubmit={handleSubmit}
              className="df-surface space-y-4 rounded-2xl p-5"
              style={{ borderColor: 'var(--df-accent)' }}
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-semibold" style={{ color: 'var(--df-accent)' }}>
                  {composerMode === 'rfq'
                    ? `Introduction + Smart RFQ (${rfq.rfqNumber})`
                    : 'Editable Introduction'}
                </span>
                <button
                  type="button"
                  onClick={() => setComposerMode('none')}
                  className="text-sm font-medium text-[var(--df-text-secondary)] hover:text-[var(--df-text-primary)]"
                >
                  Cancel
                </button>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--df-text-secondary)]">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="df-input w-full rounded-xl px-3.5 py-2.5 text-base"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--df-text-secondary)]">
                  Message
                </label>
                <textarea
                  rows={6}
                  required
                  value={introMessage}
                  onChange={(e) => setIntroMessage(e.target.value)}
                  className="df-input w-full rounded-xl p-3.5 text-base leading-relaxed"
                />
              </div>

              {composerMode === 'rfq' && (
                <div
                  className="grid grid-cols-1 gap-3 border-t pt-4 sm:grid-cols-2"
                  style={{ borderColor: 'var(--df-border)' }}
                >
                  <div>
                    <label className="mb-1 block text-sm text-[var(--df-text-secondary)]">
                      Scope
                    </label>
                    <input
                      type="text"
                      value={rfq.itemTitle}
                      onChange={(e) => setRfq({ ...rfq, itemTitle: e.target.value })}
                      className="df-input w-full rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm text-[var(--df-text-secondary)]">
                      Quantity
                    </label>
                    <input
                      type="text"
                      value={rfq.quantity}
                      onChange={(e) => setRfq({ ...rfq, quantity: e.target.value })}
                      className="df-input w-full rounded-lg px-3 py-2 font-mono-data text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm text-[var(--df-text-secondary)]">
                      Target Price
                    </label>
                    <input
                      type="text"
                      value={rfq.targetUnitPriceInr}
                      onChange={(e) =>
                        setRfq({ ...rfq, targetUnitPriceInr: e.target.value })
                      }
                      className="df-input w-full rounded-lg px-3 py-2 font-mono-data text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm text-[var(--df-text-secondary)]">
                      Delivery Region
                    </label>
                    <input
                      type="text"
                      value={rfq.deliveryRegion}
                      onChange={(e) => setRfq({ ...rfq, deliveryRegion: e.target.value })}
                      className="df-input w-full rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-base font-semibold"
                  style={{
                    backgroundColor: 'var(--df-accent)',
                    color: 'var(--df-accent-ink)',
                  }}
                >
                  <Send className="h-4 w-4" />
                  <span>Send to {target.name}</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Bottom Sticky Action Bar */}
        {match.qualified && composerMode === 'none' && (
          <div
            className="df-surface flex flex-wrap items-center justify-between gap-3 border-x-0 border-b-0 px-6 py-4"
            style={{ borderColor: 'var(--df-border)' }}
          >
            <button
              type="button"
              onClick={() => setComposerMode('rfq')}
              className="df-surface inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-base font-semibold text-[var(--df-text-primary)] hover:border-[var(--df-secondary-accent)]"
            >
              <FileSpreadsheet
                className="h-4 w-4"
                style={{ color: 'var(--df-secondary-accent)' }}
              />
              <span>Create Smart RFQ</span>
            </button>

            <button
              type="button"
              onClick={() => setComposerMode('intro')}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-base font-semibold"
              style={{
                backgroundColor: 'var(--df-accent)',
                color: 'var(--df-accent-ink)',
              }}
            >
              <span>Request Connection</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
