import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Sparkles,
  X,
} from 'lucide-react';
import {
  Company,
  CompanyFieldSources,
  DemoUserAccount,
  FieldSourceLabel,
} from '../types/dealflow';
import { parseNaturalLanguageIntake } from '../engine/nlpIntake';
import {
  ALL_CERTIFICATIONS,
  INDIAN_STATES,
  extractTags,
  inferDomain,
  parseQuantityString,
} from '../engine/domainTaxonomy';

interface AuthOnboardingModalProps {
  initialMode: 'signin' | 'signup';
  existingUsers: DemoUserAccount[];
  companies: Company[];
  onClose: () => void;
  onSignInSuccess: (user: DemoUserAccount) => void;
  onCompleteSignUp: (user: DemoUserAccount, newCompany: Company) => void;
}

const EXAMPLE_INTRO =
  'We are a snack manufacturing business based in Bhopal, Madhya Pradesh. We manufacture packaged snacks and namkeen. We need food-grade packaging pouches, 20,000 units every month, delivery in Madhya Pradesh, FSSAI-compliant material. We also have 8 tonnes per month spare manufacturing capacity available for contract manufacturing, minimum order 500 kg.';

export const AuthOnboardingModal: React.FC<AuthOnboardingModalProps> = ({
  initialMode,
  existingUsers,
  companies,
  onClose,
  onSignInSuccess,
  onCompleteSignUp,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Sign-in state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  // Screen 1: Account fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');

  // Screen 2: Natural-language intro
  const [introText, setIntroText] = useState('');

  // Screen 3: Editable extracted fields + field source tracking
  const [draftCompanyName, setDraftCompanyName] = useState('');
  const [draftIndustry, setDraftIndustry] = useState('Food processing');
  const [draftCity, setDraftCity] = useState('Bhopal');
  const [draftState, setDraftState] = useState('Madhya Pradesh');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftCapabilityTitle, setDraftCapabilityTitle] = useState('');
  const [draftNeedTitle, setDraftNeedTitle] = useState('');
  const [draftMonthlyQty, setDraftMonthlyQty] = useState('');
  const [draftCommercialTerms, setDraftCommercialTerms] = useState('30 days net · MOQ 500 kg');
  const [draftCerts, setDraftCerts] = useState<string[]>(['FSSAI']);
  const [draftDeliveryRegions, setDraftDeliveryRegions] = useState('Madhya Pradesh');
  const [draftCompanySize, setDraftCompanySize] = useState('45');

  const [sourceTags, setSourceTags] = useState<Record<string, FieldSourceLabel>>({
    overview: 'Extracted from your description',
    offers: 'Extracted from your description',
    needs: 'Extracted from your description',
    commercial: 'Extracted from your description',
    certifications: 'Extracted from your description',
    regions: 'Extracted from your description',
  });

  const [createdPayload, setCreatedPayload] = useState<{
    user: DemoUserAccount;
    company: Company;
  } | null>(null);

  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const matched = existingUsers.find(
      (u) =>
        u.email.toLowerCase() === loginEmail.trim().toLowerCase() &&
        u.password === loginPassword
    );
    if (!matched) {
      setAuthError('Invalid demo email or password. Use a demo quick-login or create an account.');
      return;
    }
    onSignInSuccess(matched);
  };

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!fullName.trim() || !email.trim() || !password.trim() || !companyName.trim()) {
      setAuthError('Please fill in all fields.');
      return;
    }
    const emailTaken = existingUsers.some(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (emailTaken) {
      setAuthError(
        'A demo account with this email already exists. Please sign in or use a different business email.'
      );
      return;
    }
    setStep(2);
  };

  const handleExtractFromIntro = (e: React.FormEvent) => {
    e.preventDefault();
    if (!introText.trim()) return;
    const parsed = parseNaturalLanguageIntake(introText);
    const firstNeed = parsed.extractedNeeds[0];
    const firstOffer = parsed.extractedOffers[0];

    setDraftCompanyName(companyName.trim() || parsed.companyName || 'My Business');
    setDraftIndustry(parsed.industry || 'Food processing');
    setDraftCity(parsed.city || 'Bhopal');
    setDraftState(parsed.state || 'Madhya Pradesh');
    setDraftDescription(introText.trim());
    setDraftCapabilityTitle(
      firstOffer?.title || 'Contract manufacturing / product supply'
    );
    setDraftNeedTitle(firstNeed?.title || 'Verified B2B supplier');
    setDraftMonthlyQty(firstNeed?.quantity || '20,000 units per month');
    setDraftCommercialTerms(
      firstNeed?.budget_inr_per_unit
        ? `₹${firstNeed.budget_inr_per_unit[0]}–₹${firstNeed.budget_inr_per_unit[1]}/unit · 30 days net`
        : '30 days net · Standard MOQ'
    );
    setDraftCerts(
      firstNeed?.required_certifications?.length
        ? firstNeed.required_certifications
        : ['FSSAI']
    );
    setDraftDeliveryRegions(
      firstNeed?.delivery_region ||
        firstOffer?.regions_served.join(', ') ||
        parsed.state ||
        'Madhya Pradesh'
    );
    setDraftCompanySize('35');

    setSourceTags({
      overview: 'Extracted from your description',
      offers: firstOffer ? 'Extracted from your description' : 'Added by you',
      needs: firstNeed ? 'Extracted from your description' : 'Added by you',
      commercial: 'Extracted from your description',
      certifications: 'Extracted from your description',
      regions: 'Extracted from your description',
    });

    setStep(3);
  };

  const markEdited = (section: keyof CompanyFieldSources) => {
    setSourceTags((prev) => ({
      ...prev,
      [section]: 'Manually edited',
    }));
  };

  const handleApproveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const newCompanyId = `u-${Date.now()}`;
    const regionsList = draftDeliveryRegions
      .split(',')
      .map((r) => r.trim())
      .filter(Boolean);

    const parsedOffer = draftCapabilityTitle.trim()
      ? [
          {
            id: `${newCompanyId}-o1`,
            title: draftCapabilityTitle.trim(),
            description: draftDescription.trim(),
            domain: inferDomain(`${draftCapabilityTitle} ${draftDescription}`),
            tags: extractTags(`${draftCapabilityTitle} ${draftDescription}`),
            min_order: '500 kg',
            minOrderParsed: parseQuantityString('500 kg'),
            regions_served: regionsList.length ? regionsList : [draftState],
          },
        ]
      : [];

    const parsedNeed = draftNeedTitle.trim()
      ? [
          {
            id: `${newCompanyId}-n1`,
            title: draftNeedTitle.trim(),
            description: draftDescription.trim(),
            domain: inferDomain(`${draftNeedTitle} ${draftDescription}`),
            tags: extractTags(`${draftNeedTitle} ${draftDescription}`),
            quantity: draftMonthlyQty.trim() || undefined,
            quantityParsed: parseQuantityString(draftMonthlyQty),
            required_certifications: draftCerts.length ? draftCerts : undefined,
            delivery_region: regionsList[0] || draftState,
          },
        ]
      : [];

    const newCompany: Company = {
      id: newCompanyId,
      name: draftCompanyName.trim() || companyName.trim(),
      industry: draftIndustry.trim() || 'Food processing',
      city: draftCity.trim() || 'Bhopal',
      state: draftState.trim() || 'Madhya Pradesh',
      description: draftDescription.trim(),
      employees: Math.max(1, parseInt(draftCompanySize, 10) || 25),
      years_active: 1,
      certifications: draftCerts,
      roles: [
        ...(parsedNeed.length ? (['buyer'] as const) : []),
        ...(parsedOffer.length ? (['seller'] as const) : []),
        ...(parsedNeed.length && parsedOffer.length ? (['collaborator'] as const) : []),
      ],
      offers: parsedOffer,
      needs: parsedNeed,
      dataSource: 'user_created',
      paymentTerms: draftCommercialTerms.trim(),
      leadTimeDays: 10,
      lastUpdated: now,
      fieldSources: sourceTags,
      verification: {
        status: 'user_declared',
        responseRatePct: 100,
        avgResponseHours: 4,
        profileReviewsCount: 0,
        avgRating: 0,
        evidenceNote:
          'Added during demo onboarding · Self-declared profile (not externally verified).',
      },
    };

    const newUser: DemoUserAccount = {
      id: `user-${Date.now()}`,
      fullName: fullName.trim(),
      email: email.trim(),
      password,
      companyId: newCompanyId,
      createdAt: now,
      isDemoAccount: true,
    };

    setCreatedPayload({ user: newUser, company: newCompany });
    setStep(4);
  };

  const toggleDraftCert = (cert: string) => {
    markEdited('certifications');
    setDraftCerts((prev) =>
      prev.includes(cert) ? prev.filter((c) => c !== cert) : [...prev, cert]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border p-6 sm:p-8"
        style={{
          backgroundColor: 'var(--df-bg)',
          borderColor: 'var(--df-border-strong)',
        }}
      >
        {/* Honest Demo Auth Banner */}
        <div
          className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-sm"
          style={{
            borderColor: 'var(--df-secondary-accent)',
            backgroundColor: 'var(--df-secondary-soft)',
            color: 'var(--df-secondary-accent)',
          }}
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <FlaskConical className="h-4 w-4 shrink-0" />
            Demo Authentication · Stored locally in your browser (not production security)
          </span>
          <button
            onClick={onClose}
            aria-label="Close authentication modal"
            className="rounded p-1 hover:bg-black/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher (Sign in vs Create account) */}
        {step !== 4 && (
          <div className="mb-6 flex gap-2 border-b pb-4" style={{ borderColor: 'var(--df-border)' }}>
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setAuthError(null);
              }}
              className="rounded-lg px-4 py-2 text-base font-semibold transition"
              style={{
                backgroundColor: mode === 'signin' ? 'var(--df-accent-soft)' : 'transparent',
                color: mode === 'signin' ? 'var(--df-text-primary)' : 'var(--df-text-secondary)',
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setStep(1);
                setAuthError(null);
              }}
              className="rounded-lg px-4 py-2 text-base font-semibold transition"
              style={{
                backgroundColor: mode === 'signup' ? 'var(--df-accent-soft)' : 'transparent',
                color: mode === 'signup' ? 'var(--df-text-primary)' : 'var(--df-text-secondary)',
              }}
            >
              Create account
            </button>
          </div>
        )}

        {authError && (
          <div
            className="mb-4 rounded-xl border px-4 py-3 text-sm font-medium"
            style={{
              borderColor: 'var(--df-danger)',
              color: 'var(--df-danger)',
            }}
          >
            {authError}
          </div>
        )}

        {/* SIGN IN VIEW */}
        {mode === 'signin' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-[28px] font-semibold text-[var(--df-text-primary)]">
                Sign in to DealFlow
              </h2>
              <p className="mt-1 text-base text-[var(--df-text-secondary)]">
                Access your isolated demo business profile or test the Sharma Foods showcase.
              </p>
            </div>

            <form onSubmit={handleSignInSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--df-text-secondary)]">
                  Business email
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="demo@sharmafoods.in"
                  className="df-input w-full rounded-xl px-4 py-2.5 text-base"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--df-text-secondary)]">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter demo password"
                  className="df-input w-full rounded-xl px-4 py-2.5 text-base"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl py-3 text-base font-semibold"
                style={{
                  backgroundColor: 'var(--df-accent)',
                  color: 'var(--df-accent-ink)',
                }}
              >
                Sign in →
              </button>
            </form>

            {/* Quick Demo Account Buttons */}
            <div className="border-t pt-5" style={{ borderColor: 'var(--df-border)' }}>
              <div className="mb-3 text-sm font-semibold text-[var(--df-text-secondary)]">
                Quick Demo Accounts (1-Click Sign In)
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {existingUsers.slice(0, 4).map((u) => {
                  const comp = companies.find((c) => c.id === u.companyId);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onSignInSuccess(u)}
                      className="df-surface rounded-xl p-3.5 text-left transition hover:border-[var(--df-accent)]"
                    >
                      <div className="text-base font-semibold text-[var(--df-text-primary)]">
                        {comp?.name || u.fullName}
                      </div>
                      <div className="text-sm text-[var(--df-text-secondary)]">{u.email}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* CREATE ACCOUNT — 4-SCREEN ONBOARDING FLOW */}
        {mode === 'signup' && step === 1 && (
          <form onSubmit={handleStep1Next} className="space-y-4">
            <div>
              <div className="text-sm font-semibold" style={{ color: 'var(--df-accent)' }}>
                Step 1 of 4
              </div>
              <h2 className="mt-1 font-display text-[28px] font-semibold text-[var(--df-text-primary)]">
                Create your account
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-[var(--df-text-secondary)]">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="df-input w-full rounded-xl px-4 py-2.5 text-base"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--df-text-secondary)]">
                  Business email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="founder@yourcompany.in"
                  className="df-input w-full rounded-xl px-4 py-2.5 text-base"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--df-text-secondary)]">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create demo password"
                  className="df-input w-full rounded-xl px-4 py-2.5 text-base"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-[var(--df-text-secondary)]">
                  Company name
                </label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g., Malwa Spice & Snacks Pvt. Ltd."
                  className="df-input w-full rounded-xl px-4 py-2.5 text-base"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl px-6 py-3 text-base font-semibold"
                style={{
                  backgroundColor: 'var(--df-accent)',
                  color: 'var(--df-accent-ink)',
                }}
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}

        {/* SCREEN 2: Business Introduction */}
        {mode === 'signup' && step === 2 && (
          <form onSubmit={handleExtractFromIntro} className="space-y-4">
            <div>
              <div className="text-sm font-semibold" style={{ color: 'var(--df-accent)' }}>
                Step 2 of 4
              </div>
              <h2 className="mt-1 font-display text-[28px] font-semibold text-[var(--df-text-primary)]">
                Tell us about your business.
              </h2>
              <p className="mt-1 text-base text-[var(--df-text-secondary)]">
                Describe what you manufacture or sell, what suppliers you need, monthly volumes, and delivery regions.
              </p>
            </div>

            <div>
              <textarea
                rows={6}
                required
                value={introText}
                onChange={(e) => setIntroText(e.target.value)}
                placeholder={EXAMPLE_INTRO}
                className="df-input w-full rounded-xl p-4 text-base leading-relaxed"
              />
              <button
                type="button"
                onClick={() => setIntroText(EXAMPLE_INTRO)}
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
                style={{ color: 'var(--df-secondary-accent)' }}
              >
                <Sparkles className="h-4 w-4" />
                <span>Fill with snack manufacturer example</span>
              </button>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 text-base text-[var(--df-text-secondary)] hover:text-[var(--df-text-primary)]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl px-6 py-3 text-base font-semibold"
                style={{
                  backgroundColor: 'var(--df-accent)',
                  color: 'var(--df-accent-ink)',
                }}
              >
                <span>Extract Structured Profile</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}

        {/* SCREEN 3: Review & Approve Extracted Information */}
        {mode === 'signup' && step === 3 && (
          <form onSubmit={handleApproveProfile} className="space-y-4">
            <div>
              <div className="text-sm font-semibold" style={{ color: 'var(--df-accent)' }}>
                Step 3 of 4 · Explicit Review Required
              </div>
              <h2 className="mt-1 font-display text-[28px] font-semibold text-[var(--df-text-primary)]">
                Review &amp; confirm extracted details
              </h2>
              <p className="mt-1 text-base text-[var(--df-text-secondary)]">
                Verify or edit any field before saving. Edited fields are tagged &quot;Manually edited&quot;.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium text-[var(--df-text-secondary)]">Company name</span>
                  <span className="text-[var(--df-secondary-accent)]">{sourceTags.overview}</span>
                </div>
                <input
                  type="text"
                  required
                  value={draftCompanyName}
                  onChange={(e) => {
                    setDraftCompanyName(e.target.value);
                    markEdited('overview');
                  }}
                  className="df-input w-full rounded-xl px-3.5 py-2 text-base"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium text-[var(--df-text-secondary)]">Industry</span>
                  <span className="text-[var(--df-secondary-accent)]">{sourceTags.overview}</span>
                </div>
                <input
                  type="text"
                  required
                  value={draftIndustry}
                  onChange={(e) => {
                    setDraftIndustry(e.target.value);
                    markEdited('overview');
                  }}
                  className="df-input w-full rounded-xl px-3.5 py-2 text-base"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-[var(--df-text-secondary)]">
                  City
                </label>
                <input
                  type="text"
                  required
                  value={draftCity}
                  onChange={(e) => {
                    setDraftCity(e.target.value);
                    markEdited('overview');
                  }}
                  className="df-input w-full rounded-xl px-3.5 py-2 text-base"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-[var(--df-text-secondary)]">
                  State
                </label>
                <select
                  value={draftState}
                  onChange={(e) => {
                    setDraftState(e.target.value);
                    markEdited('overview');
                  }}
                  className="df-input w-full rounded-xl px-3.5 py-2 text-base"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-[var(--df-text-secondary)]">
                  Company description
                </label>
                <textarea
                  rows={2}
                  value={draftDescription}
                  onChange={(e) => {
                    setDraftDescription(e.target.value);
                    markEdited('overview');
                  }}
                  className="df-input w-full rounded-xl p-3 text-base"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium text-[var(--df-text-secondary)]">
                    Capabilities (What we offer)
                  </span>
                  <span className="text-[var(--df-secondary-accent)]">{sourceTags.offers}</span>
                </div>
                <input
                  type="text"
                  value={draftCapabilityTitle}
                  onChange={(e) => {
                    setDraftCapabilityTitle(e.target.value);
                    markEdited('offers');
                  }}
                  className="df-input w-full rounded-xl px-3.5 py-2 text-base"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium text-[var(--df-text-secondary)]">
                    Requirements (What we need)
                  </span>
                  <span className="text-[var(--df-secondary-accent)]">{sourceTags.needs}</span>
                </div>
                <input
                  type="text"
                  value={draftNeedTitle}
                  onChange={(e) => {
                    setDraftNeedTitle(e.target.value);
                    markEdited('needs');
                  }}
                  className="df-input w-full rounded-xl px-3.5 py-2 text-base"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-[var(--df-text-secondary)]">
                  Monthly quantity
                </label>
                <input
                  type="text"
                  value={draftMonthlyQty}
                  onChange={(e) => {
                    setDraftMonthlyQty(e.target.value);
                    markEdited('needs');
                  }}
                  className="df-input w-full rounded-xl px-3.5 py-2 font-mono-data text-base"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-[var(--df-text-secondary)]">
                  Commercial terms
                </label>
                <input
                  type="text"
                  value={draftCommercialTerms}
                  onChange={(e) => {
                    setDraftCommercialTerms(e.target.value);
                    markEdited('commercial');
                  }}
                  className="df-input w-full rounded-xl px-3.5 py-2 text-base"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-[var(--df-text-secondary)]">
                  Delivery regions
                </label>
                <input
                  type="text"
                  value={draftDeliveryRegions}
                  onChange={(e) => {
                    setDraftDeliveryRegions(e.target.value);
                    markEdited('regions');
                  }}
                  className="df-input w-full rounded-xl px-3.5 py-2 text-base"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-[var(--df-text-secondary)]">
                  Company size (employees)
                </label>
                <input
                  type="number"
                  min="1"
                  value={draftCompanySize}
                  onChange={(e) => {
                    setDraftCompanySize(e.target.value);
                    markEdited('overview');
                  }}
                  className="df-input w-full rounded-xl px-3.5 py-2 font-mono-data text-base"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="font-medium text-[var(--df-text-secondary)]">Certifications</span>
                  <span className="text-[var(--df-secondary-accent)]">
                    {sourceTags.certifications}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {ALL_CERTIFICATIONS.slice(0, 6).map((cert) => {
                    const active = draftCerts.includes(cert);
                    return (
                      <button
                        key={cert}
                        type="button"
                        onClick={() => toggleDraftCert(cert)}
                        className="rounded-lg border px-3 py-1 font-mono-data text-sm font-medium"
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
              </div>
            </div>

            <div className="flex items-center justify-between pt-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 text-base text-[var(--df-text-secondary)] hover:text-[var(--df-text-primary)]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Edit description</span>
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl px-6 py-3 text-base font-semibold"
                style={{
                  backgroundColor: 'var(--df-accent)',
                  color: 'var(--df-accent-ink)',
                }}
              >
                <span>Approve &amp; Create Profile</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}

        {/* SCREEN 4: Business Profile Confirmation */}
        {mode === 'signup' && step === 4 && createdPayload && (
          <div className="space-y-6 py-4 text-center">
            <div
              className="mx-auto flex h-14 w-14 items-center justify-center rounded-full"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--df-success) 16%, transparent)',
                color: 'var(--df-success)',
              }}
            >
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <div>
              <h2 className="font-hero text-[34px] font-semibold text-[var(--df-text-primary)]">
                Your business profile is ready.
              </h2>
              <p className="mx-auto mt-2 max-w-md text-base text-[var(--df-text-secondary)]">
                <strong className="text-[var(--df-text-primary)]">
                  {createdPayload.company.name}
                </strong>{' '}
                is now active in your isolated demo workspace. You can review or edit source tags anytime in My Business.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onCompleteSignUp(createdPayload.user, createdPayload.company)}
              className="inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-[17px] font-semibold"
              style={{
                backgroundColor: 'var(--df-accent)',
                color: 'var(--df-accent-ink)',
              }}
            >
              <span>Discover Opportunities</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
