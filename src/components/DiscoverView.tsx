import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Ban,
  Check,
  ChevronDown,
  Columns3,
  Network,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  Company,
  MatchFilters,
  MatchResult,
} from '../types/dealflow';
import { ALL_CERTIFICATIONS, INDIAN_STATES, formatInr } from '../engine/domainTaxonomy';
import { LandingSections } from './LandingSections';

interface DiscoverViewProps {
  activeCompany: Company;
  allIndustries: string[];
  filters: MatchFilters;
  onChangeFilters: (next: MatchFilters) => void;
  qualifiedMatches: MatchResult[];
  reverseMatches: MatchResult[];
  excludedMatches: MatchResult[];
  compareIds: string[];
  onToggleCompare: (companyId: string) => void;
  onOpenComparisonModal: () => void;
  onViewMatch: (match: MatchResult) => void;
  onOpenSynergyMap: (match?: MatchResult) => void;
  onOpenZeyn: () => void;
  onRunNaturalLanguageQuery: (queryText: string) => void;
  lastQuerySummary: string | null;
  onClearQuerySummary: () => void;
}

function buildOneSentenceSummary(match: MatchResult): string {
  const target = match.targetCompany;
  if (match.direction === 'reverse' && match.reverseMatchedNeed) {
    return `${target.name} needs ${match.reverseMatchedNeed.title.toLowerCase()} in ${
      match.reverseMatchedNeed.delivery_region || target.state
    }, matching your spare capacity.`;
  }
  const offerTitle = match.matchedOffer?.title.toLowerCase() || 'commercial supply';
  const region = match.matchedNeed?.delivery_region || target.state;
  const twoSidedNote =
    match.direction === 'two_sided' && match.reverseMatchedNeed
      ? ` They also need ${match.reverseMatchedNeed.title.toLowerCase()}.`
      : '';
  return `Supplies ${offerTitle} across ${region} and passes all mandatory requirements.${twoSidedNote}`;
}

