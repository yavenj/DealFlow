import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  Company,
  FieldSourceLabel,
  NeedItem,
  OfferItem,
} from '../types/dealflow';
import { ReadinessAssessment } from '../engine/matchingEngine';
import {
  ALL_CERTIFICATIONS,
  INDIAN_STATES,
  extractTags,
  inferDomain,
  parseQuantityString,
} from '../engine/domainTaxonomy';
import { parseNaturalLanguageIntake } from '../engine/nlpIntake';
import { VerificationBadge } from './VerificationBadge';
import { LocationMapCard } from './LocationMapCard';

interface MyBusinessViewProps {
  company: Company;
  readiness: ReadinessAssessment;
  onUpdateCompany: (updated: Company) => void;
  onResetDemoData: () => void;
  onDiscoverMatches: () => void;
}

const SourceTag: React.FC<{ label: FieldSourceLabel }> = ({ label }) => {
  return (
    <span
      className="inline-flex items-center rounded-md border px-2.5 py-0.5 text-sm font-medium"
      style={{
        borderColor: 'var(--df-border)',
        backgroundColor: 'var(--df-bg)',
        color: 'var(--df-text-secondary)',
      }}
    >
      {label}
    </span>
  );
};

export const MyBusinessView: React.FC<MyBusinessViewProps> = ({
  company,
  readiness,
  onUpdateCompany,
  onResetDemoData,
  onDiscoverMatches,
}) => {
  const defaultSource: FieldSourceLabel =
    company.dataSource === 'user_created' ? 'Extracted from your description' : 'Imported';

  const sources = {
    overview: company.fieldSources?.overview ?? defaultSource,
    offers: company.fieldSources?.offers ?? defaultSource,
    needs: company.fieldSources?.needs ?? defaultSource,
    commercial: company.fieldSources?.commercial ?? defaultSource,
    certifications: company.fieldSources?.certifications ?? defaultSource,
    regions: company.fieldSources?.regions ?? defaultSource,
  };

  const [editingProfile, setEditingProfile] = useState(false);
  const [nameDraft, setNameDraft] = useState(company.name);
  const [cityDraft, setCityDraft] = useState(company.city);
  const [stateDraft, setStateDraft] = useState(company.state);
  const [industryDraft, setIndustryDraft] = useState(company.industry);
  const [descDraft, setDescDraft] = useState(company.description || '');

  // Review Extracted Information modal/panel
  const [showReviewPanel, setShowReviewPanel] = useState(false);
  const [reviewRawText, setReviewRawText] = useState(company.description || '');

  // Add Offer form
  const [showOfferForm, setShowOfferForm] = useState(false);
  const [offerTitle, setOfferTitle] = useState('');
  const [offerDesc, setOfferDesc] = useState('');
  const [offerMoq, setOfferMoq] = useState('');
  const [offerRegions, setOfferRegions] = useState(company.state);

  // Add Need form
  const [showNeedForm, setShowNeedForm] = useState(false);
  const [needTitle, setNeedTitle] = useState('');
  const [needDesc, setNeedDesc] = useState('');
  const [needQty, setNeedQty] = useState('');
  const [needRegion, setNeedRegion] = useState(company.state);
  const [needCert, setNeedCert] = useState('FSSAI');

  // Collapsible secondary sections (4, 5, 6)
  const [openCommercial, setOpenCommercial] = useState(false);
  const [openCerts, setOpenCerts] = useState(false);
  const [openRegions, setOpenRegions] = useState(false);

  const [paymentDraft, setPaymentDraft] = useState(
    company.paymentTerms || '30 days net'
  );
  const [leadTimeDraft, setLeadTimeDraft] = useState(
    String(company.leadTimeDays || 10)
  );
  const [regionsDraft, setRegionsDraft] = useState(
    Array.from(
      new Set([
        ...company.offers.flatMap((o) => o.regions_served),
        ...company.needs.map((n) => n.delivery_region || '').filter(Boolean),
      ])
    ).join(', ') || company.state
  );

  const stampUpdate = (
    patch: Partial<Company>,
    sectionKey?: keyof NonNullable<Company['fieldSources']>,
    label: FieldSourceLabel = 'Manually edited'
  ) => {
    onUpdateCompany({
      ...company,
      ...patch,
      lastUpdated: new Date().toISOString(),
      fieldSources: {
        ...company.fieldSources,
        ...(sectionKey ? { [sectionKey]: label } : {}),
      },
    });
  };

  const handleSaveOverview = (e: React.FormEvent) => {
    e.preventDefault();
    stampUpdate(
      {
        name: nameDraft.trim() || company.name,
        city: cityDraft.trim(),
        state: stateDraft.trim(),
        industry: industryDraft.trim() || company.industry,
        description: descDraft.trim(),
      },
      'overview',
      'Manually edited'
    );
    setEditingProfile(false);
  };

  const handleReExtractReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewRawText.trim()) return;
    const parsed = parseNaturalLanguageIntake(reviewRawText);
    stampUpdate(
      {
        description: reviewRawText.trim(),
        city: parsed.city || company.city,
        state: parsed.state || company.state,
        offers: parsed.extractedOffers.length ? parsed.extractedOffers : company.offers,
        needs: parsed.extractedNeeds.length ? parsed.extractedNeeds : company.needs,
      },
      'overview',
      'Extracted from your description'
    );
    setShowReviewPanel(false);
  };

  const handleAddOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerTitle.trim()) return;
    const newOffer: OfferItem = {
      id: `${company.id}-offer-${Date.now()}`,
      title: offerTitle.trim(),
      description: offerDesc.trim() || offerTitle.trim(),
      domain: inferDomain(`${offerTitle} ${offerDesc}`),
      tags: extractTags(`${offerTitle} ${offerDesc}`),
      min_order: offerMoq.trim() || undefined,
      minOrderParsed: parseQuantityString(offerMoq),
      regions_served: offerRegions
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    const nextOffers = [...company.offers, newOffer];
    const roles = Array.from(new Set([...company.roles, 'seller'])) as Company['roles'];
    stampUpdate({ offers: nextOffers, roles }, 'offers', 'Added by you');
    setOfferTitle('');
    setOfferDesc('');
    setOfferMoq('');
    setShowOfferForm(false);
  };

  const handleAddNeed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!needTitle.trim()) return;
    const newNeed: NeedItem = {
      id: `${company.id}-need-${Date.now()}`,
      title: needTitle.trim(),
      description: needDesc.trim() || needTitle.trim(),
      domain: inferDomain(`${needTitle} ${needDesc}`),
      tags: extractTags(`${needTitle} ${needDesc}`),
      quantity: needQty.trim() || undefined,
      quantityParsed: parseQuantityString(needQty),
      delivery_region: needRegion.trim() || company.state,
      required_certifications: needCert && needCert !== 'None' ? [needCert] : undefined,
    };
    const nextNeeds = [...company.needs, newNeed];
    const roles = Array.from(new Set([...company.roles, 'buyer'])) as Company['roles'];
    stampUpdate({ needs: nextNeeds, roles }, 'needs', 'Added by you');
    setNeedTitle('');
    setNeedDesc('');
    setNeedQty('');
    setShowNeedForm(false);
  };

  const toggleCertification = (cert: string) => {
    const has = company.certifications.includes(cert);
    const next = has
      ? company.certifications.filter((c) => c !== cert)
      : [...company.certifications, cert];
    stampUpdate({ certifications: next }, 'certifications', 'Manually edited');
  };

  const handleSaveCommercial = (e: React.FormEvent) => {
    e.preventDefault();
    stampUpdate(
      {
        paymentTerms: paymentDraft.trim(),
        leadTimeDays: Math.max(1, parseInt(leadTimeDraft, 10) || 10),
      },
      'commercial',
      'Manually edited'
    );
  };

  const handleSaveRegions = (e: React.FormEvent) => {
    e.preventDefault();
    const list = regionsDraft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (list.length === 0) return;
    const updatedOffers = company.offers.map((o) => ({ ...o, regions_served: list }));
    stampUpdate({ offers: updatedOffers }, 'regions', 'Manually edited');
  };

  const lastUpdatedLabel = company.lastUpdated
    ? new Date(company.lastUpdated).toLocaleString([], {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Seeded demo snapshot';

  return (
    <div className="mx-auto max-w-4xl px-5 pb-24 pt-10 sm:px-8">
      {/* 1. BUSINESS OVERVIEW */}
      <section className="border-b pb-7" style={{ borderColor: 'var(--df-border)' }}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <VerificationBadge
                status={company.verification.status}
                dataSource={company.dataSource}
              />
              <SourceTag label={sources.overview} />
            </div>

            {!editingProfile ? (
              <>
                <h1 className="mt-3 font-display text-[36px] font-semibold text-[var(--df-text-primary)] sm:text-[42px]">
                  {company.name}
                </h1>
                <p className="mt-1 text-base text-[var(--df-text-secondary)]">
                  {company.industry} ·{' '}
                  {[company.city, company.state, company.country || (company.city || company.state ? 'India' : '')]
                    .filter(Boolean)
                    .join(', ') || 'Location not provided'}{' '}
                  · {company.employees} employees · {company.years_active} yrs active
                </p>
                {company.description && (
                  <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--df-text-secondary)]">
                    {company.description}
                  </p>
                )}
                <p className="mt-2 text-sm text-[var(--df-text-secondary)]">
                  Last updated: <span className="font-mono-data">{lastUpdatedLabel}</span>
                </p>
              </>
            ) : (
              <form
                onSubmit={handleSaveOverview}
                className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
              >
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="df-input rounded-xl px-3.5 py-2 text-base"
                  placeholder="Company name"
                />
                <input
                  type="text"
                  value={industryDraft}
                  onChange={(e) => setIndustryDraft(e.target.value)}
                  className="df-input rounded-xl px-3.5 py-2 text-base"
                  placeholder="Industry"
                />
                <input
                  type="text"
                  value={cityDraft}
                  onChange={(e) => setCityDraft(e.target.value)}
                  className="df-input rounded-xl px-3.5 py-2 text-base"
                  placeholder="City"
                />
                <select
                  value={stateDraft}
                  onChange={(e) => setStateDraft(e.target.value)}
                  className="df-input rounded-xl px-3.5 py-2 text-base"
                >
                  <option value="">State not provided</option>
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={2}
                  value={descDraft}
                  onChange={(e) => setDescDraft(e.target.value)}
                  placeholder="Short business description"
                  className="df-input rounded-xl p-3 text-base sm:col-span-2"
                />
                <div className="flex gap-3 sm:col-span-2">
                  <button
                    type="submit"
                    className="rounded-xl px-5 py-2 text-base font-semibold"
                    style={{
                      backgroundColor: 'var(--df-accent)',
                      color: 'var(--df-accent-ink)',
                    }}
                  >
                    Save changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProfile(false)}
                    className="df-surface rounded-xl px-4 py-2 text-base text-[var(--df-text-secondary)]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                setNameDraft(company.name);
                setCityDraft(company.city);
                setStateDraft(company.state);
                setIndustryDraft(company.industry);
                setDescDraft(company.description || '');
                setEditingProfile((v) => !v);
              }}
              className="df-surface inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-base font-medium text-[var(--df-text-primary)]"
            >
              <Pencil className="h-4 w-4" />
              <span>Edit profile</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setReviewRawText(
                  company.description ||
                    `${company.name} in ${company.city}, ${company.state}. Needs: ${company.needs
                      .map((n) => n.description)
                      .join('; ')}. Offers: ${company.offers.map((o) => o.description).join('; ')}.`
                );
                setShowReviewPanel((v) => !v);
              }}
              className="df-surface inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-base font-medium"
              style={{ color: 'var(--df-secondary-accent)' }}
            >
              <Sparkles className="h-4 w-4" />
              <span>Review extracted information</span>
            </button>

            <button
              type="button"
              onClick={onDiscoverMatches}
              className="rounded-xl px-5 py-2.5 text-base font-semibold"
              style={{
                backgroundColor: 'var(--df-accent)',
                color: 'var(--df-accent-ink)',
              }}
            >
              Discover Matches →
            </button>
          </div>
        </div>

        {/* Review Extracted Information Drawer/Panel */}
        {showReviewPanel && (
          <form
            onSubmit={handleReExtractReview}
            className="df-surface mt-5 space-y-3 rounded-2xl p-5"
            style={{ borderColor: 'var(--df-secondary-accent)' }}
          >
            <div className="text-base font-semibold text-[var(--df-text-primary)]">
              Re-extract &amp; Review Structured Information
            </div>
            <p className="text-[15px] text-[var(--df-text-secondary)]">
              Edit your plain-language description below to re-run structured extraction for your offers and requirements.
            </p>
            <textarea
              rows={4}
              value={reviewRawText}
              onChange={(e) => setReviewRawText(e.target.value)}
              className="df-input w-full rounded-xl p-3.5 text-base"
            />
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowReviewPanel(false)}
                className="px-4 py-2 text-base text-[var(--df-text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl px-5 py-2 text-base font-semibold"
                style={{
                  backgroundColor: 'var(--df-accent)',
                  color: 'var(--df-accent-ink)',
                }}
              >
                Extract &amp; Update Profile
              </button>
            </div>
          </form>
        )}

        {/* Business Location & Interactive Map */}
        <div className="mt-6">
          <LocationMapCard mode="single" company={company} />
        </div>

        {/* Business Readiness (Contextual inside My Business) */}
        <div className="df-surface mt-6 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-base">
            <span className="font-semibold text-[var(--df-text-primary)]">
              Business Readiness ·{' '}
              <span style={{ color: 'var(--df-success)' }}>{readiness.tier}</span>
            </span>
            <span
              className="font-mono-data text-lg font-bold"
              style={{ color: 'var(--df-success)' }}
            >
              {readiness.score}%
            </span>
          </div>
          <div
            className="mt-2.5 h-2 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: 'var(--df-bg)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${readiness.score}%`,
                backgroundColor: 'var(--df-success)',
              }}
            />
          </div>
          {readiness.missingItems.length > 0 ? (
            <p className="mt-2.5 text-[15px] text-[var(--df-text-secondary)]">
              Missing for 100% readiness: {readiness.missingItems.join(', ').toLowerCase()}.
            </p>
          ) : (
            <p
              className="mt-2.5 flex items-center gap-2 text-[15px]"
              style={{ color: 'var(--df-success)' }}
            >
              <CheckCircle2 className="h-4 w-4" />
              All commercial &amp; compliance details are filled in.
            </p>
          )}
        </div>
      </section>

      {/* 2. WHAT WE OFFER */}
      <section className="mt-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-[26px] font-semibold text-[var(--df-text-primary)]">
              What we offer
            </h2>
            <SourceTag label={sources.offers} />
          </div>
          <button
            onClick={() => setShowOfferForm((v) => !v)}
            className="inline-flex items-center gap-1.5 text-base font-medium text-[var(--df-text-secondary)] hover:text-[var(--df-text-primary)]"
          >
            <Plus className="h-4 w-4" />
            <span>Add capability</span>
          </button>
        </div>

        {showOfferForm && (
          <form
            onSubmit={handleAddOffer}
            className="df-surface mt-4 grid grid-cols-1 gap-3 rounded-2xl p-5 sm:grid-cols-2"
          >
            <input
              type="text"
              required
              value={offerTitle}
              onChange={(e) => setOfferTitle(e.target.value)}
              placeholder="What do you supply or manufacture?"
              className="df-input rounded-xl px-3.5 py-2.5 text-base sm:col-span-2"
            />
            <input
              type="text"
              value={offerDesc}
              onChange={(e) => setOfferDesc(e.target.value)}
              placeholder="Capacity or details (e.g., 8 tonnes/month spare line)"
              className="df-input rounded-xl px-3.5 py-2.5 text-base sm:col-span-2"
            />
            <input
              type="text"
              value={offerMoq}
              onChange={(e) => setOfferMoq(e.target.value)}
              placeholder="Minimum order (e.g., 500 kg)"
              className="df-input rounded-xl px-3.5 py-2.5 text-base"
            />
            <input
              type="text"
              value={offerRegions}
              onChange={(e) => setOfferRegions(e.target.value)}
              placeholder="Regions served (comma-separated)"
              className="df-input rounded-xl px-3.5 py-2.5 text-base"
            />
            <div className="flex justify-end gap-3 sm:col-span-2">
              <button
                type="button"
                onClick={() => setShowOfferForm(false)}
                className="px-4 py-2 text-base text-[var(--df-text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl px-5 py-2 text-base font-semibold"
                style={{
                  backgroundColor: 'var(--df-accent)',
                  color: 'var(--df-accent-ink)',
                }}
              >
                Save Offer
              </button>
            </div>
          </form>
        )}

        <div className="mt-4 space-y-3">
          {company.offers.length === 0 ? (
            <div className="df-surface rounded-2xl p-6 text-base text-[var(--df-text-secondary)]">
              No offerings listed yet. Add spare capacity or products to unlock reverse opportunities.
            </div>
          ) : (
            company.offers.map((offer) => (
              <div
                key={offer.id}
                className="df-card flex items-start justify-between gap-4 rounded-2xl p-5"
              >
                <div>
                  <div className="font-display text-[21px] font-semibold text-[var(--df-text-primary)]">
                    {offer.title}
                  </div>
                  <p className="mt-1.5 text-base text-[var(--df-text-secondary)]">
                    {offer.description}
                  </p>
                  <div className="mt-2.5 font-mono-data text-sm text-[var(--df-text-secondary)]">
                    MOQ: {offer.min_order || 'Flexible'} · Serves:{' '}
                    {offer.regions_served.join(', ')}
                  </div>
                </div>
                <button
                  onClick={() =>
                    stampUpdate(
                      { offers: company.offers.filter((o) => o.id !== offer.id) },
                      'offers',
                      'Manually edited'
                    )
                  }
                  title="Remove offer"
                  className="rounded-lg p-1.5 text-[var(--df-text-secondary)] hover:text-[var(--df-danger)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 3. WHAT WE NEED */}
      <section className="mt-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-[26px] font-semibold text-[var(--df-text-primary)]">
              What we need
            </h2>
            <SourceTag label={sources.needs} />
          </div>
          <button
            onClick={() => setShowNeedForm((v) => !v)}
            className="inline-flex items-center gap-1.5 text-base font-medium text-[var(--df-text-secondary)] hover:text-[var(--df-text-primary)]"
          >
            <Plus className="h-4 w-4" />
            <span>Add requirement</span>
          </button>
        </div>

        {showNeedForm && (
          <form
            onSubmit={handleAddNeed}
            className="df-surface mt-4 grid grid-cols-1 gap-3 rounded-2xl p-5 sm:grid-cols-2"
          >
            <input
              type="text"
              required
              value={needTitle}
              onChange={(e) => setNeedTitle(e.target.value)}
              placeholder="What do you need to source?"
              className="df-input rounded-xl px-3.5 py-2.5 text-base sm:col-span-2"
            />
            <input
              type="text"
              value={needDesc}
              onChange={(e) => setNeedDesc(e.target.value)}
              placeholder="Specs or notes"
              className="df-input rounded-xl px-3.5 py-2.5 text-base sm:col-span-2"
            />
            <input
              type="text"
              value={needQty}
              onChange={(e) => setNeedQty(e.target.value)}
              placeholder="Quantity (e.g., 20000 units per month)"
              className="df-input rounded-xl px-3.5 py-2.5 text-base"
            />
            <select
              value={needRegion}
              onChange={(e) => setNeedRegion(e.target.value)}
              className="df-input rounded-xl px-3.5 py-2.5 text-base"
            >
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={needCert}
              onChange={(e) => setNeedCert(e.target.value)}
              className="df-input rounded-xl px-3.5 py-2.5 text-base"
            >
              <option value="None">No mandatory certification</option>
              {ALL_CERTIFICATIONS.map((c) => (
                <option key={c} value={c}>
                  Requires {c}
                </option>
              ))}
            </select>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowNeedForm(false)}
                className="px-4 py-2 text-base text-[var(--df-text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl px-5 py-2 text-base font-semibold"
                style={{
                  backgroundColor: 'var(--df-accent)',
                  color: 'var(--df-accent-ink)',
                }}
              >
                Save Need
              </button>
            </div>
          </form>
        )}

        <div className="mt-4 space-y-3">
          {company.needs.length === 0 ? (
            <div className="df-surface rounded-2xl p-6 text-base text-[var(--df-text-secondary)]">
              No requirements listed yet. Add what you are sourcing to see supplier matches.
            </div>
          ) : (
            company.needs.map((need) => (
              <div
                key={need.id}
                className="df-card flex items-start justify-between gap-4 rounded-2xl p-5"
              >
                <div>
                  <div className="font-display text-[21px] font-semibold text-[var(--df-text-primary)]">
                    {need.title}
                  </div>
                  <p className="mt-1.5 text-base text-[var(--df-text-secondary)]">
                    {need.description}
                  </p>
                  <div className="mt-2.5 font-mono-data text-sm text-[var(--df-text-secondary)]">
                    Qty: {need.quantity || 'Flexible'} · Region:{' '}
                    {need.delivery_region || 'Any'}
                    {need.required_certifications?.length
                      ? ` · Requires: ${need.required_certifications.join(', ')}`
                      : ''}
                    {need.budget_inr_per_unit
                      ? ` · Budget: ₹${need.budget_inr_per_unit[0]}–₹${need.budget_inr_per_unit[1]}/unit`
                      : ''}
                  </div>
                </div>
                <button
                  onClick={() =>
                    stampUpdate(
                      { needs: company.needs.filter((n) => n.id !== need.id) },
                      'needs',
                      'Manually edited'
                    )
                  }
                  title="Remove requirement"
                  className="rounded-lg p-1.5 text-[var(--df-text-secondary)] hover:text-[var(--df-danger)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 4, 5, 6: COLLAPSIBLE TRANSPARENCY SECTIONS */}
      <div className="mt-9 space-y-3">
        {/* 4. Commercial information */}
        <section className="df-surface rounded-2xl">
          <button
            type="button"
            onClick={() => setOpenCommercial((v) => !v)}
            className="flex w-full items-center justify-between px-6 py-4 text-left"
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-display text-[20px] font-semibold text-[var(--df-text-primary)]">
                Commercial information
              </span>
              <SourceTag label={sources.commercial} />
            </div>
            <ChevronDown
              className={`h-5 w-5 text-[var(--df-text-secondary)] transition ${
                openCommercial ? 'rotate-180' : ''
              }`}
            />
          </button>
          {openCommercial && (
            <form
              onSubmit={handleSaveCommercial}
              className="grid grid-cols-1 gap-4 border-t px-6 py-5 sm:grid-cols-2"
              style={{ borderColor: 'var(--df-border)' }}
            >
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--df-text-secondary)]">
                  Payment terms
                </label>
                <input
                  type="text"
                  value={paymentDraft}
                  onChange={(e) => setPaymentDraft(e.target.value)}
                  className="df-input w-full rounded-xl px-3.5 py-2 text-base"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--df-text-secondary)]">
                  Standard lead time (days)
                </label>
                <input
                  type="number"
                  min="1"
                  value={leadTimeDraft}
                  onChange={(e) => setLeadTimeDraft(e.target.value)}
                  className="df-input w-full rounded-xl px-3.5 py-2 font-mono-data text-base"
                />
              </div>
              <div className="flex justify-end sm:col-span-2">
                <button
                  type="submit"
                  className="rounded-xl px-5 py-2 text-base font-semibold"
                  style={{
                    backgroundColor: 'var(--df-accent)',
                    color: 'var(--df-accent-ink)',
                  }}
                >
                  Save changes
                </button>
              </div>
            </form>
          )}
        </section>

        {/* 5. Certifications */}
        <section className="df-surface rounded-2xl">
          <button
            type="button"
            onClick={() => setOpenCerts((v) => !v)}
            className="flex w-full items-center justify-between px-6 py-4 text-left"
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-display text-[20px] font-semibold text-[var(--df-text-primary)]">
                Certifications ({company.certifications.length})
              </span>
              <SourceTag label={sources.certifications} />
            </div>
            <ChevronDown
              className={`h-5 w-5 text-[var(--df-text-secondary)] transition ${
                openCerts ? 'rotate-180' : ''
              }`}
            />
          </button>
          {openCerts && (
            <div
              className="space-y-4 border-t px-6 py-5"
              style={{ borderColor: 'var(--df-border)' }}
            >
              <div className="flex flex-wrap gap-2">
                {ALL_CERTIFICATIONS.map((cert) => {
                  const active = company.certifications.includes(cert);
                  return (
                    <button
                      key={cert}
                      type="button"
                      onClick={() => toggleCertification(cert)}
                      className="rounded-lg border px-3.5 py-1.5 font-mono-data text-sm font-medium transition"
                      style={{
                        borderColor: active ? 'var(--df-success)' : 'var(--df-border)',
                        color: active ? 'var(--df-success)' : 'var(--df-text-secondary)',
                      }}
                    >
                      {cert}
                    </button>
                  );
                })}
              </div>
              <p className="text-sm text-[var(--df-text-secondary)]">
                {company.verification.evidenceNote}
              </p>
            </div>
          )}
        </section>

        {/* 6. Delivery regions */}
        <section className="df-surface rounded-2xl">
          <button
            type="button"
            onClick={() => setOpenRegions((v) => !v)}
            className="flex w-full items-center justify-between px-6 py-4 text-left"
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-display text-[20px] font-semibold text-[var(--df-text-primary)]">
                Delivery regions
              </span>
              <SourceTag label={sources.regions} />
            </div>
            <ChevronDown
              className={`h-5 w-5 text-[var(--df-text-secondary)] transition ${
                openRegions ? 'rotate-180' : ''
              }`}
            />
          </button>
          {openRegions && (
            <form
              onSubmit={handleSaveRegions}
              className="space-y-3 border-t px-6 py-5"
              style={{ borderColor: 'var(--df-border)' }}
            >
              <label className="block text-sm font-medium text-[var(--df-text-secondary)]">
                Regions served (comma-separated Indian states or Pan India)
              </label>
              <input
                type="text"
                value={regionsDraft}
                onChange={(e) => setRegionsDraft(e.target.value)}
                className="df-input w-full rounded-xl px-3.5 py-2 text-base"
              />
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={onResetDemoData}
                  className="inline-flex items-center gap-1.5 text-sm text-[var(--df-text-secondary)] hover:text-[var(--df-danger)]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset all demo data</span>
                </button>
                <button
                  type="submit"
                  className="rounded-xl px-5 py-2 text-base font-semibold"
                  style={{
                    backgroundColor: 'var(--df-accent)',
                    color: 'var(--df-accent-ink)',
                  }}
                >
                  Save changes
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
};
