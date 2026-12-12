import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Info,
  Network,
  Star,
  X,
} from 'lucide-react';
import { Company, MatchResult } from '../types/dealflow';
import {
  DEFAULT_FILTERS,
  evaluateMatchesForCompany,
} from '../engine/matchingEngine';
import { formatInr, parseQuantityString } from '../engine/domainTaxonomy';

interface SynergyMapModalProps {
  companies: Company[];
  initialSourceId: string;
  initialTargetId: string;
  onClose: () => void;
  onViewMatch: (match: MatchResult) => void;
}

interface FinancialProjection {
  hasEnoughData: boolean;
  sourceNetMonthlyInr: number;
  partnerNetMonthlyInr: number;
  collaborativeMonthlyInr: number;
  sourceFormulaText: string;
  collaborativeNote: string;
}

function computeSynergyProjection(
  source: Company,
  target: Company,
  match: MatchResult | null
): FinancialProjection {
  if (!match || !match.qualified) {
    return {
      hasEnoughData: false,
      sourceNetMonthlyInr: 0,
      partnerNetMonthlyInr: 0,
      collaborativeMonthlyInr: 0,
      sourceFormulaText: 'Insufficient data to estimate',
      collaborativeNote:
        'A qualified commercial fit is required before estimating relationship economics.',
    };
  }

  // Forward unit-pricing / procurement optimization projection
  if (match.matchedNeed && match.matchedOffer) {
    const qty =
      match.matchedNeed.quantityParsed ??
      parseQuantityString(match.matchedNeed.quantity);
    const budget = match.matchedNeed.budget_inr_per_unit;
    const price = match.matchedOffer.price_inr_per_unit;

    if (qty && budget && price) {
      const overlapMid = (Math.max(budget[0], price[0]) + Math.min(budget[1], price[1])) / 2;
      const buyerCeiling = budget[1];
      const grossMonthlySaving = Math.max(0, (buyerCeiling - overlapMid) * qty.value);
      const buyerTransactionCost = Math.round(overlapMid * qty.value * 0.03);
      const sourceNet = Math.max(0, Math.round(grossMonthlySaving - buyerTransactionCost));

      // Supplier incremental margin (~14% gross margin minus ~4% fulfillment/freight overhead)
      const supplierRevenue = overlapMid * qty.value;
      const partnerNet = Math.round(supplierRevenue * 0.14 - supplierRevenue * 0.04);

      // Collaborative profit avoids double counting by adding distinct buyer savings + supplier net margin + 2-sided bonus if applicable
      let twoSidedAddition = 0;
      if (match.direction === 'two_sided' && match.reverseMatchedNeed) {
        const revQty =
          match.reverseMatchedNeed.quantityParsed ??
          parseQuantityString(match.reverseMatchedNeed.quantity);
        if (revQty) {
          const kg = revQty.unit === 'tonnes' ? revQty.value * 1000 : revQty.value;
          twoSidedAddition = Math.round(kg * 18); // ~₹18/kg net conversion synergy
        }
      }

      const collaborative = sourceNet + partnerNet + twoSidedAddition;

      return {
        hasEnoughData: true,
        sourceNetMonthlyInr: sourceNet,
        partnerNetMonthlyInr: partnerNet,
        collaborativeMonthlyInr: collaborative,
        sourceFormulaText: `${qty.value.toLocaleString('en-IN')} ${qty.unit}/mo × ₹${(
          buyerCeiling - overlapMid
        ).toFixed(2)} unit saving vs. budget ceiling − ₹${buyerTransactionCost.toLocaleString(
          'en-IN'
        )} estimated QA/coordination cost`,
        collaborativeNote:
          'Combines buyer unit-cost savings and supplier net manufacturing margin without double-counting the underlying transaction value.',
      };
    }
  }

  // Reverse contract-manufacturing capacity projection
  if (match.reverseMatchedNeed && match.reverseMatchedOffer) {
    const qty =
      match.reverseMatchedNeed.quantityParsed ??
      parseQuantityString(match.reverseMatchedNeed.quantity);
    if (qty) {
      const kg = qty.unit === 'tonnes' ? qty.value * 1000 : qty.value;
      const estRevenue = kg * 135;
      const estConversionCost = kg * 111; // raw material, frying oil, labor, overhead
      const sourceNet = Math.round(estRevenue - estConversionCost);
      const partnerNet = Math.round(kg * 16); // D2C brand net retail margin uplift from outsourced line
      return {
        hasEnoughData: true,
        sourceNetMonthlyInr: sourceNet,
        partnerNetMonthlyInr: partnerNet,
        collaborativeMonthlyInr: sourceNet + partnerNet,
        sourceFormulaText: `${kg.toLocaleString('en-IN')} kg/mo contract output × ₹135/kg revenue − ₹111/kg estimated production & overhead cost`,
        collaborativeNote: `Distinct economic gains: ${source.name} monetizes spare line capacity while ${target.name} avoids capex.`,
      };
    }
  }

  return {
    hasEnoughData: false,
    sourceNetMonthlyInr: 0,
    partnerNetMonthlyInr: 0,
    collaborativeMonthlyInr: 0,
    sourceFormulaText: 'Insufficient data to estimate',
    collaborativeNote:
      'Add explicit unit pricing and monthly volume in both company profiles to generate a financial projection.',
  };
}