function pickCompatibilityIndicators(match: MatchResult): string[] {
  const pills: string[] = [];
  if (match.direction === 'two_sided') pills.push('Two-sided fit');
  for (const c of match.constraints) {
    if (!c.passed) continue;
    if (c.name === 'Delivery Region') pills.push(`Serves ${c.required}`);
    else if (c.name === 'Certifications') pills.push(c.required);
    else if (c.name === 'Budget Range') pills.push(c.actual);
    else if (c.name === 'Minimum Order Quantity') pills.push('MOQ fit');
  }
  if (pills.length < 2 && match.targetCompany.certifications.length > 0) {
    pills.push(match.targetCompany.certifications[0]);
  }
  return Array.from(new Set(pills)).slice(0, 3);
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  activeCompany,
  allIndustries,
  filters,
  onChangeFilters,
  qualifiedMatches,
  reverseMatches,
  excludedMatches,
  compareIds,
  onToggleCompare,
  onOpenComparisonModal,
  onViewMatch,
  onOpenSynergyMap,
  onOpenZeyn,
  onRunNaturalLanguageQuery,
  lastQuerySummary,
  onClearQuerySummary,
}) => {
  const [queryInput, setQueryInput] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showAllMatches, setShowAllMatches] = useState(false);
  const [showExcluded, setShowExcluded] = useState(false);
  const [showAllReverse, setShowAllReverse] = useState(false);

  const discoveryInputRef = useRef<HTMLTextAreaElement | null>(null);
  const workspaceRef = useRef<HTMLElement | null>(null);

  const visibleMatches = useMemo(() => {
    if (showExcluded) return excludedMatches;
    return showAllMatches ? qualifiedMatches : qualifiedMatches.slice(0, 6);
  }, [showExcluded, excludedMatches, showAllMatches, qualifiedMatches]);

  const featuredReverse = reverseMatches[0];
  const extraReverse = reverseMatches.slice(1, 5);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryInput.trim()) return;
    onRunNaturalLanguageQuery(queryInput.trim());
    setShowExcluded(false);
  };

  const handleTrySharmaDemo = () => {
    const prompt =
      'We are Sharma Foods in Bhopal, Madhya Pradesh. We need food-grade printed pouches, 20,000 units per month, delivery across Madhya Pradesh, FSSAI-compliant material, budget ₹2.5 to ₹4.0 per unit. We also offer contract manufacturing of namkeen and fried snacks with 8 tonnes per month spare capacity, minimum order 500 kg.';
    setQueryInput(prompt);
    onRunNaturalLanguageQuery(prompt);
    setShowExcluded(false);
  };

  const scrollToDiscovery = () => {
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => discoveryInputRef.current?.focus(), 320);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 pb-28 sm:px-8">
      {/* 6. LANDING PAGE HERO REDESIGN — Pure, Memorable Typographic Centerpiece */}
      <section className="mx-auto max-w-4xl pb-16 pt-16 text-center sm:pb-24 sm:pt-24">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <h1 className="font-hero text-[46px] font-semibold leading-[1.04] text-[var(--df-text-primary)] sm:text-[66px] lg:text-[76px]">
            Good businesses
            <br />
            <span className="italic font-normal" style={{ color: 'var(--df-accent)' }}>
              find each other.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-[17px] leading-relaxed text-[var(--df-text-secondary)] sm:text-[19px]">
            Tell us what your business needs and what it can offer. We&apos;ll help you discover the right opportunities.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={scrollToDiscovery}
              className="inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-[17px] font-semibold transition hover:opacity-95"
              style={{
                backgroundColor: 'var(--df-accent)',
                color: 'var(--df-accent-ink)',
              }}
            >
              <span>Discover Opportunities</span>
              <ArrowRight className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() =>
                document
                  .getElementById('how-it-works')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="df-surface inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-[16px] font-medium text-[var(--df-text-primary)] hover:border-[var(--df-border-strong)]"
            >
              <span>Explore how it works</span>
            </button>
          </div>
        </motion.div>
      </section>

      {/* DISCOVERY INPUT WORKSPACE */}
      <section id="discover-workspace" ref={workspaceRef} className="mx-auto max-w-4xl scroll-mt-24">
        <form onSubmit={handleSubmit}>
          <div className="df-surface rounded-2xl p-3">
            <label htmlFor="discover-nl-input" className="sr-only">
              Describe what your business is looking for
            </label>
            <textarea
              id="discover-nl-input"
              ref={discoveryInputRef}
              rows={2}
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (queryInput.trim()) onRunNaturalLanguageQuery(queryInput.trim());
                }
              }}
              placeholder="I need a packaging supplier who can deliver 20,000 food-grade pouches every month in Madhya Pradesh..."
              className="w-full resize-none bg-transparent px-4 py-3 text-[17px] leading-relaxed text-[var(--df-text-primary)] placeholder-[var(--df-text-secondary)] focus:outline-none"
            />
            <div
              className="flex flex-wrap items-center justify-between gap-3 border-t px-3 pt-3"
              style={{ borderColor: 'var(--df-border)' }}
            >
              <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--df-text-secondary)]">
                <button
                  type="button"
                  onClick={handleTrySharmaDemo}
                  className="underline-offset-4 transition hover:text-[var(--df-text-primary)] hover:underline"
                >
                  Try Sharma Foods scenario
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => {
                    const p =
                      'Looking for an FSSAI-licensed contract manufacturer in Indore to produce 2 tonnes per month of fried snacks.';
                    setQueryInput(p);
                    onRunNaturalLanguageQuery(p);
                  }}
                  className="underline-offset-4 transition hover:text-[var(--df-text-primary)] hover:underline"
                >
                  Contract snack manufacturing
                </button>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-[16px] font-semibold transition hover:opacity-95"
                style={{
                  backgroundColor: 'var(--df-accent)',
                  color: 'var(--df-accent-ink)',
                }}
              >
                <span>Find Opportunities</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </form>

        {lastQuerySummary && (
          <div className="df-surface mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 text-[15px]">
            <div className="flex items-center gap-2 text-[var(--df-text-secondary)]">
              <Sparkles
                className="h-4 w-4 shrink-0"
                style={{ color: 'var(--df-secondary-accent)' }}
              />
              <span>{lastQuerySummary}</span>
            </div>
            <button
              onClick={onClearQuerySummary}
              className="text-sm font-medium text-[var(--df-text-secondary)] hover:text-[var(--df-text-primary)]"
            >
              Dismiss
            </button>
          </div>
        )}
      </section>

      {/* MATCH RESULTS */}
      <section id="match-results" className="mt-14 scroll-mt-24">
        <div
          className="flex flex-wrap items-end justify-between gap-4 border-b pb-5"
          style={{ borderColor: 'var(--df-border)' }}
        >
          <div>
            <div className="text-sm font-medium text-[var(--df-text-secondary)]">
              Matches for {activeCompany.name}
            </div>
            <h2 className="mt-1 font-display text-[28px] font-semibold text-[var(--df-text-primary)] sm:text-[32px]">
              {showExcluded
                ? `${excludedMatches.length} businesses excluded by requirements`
                : `${qualifiedMatches.length} qualified ${
                    qualifiedMatches.length === 1 ? 'opportunity' : 'opportunities'
                  }`}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setShowExcluded((v) => !v)}
              className="df-surface inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition"
              style={{
                borderColor: showExcluded ? 'var(--df-danger)' : undefined,
                color: showExcluded ? 'var(--df-danger)' : 'var(--df-text-secondary)',
              }}
            >
              <Ban className="h-4 w-4" />
              <span>
                {showExcluded
                  ? 'Back to Qualified'
                  : `Excluded (${excludedMatches.length})`}
              </span>
            </button>

            <button
              onClick={() => setShowFilters((v) => !v)}
              className="df-surface inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition"
              style={{
                borderColor: showFilters ? 'var(--df-secondary-accent)' : undefined,
                color: showFilters ? 'var(--df-secondary-accent)' : 'var(--df-text-secondary)',
              }}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Filters</span>
            </button>
          </div>
        </div>

        {/* Progressive-Disclosure Filter Bar */}
        {showFilters && (
          <div className="df-surface mt-4 grid grid-cols-1 gap-3 rounded-xl p-4 sm:grid-cols-2 lg:grid-cols-5">
            <select
              aria-label="Filter by industry"
              value={filters.industry}
              onChange={(e) =>
                onChangeFilters({ ...filters, industry: e.target.value })
              }
              className="df-input rounded-lg px-3 py-2 text-sm"
            >
              <option value="all">All industries</option>
              {allIndustries.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by location"
              value={filters.state}
              onChange={(e) =>
                onChangeFilters({ ...filters, state: e.target.value })
              }
              className="df-input rounded-lg px-3 py-2 text-sm"
            >
              <option value="all">All locations</option>
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by company size"
              value={filters.companySize}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  companySize: e.target.value as MatchFilters['companySize'],
                })
              }
              className="df-input rounded-lg px-3 py-2 text-sm"
            >
              <option value="all">Any size</option>
              <option value="micro">Small team (&lt;20)</option>
              <option value="small">Growing (20–74)</option>
              <option value="medium">Mid-market (75–199)</option>
              <option value="enterprise">Large (200+)</option>
            </select>

            <select
              aria-label="Filter by certification"
              value={filters.certification}
              onChange={(e) =>
                onChangeFilters({ ...filters, certification: e.target.value })
              }
              className="df-input rounded-lg px-3 py-2 text-sm"
            >
              <option value="all">Any certification</option>
              {ALL_CERTIFICATIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-3">
              <input
                type="number"
                step="0.5"
                min="0"
                placeholder="Max ₹/unit"
                value={filters.maxUnitBudgetInr ?? ''}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    maxUnitBudgetInr: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className="df-input w-full rounded-lg px-3 py-2 font-mono-data text-sm"
              />
              <button
                onClick={() =>
                  onChangeFilters({
                    industry: 'all',
                    state: 'all',
                    companySize: 'all',
                    certification: 'all',
                    maxUnitBudgetInr: null,
                    onlyVerifiedSignals: false,
                    includeTwoSidedOnly: false,
                    roleFilter: 'all',
                    searchQuery: '',
                  })
                }
                className="shrink-0 text-sm font-medium text-[var(--df-text-secondary)] hover:text-[var(--df-text-primary)]"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Match Result Cards */}
        {visibleMatches.length === 0 ? (
          <div className="df-surface mt-6 rounded-2xl p-12 text-center">
            <p className="text-[17px] font-medium text-[var(--df-text-primary)]">
              No matching businesses found with these filters.
            </p>
            <p className="mt-2 text-[15px] text-[var(--df-text-secondary)]">
              Adjust your filters or enter a broader requirement above.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {visibleMatches.map((match) => {
              const target = match.targetCompany;
              const isSelectedForCompare = compareIds.includes(target.id);
              const indicators = pickCompatibilityIndicators(match);

              return (
                <article
                  key={match.id}
                  className="df-card df-card-interactive flex flex-col justify-between rounded-2xl p-6"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-[22px] font-semibold text-[var(--df-text-primary)]">
                          {target.name}
                        </h3>
                        <p className="mt-1 text-[15px] text-[var(--df-text-secondary)]">
                          {target.industry} · {target.city}, {target.state}
                        </p>
                      </div>

                      {match.qualified ? (
                        <div className="shrink-0 text-right">
                          <span
                            className="font-mono-data text-2xl font-bold"
                            style={{ color: 'var(--df-accent)' }}
                          >
                            {match.score}%
                          </span>
                          <span className="block text-sm text-[var(--df-text-secondary)]">
                            Match
                          </span>
                        </div>
                      ) : (
                        <span
                          className="shrink-0 rounded-md border px-2.5 py-1 font-mono-data text-sm font-medium"
                          style={{
                            borderColor: 'var(--df-danger)',
                            color: 'var(--df-danger)',
                          }}
                        >
                          Excluded
                        </span>
                      )}
                    </div>

                    <p className="mt-4 text-base leading-relaxed text-[var(--df-text-secondary)]">
                      {match.qualified
                        ? buildOneSentenceSummary(match)
                        : match.excludedReasons[0] ||
                          'Does not satisfy one or more mandatory requirements.'}
                    </p>

                    {match.qualified && indicators.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {indicators.map((pill) => (
                          <span
                            key={pill}
                            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-sm text-[var(--df-text-primary)]"
                            style={{
                              borderColor: 'var(--df-border)',
                              backgroundColor: 'var(--df-bg)',
                            }}
                          >
                            <Check
                              className="h-4 w-4 shrink-0"
                              style={{ color: 'var(--df-success)' }}
                            />
                            {pill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div
                    className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4"
                    style={{ borderColor: 'var(--df-border)' }}
                  >
                    {match.qualified ? (
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => onToggleCompare(target.id)}
                          className="text-sm font-medium transition"
                          style={{
                            color: isSelectedForCompare
                              ? 'var(--df-secondary-accent)'
                              : 'var(--df-text-secondary)',
                          }}
                        >
                          {isSelectedForCompare ? '✓ Comparing' : '+ Compare'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenSynergyMap(match)}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--df-text-secondary)] hover:text-[var(--df-text-primary)]"
                        >
                          <Network className="h-4 w-4" />
                          <span>Synergy Map</span>
                        </button>
                      </div>
                    ) : (
                      <span className="text-sm text-[var(--df-text-secondary)]">
                        Mandatory rule failed
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onViewMatch(match)}
                      className="df-surface inline-flex items-center gap-2 rounded-lg px-4 py-2 text-base font-semibold text-[var(--df-text-primary)] hover:border-[var(--df-border-strong)]"
                    >
                      <span>View Match</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!showExcluded && qualifiedMatches.length > 6 && (
          <div className="mt-6 text-center">
            <button
              onClick={() => setShowAllMatches((v) => !v)}
              className="inline-flex items-center gap-1.5 text-base font-medium text-[var(--df-text-secondary)] hover:text-[var(--df-text-primary)]"
            >
              <span>
                {showAllMatches
                  ? 'Show fewer matches'
                  : `Show all ${qualifiedMatches.length} qualified matches`}
              </span>
              <ChevronDown
                className={`h-4 w-4 transition ${showAllMatches ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        )}
      </section>

      {/* OPPORTUNITIES YOU MAY HAVE MISSED (Reverse Matching) */}
      {featuredReverse && (
        <section className="mt-14">
          <div
            className="df-surface rounded-2xl p-6 sm:p-8"
            style={{ borderColor: 'var(--df-secondary-accent)' }}
          >
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div className="max-w-2xl">
                <div
                  className="text-sm font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--df-secondary-accent)' }}
                >
                  Something else caught our attention
                </div>
                <h3 className="mt-2 font-display text-[24px] font-semibold text-[var(--df-text-primary)]">
                  {featuredReverse.targetCompany.name} is looking for{' '}
                  {featuredReverse.reverseMatchedNeed?.title.toLowerCase() || 'a partner'}.
                </h3>
                <p className="mt-2 text-base leading-relaxed text-[var(--df-text-secondary)]">
                  Your{' '}
                  <span className="font-medium text-[var(--df-text-primary)]">
                    {featuredReverse.reverseMatchedOffer?.title.toLowerCase() || 'capabilities'}
                  </span>{' '}
                  could be a great fit (projected{' '}
                  <span className="font-mono-data font-medium text-[var(--df-text-primary)]">
                    {formatInr(featuredReverse.estimatedMonthlyValueInr)}/mo
                  </span>
                  ).
                </p>
              </div>

              <div className="flex shrink-0 flex-col items-start gap-2.5 sm:items-end">
                <button
                  onClick={() => onViewMatch(featuredReverse)}
                  className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-base font-semibold transition"
                  style={{
                    backgroundColor: 'var(--df-secondary-soft)',
                    color: 'var(--df-secondary-accent)',
                  }}
                >
                  <span>Explore Opportunity</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                {extraReverse.length > 0 && (
                  <button
                    onClick={() => setShowAllReverse((v) => !v)}
                    className="text-sm font-medium text-[var(--df-text-secondary)] hover:text-[var(--df-text-primary)]"
                  >
                    {showAllReverse
                      ? 'Hide other reverse leads'
                      : `+ ${reverseMatches.length - 1} more businesses need what you offer`}
                  </button>
                )}
              </div>
            </div>

            {showAllReverse && extraReverse.length > 0 && (
              <div
                className="mt-6 grid grid-cols-1 gap-3 border-t pt-6 sm:grid-cols-2"
                style={{ borderColor: 'var(--df-border)' }}
              >
                {extraReverse.map((rev) => (
                  <div
                    key={`rev-mini-${rev.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5"
                    style={{
                      borderColor: 'var(--df-border)',
                      backgroundColor: 'var(--df-bg)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-base font-semibold text-[var(--df-text-primary)]">
                        {rev.targetCompany.name}
                      </div>
                      <div className="truncate text-sm text-[var(--df-text-secondary)]">
                        Needs {rev.reverseMatchedNeed?.title.toLowerCase()} · {rev.targetCompany.city}
                      </div>
                    </div>
                    <button
                      onClick={() => onViewMatch(rev)}
                      className="shrink-0 text-sm font-semibold hover:underline"
                      style={{ color: 'var(--df-secondary-accent)' }}
                    >
                      Explore →
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* PUBLIC LANDING SECTIONS (How It Works, Beyond Discovery, Why DealFlow, FAQs, Final CTA) */}
      <LandingSections
        onFocusDiscoveryInput={scrollToDiscovery}
        onOpenZeyn={onOpenZeyn}
        onOpenSynergyMap={() => onOpenSynergyMap(qualifiedMatches[0])}
        sampleMatch={qualifiedMatches[0]}
      />

      {/* Contextual Floating Compare Bar */}
      {compareIds.length >= 2 && (
        <div
          className="df-surface fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-4 rounded-full px-5 py-3 shadow-xl"
          style={{ borderColor: 'var(--df-secondary-accent)' }}
        >
          <div className="flex items-center gap-2 text-sm font-medium text-[var(--df-text-primary)]">
            <Columns3
              className="h-4 w-4"
              style={{ color: 'var(--df-secondary-accent)' }}
            />
            <span>{compareIds.length} businesses selected</span>
          </div>
          <button
            onClick={onOpenComparisonModal}
            className="rounded-full px-4 py-1.5 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--df-accent)',
              color: 'var(--df-accent-ink)',
            }}
          >
            Compare Matches →
          </button>
        </div>
      )}
    </div>
  );
};