export const SynergyMapModal: React.FC<SynergyMapModalProps> = ({
  companies,
  initialSourceId,
  initialTargetId,
  onClose,
  onViewMatch,
}) => {
  const [sourceId, setSourceId] = useState(initialSourceId);
  const [targetId, setTargetId] = useState(initialTargetId);
  const [hoveredNode, setHoveredNode] = useState<'source' | 'target' | 'link' | null>(null);

  const sourceCompany = useMemo(
    () => companies.find((c) => c.id === sourceId) ?? companies[0],
    [companies, sourceId]
  );
  const targetCompany = useMemo(
    () =>
      companies.find((c) => c.id === targetId && c.id !== sourceCompany.id) ??
      companies.find((c) => c.id !== sourceCompany.id) ??
      companies[0],
    [companies, targetId, sourceCompany.id]
  );

  const pairMatch = useMemo(() => {
    const res = evaluateMatchesForCompany(sourceCompany, companies, DEFAULT_FILTERS);
    return (
      res.qualified.find((m) => m.targetCompany.id === targetCompany.id) ??
      res.reverseQualified.find((m) => m.targetCompany.id === targetCompany.id) ??
      res.excluded.find((m) => m.targetCompany.id === targetCompany.id) ??
      null
    );
  }, [sourceCompany, targetCompany, companies]);

  const projection = useMemo(
    () => computeSynergyProjection(sourceCompany, targetCompany, pairMatch),
    [sourceCompany, targetCompany, pairMatch]
  );

  const compatPct = pairMatch?.qualified ? pairMatch.score : 0;
  const maxBar = Math.max(
    1,
    projection.collaborativeMonthlyInr,
    projection.sourceNetMonthlyInr,
    projection.partnerNetMonthlyInr
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl border p-6 sm:p-8"
        style={{
          backgroundColor: 'var(--df-bg)',
          borderColor: 'var(--df-border-strong)',
        }}
      >
        {/* Header */}
        <div
          className="flex flex-wrap items-start justify-between gap-4 border-b pb-5"
          style={{ borderColor: 'var(--df-border)' }}
        >
          <div>
            <div
              className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wider"
              style={{ color: 'var(--df-secondary-accent)' }}
            >
              <Network className="h-4 w-4" />
              <span>The Synergy Map</span>
            </div>
            <h2 className="mt-1 font-display text-[28px] font-semibold text-[var(--df-text-primary)] sm:text-[34px]">
              Partnership Value &amp; Compatibility Intelligence
            </h2>
            <p className="mt-1 text-[15px] text-[var(--df-text-secondary)]">
              Explore how two businesses complement each other across compatibility, projected profit, and feedback.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Synergy Map"
            className="rounded-lg p-2 text-[var(--df-text-secondary)] hover:bg-black/10 hover:text-[var(--df-text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Interactive Company Pair Selector */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--df-text-secondary)]">
              First Business
            </label>
            <select
              aria-label="Select first business for Synergy Map"
              value={sourceCompany.id}
              onChange={(e) => setSourceId(e.target.value)}
              className="df-input w-full rounded-xl px-3.5 py-2.5 text-base font-medium"
            >
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.city}, {c.state})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--df-text-secondary)]">
              Partner Business (e.g., PackPro Industries, Narmada Flexipack)
            </label>
            <select
              aria-label="Select partner business for Synergy Map"
              value={targetCompany.id}
              onChange={(e) => setTargetId(e.target.value)}
              className="df-input w-full rounded-xl px-3.5 py-2.5 text-base font-medium"
            >
              {companies
                .filter((c) => c.id !== sourceCompany.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.city}, {c.state})
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Interactive Connected Business Nodes Diagram */}
        <div className="df-surface relative mt-6 rounded-2xl p-6">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-11">
            {/* Source Node */}
            <div
              onMouseEnter={() => setHoveredNode('source')}
              onMouseLeave={() => setHoveredNode(null)}
              className="df-card cursor-default rounded-xl p-5 lg:col-span-4"
              style={{
                borderColor:
                  hoveredNode === 'source' ? 'var(--df-accent)' : 'var(--df-border-strong)',
              }}
            >
              <div className="text-sm font-medium text-[var(--df-text-secondary)]">
                {sourceCompany.industry}
              </div>
              <div className="mt-1 font-display text-[22px] font-semibold text-[var(--df-text-primary)]">
                {sourceCompany.name}
              </div>
              <div className="mt-1 text-sm text-[var(--df-text-secondary)]">
                {sourceCompany.city}, {sourceCompany.state}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {sourceCompany.certifications.map((cert) => (
                  <span
                    key={cert}
                    className="rounded-md px-2 py-0.5 font-mono-data text-sm"
                    style={{
                      backgroundColor: 'var(--df-accent-soft)',
                      color: 'var(--df-accent)',
                    }}
                  >
                    {cert}
                  </span>
                ))}
              </div>
            </div>

            {/* Interactive SVG Connection Arc & Compatibility Hub */}
            <div
              onMouseEnter={() => setHoveredNode('link')}
              onMouseLeave={() => setHoveredNode(null)}
              className="flex flex-col items-center justify-center lg:col-span-3"
            >
              <svg
                viewBox="0 0 220 90"
                className="h-24 w-full max-w-[240px]"
                aria-label="Business compatibility connection graph"
              >
                <defs>
                  <linearGradient id="synergyFlow" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="var(--df-accent)" />
                    <stop offset="100%" stopColor="var(--df-secondary-accent)" />
                  </linearGradient>
                </defs>
                <path
                  d="M 10 45 Q 110 8 210 45"
                  fill="none"
                  stroke="url(#synergyFlow)"
                  strokeWidth={pairMatch?.qualified ? 3 : 1.5}
                  strokeDasharray={pairMatch?.qualified ? '6 4' : '4 4'}
                  opacity={pairMatch?.qualified ? 0.95 : 0.4}
                >
                  {pairMatch?.qualified && (
                    <animate
                      attributeName="stroke-dashoffset"
                      from="20"
                      to="0"
                      dur="1.6s"
                      repeatCount="indefinite"
                    />
                  )}
                </path>
                {pairMatch?.direction === 'two_sided' && (
                  <path
                    d="M 210 45 Q 110 82 10 45"
                    fill="none"
                    stroke="var(--df-secondary-accent)"
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                    opacity="0.85"
                  >
                    <animate
                      attributeName="stroke-dashoffset"
                      from="0"
                      to="20"
                      dur="1.6s"
                      repeatCount="indefinite"
                    />
                  </path>
                )}
                <circle
                  cx="110"
                  cy="45"
                  r="32"
                  fill="var(--df-bg-secondary)"
                  stroke={pairMatch?.qualified ? 'var(--df-accent)' : 'var(--df-danger)'}
                  strokeWidth="2.5"
                />
                <text
                  x="110"
                  y="49"
                  textAnchor="middle"
                  className="font-mono-data"
                  fill="var(--df-text-primary)"
                  fontSize="16"
                  fontWeight="700"
                >
                  {pairMatch?.qualified ? `${compatPct}%` : 'N/A'}
                </text>
              </svg>
              <div className="mt-1 text-center text-sm font-medium text-[var(--df-text-secondary)]">
                {pairMatch?.qualified
                  ? pairMatch.direction === 'two_sided'
                    ? 'Two-sided mutual fit'
                    : pairMatch.direction === 'reverse'
                    ? 'Reverse capacity fit'
                    : 'Qualified supplier fit'
                  : pairMatch
                  ? 'Hard constraint excluded'
                  : 'No direct match pair'}
              </div>
            </div>

            {/* Target Node */}
            <div
              onMouseEnter={() => setHoveredNode('target')}
              onMouseLeave={() => setHoveredNode(null)}
              className="df-card cursor-default rounded-xl p-5 lg:col-span-4"
              style={{
                borderColor:
                  hoveredNode === 'target'
                    ? 'var(--df-secondary-accent)'
                    : 'var(--df-border-strong)',
              }}
            >
              <div className="text-sm font-medium text-[var(--df-text-secondary)]">
                {targetCompany.industry}
              </div>
              <div className="mt-1 font-display text-[22px] font-semibold text-[var(--df-text-primary)]">
                {targetCompany.name}
              </div>
              <div className="mt-1 text-sm text-[var(--df-text-secondary)]">
                {targetCompany.city}, {targetCompany.state}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {targetCompany.certifications.length > 0 ? (
                  targetCompany.certifications.map((cert) => (
                    <span
                      key={cert}
                      className="rounded-md px-2 py-0.5 font-mono-data text-sm"
                      style={{
                        backgroundColor: 'var(--df-secondary-soft)',
                        color: 'var(--df-secondary-accent)',
                      }}
                    >
                      {cert}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-[var(--df-text-secondary)]">
                    No certifications listed
                  </span>
                )}
              </div>
            </div>
          </div>

          {hoveredNode && (
            <div
              className="mt-4 rounded-lg border px-4 py-2.5 text-sm text-[var(--df-text-secondary)]"
              style={{ borderColor: 'var(--df-border)', backgroundColor: 'var(--df-bg)' }}
            >
              {hoveredNode === 'source' &&
                `${sourceCompany.name} brings ${sourceCompany.offers.length} offer(s) and ${sourceCompany.needs.length} requirement(s).`}
              {hoveredNode === 'target' &&
                `${targetCompany.name} brings ${targetCompany.offers.length} offer(s) and ${targetCompany.needs.length} requirement(s).`}
              {hoveredNode === 'link' &&
                (pairMatch?.qualified
                  ? `Compatibility ${compatPct}% across capability, location, certifications, and commercial terms.`
                  : 'Inspect the constraints below to see why this pair did not qualify.')}
            </div>
          )}
        </div>

        {/* 4 Dimensions Grid */}
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* A. Business Compatibility */}
          <div className="df-surface rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[21px] font-semibold text-[var(--df-text-primary)]">
                A. Business Compatibility
              </h3>
              <span
                className="font-mono-data text-xl font-bold"
                style={{ color: 'var(--df-accent)' }}
              >
                {pairMatch?.qualified ? `${compatPct}%` : 'Excluded'}
              </span>
            </div>

            {pairMatch ? (
              <div className="mt-4 space-y-3 text-[15px]">
                {[
                  ['Requirement-to-Capability Fit', pairMatch.breakdown.capabilityFit, 45],
                  ['Reciprocal Business Needs', pairMatch.breakdown.twoSidedSymmetry, 20],
                  ['Commercial & Capacity Fit', pairMatch.breakdown.commercialCompatibility, 15],
                  ['Location & Proximity', pairMatch.breakdown.regionalProximity, 10],
                ].map(([label, val, max]) => (
                  <div key={String(label)}>
                    <div className="flex justify-between text-sm text-[var(--df-text-secondary)]">
                      <span>{label}</span>
                      <span className="font-mono-data font-semibold text-[var(--df-text-primary)]">
                        {val}/{max}
                      </span>
                    </div>
                    <div
                      className="mt-1.5 h-2 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: 'var(--df-bg)' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(Number(val) / Number(max)) * 100}%`,
                          backgroundColor: 'var(--df-accent)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-[15px] text-[var(--df-text-secondary)]">
                No overlapping offer/need domain found between these two companies.
              </p>
            )}
          </div>

          {/* B & C. Net Business Profit + Collaborative Profit (Projected) */}
          <div className="df-surface rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-[21px] font-semibold text-[var(--df-text-primary)]">
                B &amp; C. Economic Projections
              </h3>
              <span
                className="inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-sm font-medium"
                style={{
                  borderColor: 'var(--df-warning)',
                  color: 'var(--df-warning)',
                }}
              >
                <Info className="h-3.5 w-3.5" />
                Illustrative projections
              </span>
            </div>

            {!projection.hasEnoughData ? (
              <div
                className="mt-4 rounded-xl border p-4 text-[15px]"
                style={{ borderColor: 'var(--df-border)', backgroundColor: 'var(--df-bg)' }}
              >
                <div className="font-semibold text-[var(--df-text-primary)]">
                  Insufficient data to estimate
                </div>
                <p className="mt-1 text-[var(--df-text-secondary)]">
                  {projection.collaborativeNote}
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-4 text-[15px]">
                {/* Visual Comparison Bars */}
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="text-[var(--df-text-secondary)]">
                        Net Business Profit ({sourceCompany.name})
                      </span>
                      <span className="font-mono-data font-semibold text-[var(--df-text-primary)]">
                        {formatInr(projection.sourceNetMonthlyInr)}/mo
                      </span>
                    </div>
                    <div
                      className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: 'var(--df-bg)' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(projection.sourceNetMonthlyInr / maxBar) * 100}%`,
                          backgroundColor: 'var(--df-accent)',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="text-[var(--df-text-secondary)]">
                        Net Business Profit ({targetCompany.name})
                      </span>
                      <span className="font-mono-data font-semibold text-[var(--df-text-primary)]">
                        {formatInr(projection.partnerNetMonthlyInr)}/mo
                      </span>
                    </div>
                    <div
                      className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: 'var(--df-bg)' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(projection.partnerNetMonthlyInr / maxBar) * 100}%`,
                          backgroundColor: 'var(--df-secondary-accent)',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold text-[var(--df-text-primary)]">
                        Collaborative Profit (Combined, No Double-Counting)
                      </span>
                      <span
                        className="font-mono-data font-bold"
                        style={{ color: 'var(--df-success)' }}
                      >
                        {formatInr(projection.collaborativeMonthlyInr)}/mo
                      </span>
                    </div>
                    <div
                      className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: 'var(--df-bg)' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(projection.collaborativeMonthlyInr / maxBar) * 100}%`,
                          backgroundColor: 'var(--df-success)',
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div
                  className="rounded-xl border p-3.5 text-sm text-[var(--df-text-secondary)]"
                  style={{ borderColor: 'var(--df-border)', backgroundColor: 'var(--df-bg)' }}
                >
                  <div>
                    <strong className="text-[var(--df-text-primary)]">Assumptions:</strong>{' '}
                    {projection.sourceFormulaText}
                  </div>
                  <div className="mt-1.5">
                    <strong className="text-[var(--df-text-primary)]">Methodology:</strong>{' '}
                    {projection.collaborativeNote} Projections are illustrative estimates, not guaranteed financial outcomes.
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* D. Feedback Intelligence & "Why This Partnership Could Work" */}
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="df-surface rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-[21px] font-semibold text-[var(--df-text-primary)]">
                D. Feedback Intelligence
              </h3>
              <span
                className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-sm font-medium"
                style={{
                  borderColor: 'var(--df-secondary-accent)',
                  color: 'var(--df-secondary-accent)',
                }}
              >
                <FlaskConical className="h-3.5 w-3.5" />
                Simulated demo feedback
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div
                className="rounded-xl border p-3"
                style={{ borderColor: 'var(--df-border)', backgroundColor: 'var(--df-bg)' }}
              >
                <div className="flex items-center justify-center gap-1 font-mono-data text-xl font-bold text-[var(--df-text-primary)]">
                  <Star className="h-4 w-4 fill-current text-[#F5B749]" />
                  {targetCompany.verification.avgRating > 0
                    ? targetCompany.verification.avgRating
                    : '—'}
                </div>
                <div className="mt-1 text-sm text-[var(--df-text-secondary)]">Avg rating</div>
              </div>
              <div
                className="rounded-xl border p-3"
                style={{ borderColor: 'var(--df-border)', backgroundColor: 'var(--df-bg)' }}
              >
                <div className="font-mono-data text-xl font-bold text-[var(--df-text-primary)]">
                  {targetCompany.verification.profileReviewsCount}
                </div>
                <div className="mt-1 text-sm text-[var(--df-text-secondary)]">Reviews</div>
              </div>
              <div
                className="rounded-xl border p-3"
                style={{ borderColor: 'var(--df-border)', backgroundColor: 'var(--df-bg)' }}
              >
                <div
                  className="font-mono-data text-xl font-bold"
                  style={{ color: 'var(--df-success)' }}
                >
                  {targetCompany.verification.responseRatePct}%
                </div>
                <div className="mt-1 text-sm text-[var(--df-text-secondary)]">Reply rate</div>
              </div>
            </div>
            <p className="mt-3 text-sm text-[var(--df-text-secondary)]">
              Typical response within {targetCompany.verification.avgResponseHours} hours. Figures above come from synthetic demo telemetry and are not real third-party reviews.
            </p>
          </div>

          <div className="df-surface rounded-2xl p-5">
            <h3 className="font-display text-[21px] font-semibold text-[var(--df-text-primary)]">
              Why this partnership could work
            </h3>
            {pairMatch ? (
              <ul className="mt-4 space-y-2.5 text-[15px] text-[var(--df-text-secondary)]">
                {(pairMatch.qualified ? pairMatch.reasons : pairMatch.excludedReasons).map(
                  (reason, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      {pairMatch.qualified ? (
                        <CheckCircle2
                          className="mt-1 h-4 w-4 shrink-0"
                          style={{ color: 'var(--df-success)' }}
                        />
                      ) : (
                        <AlertCircle
                          className="mt-1 h-4 w-4 shrink-0"
                          style={{ color: 'var(--df-danger)' }}
                        />
                      )}
                      <span>{reason}</span>
                    </li>
                  )
                )}
              </ul>
            ) : (
              <p className="mt-3 text-[15px] text-[var(--df-text-secondary)]">
                Select a partner with a complementary need or offer to view engine factors.
              </p>
            )}

            {pairMatch && pairMatch.qualified && (
              <div className="mt-5 flex justify-end">
                <button
                  onClick={() => {
                    onClose();
                    onViewMatch(pairMatch);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-base font-semibold"
                  style={{
                    backgroundColor: 'var(--df-accent)',
                    color: 'var(--df-accent-ink)',
                  }}
                >
                  <span>Connect or Send Smart RFQ</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
