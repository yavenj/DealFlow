import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy, Info } from 'lucide-react';
import { PrimaryRoute } from './Navbar';

export type InfoPageRoute =
  | 'about'
  | 'vision'
  | 'contact'
  | 'help'
  | 'privacy'
  | 'terms';

interface InfoPagesViewProps {
  page: InfoPageRoute;
  onNavigate: (route: PrimaryRoute) => void;
  onScrollToFaq: () => void;
}

export const InfoPagesView: React.FC<InfoPagesViewProps> = ({
  page,
  onNavigate,
  onScrollToFaq,
}) => {
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [draftPrepared, setDraftPrepared] = useState(false);
  const [copied, setCopied] = useState(false);

  const backToDiscover = (
    <button
      type="button"
      onClick={() => onNavigate('discover')}
      className="inline-flex items-center gap-2 text-base font-medium text-[var(--df-text-secondary)] hover:text-[var(--df-text-primary)]"
    >
      <ArrowLeft className="h-4 w-4" />
      <span>Back to Discover</span>
    </button>
  );

  if (page === 'about') {
    return (
      <div className="mx-auto max-w-4xl px-5 pb-24 pt-12 sm:px-8 sm:pt-16">
        {backToDiscover}
        <div className="mt-8">
          <div
            className="text-sm font-semibold uppercase tracking-widest"
            style={{ color: 'var(--df-accent)' }}
          >
            About DealFlow
          </div>
          <h1 className="mt-3 font-hero text-[36px] font-semibold leading-tight text-[var(--df-text-primary)] sm:text-[48px]">
            Business opportunities should never be limited by who you already know.
          </h1>
        </div>

        <div className="mt-10 space-y-8 text-[17px] leading-relaxed text-[var(--df-text-secondary)]">
          <section className="df-surface rounded-2xl p-7">
            <h2 className="font-display text-[24px] font-semibold text-[var(--df-text-primary)]">
              Why DealFlow exists
            </h2>
            <p className="mt-3">
              Most B2B partnerships still begin through personal referrals, trade fairs, or cold
              outreach. When a growing business needs a compliant supplier or wants to monetize
              spare production capacity outside its immediate network, existing directories fall
              short.
            </p>
          </section>

          <section className="df-surface rounded-2xl p-7">
            <h2 className="font-display text-[24px] font-semibold text-[var(--df-text-primary)]">
              The problem with traditional B2B discovery
            </h2>
            <p className="mt-3">
              Traditional directories list companies by broad industry labels and leave the hard work
              to the user. Searching for &ldquo;packaging supplier&rdquo; returns hundreds of names
              without filtering by minimum order quantity, food-safety certification, delivery region,
              or unit pricing—and rarely helps two businesses discover reciprocal ways to work
              together.
            </p>
          </section>

          <section className="df-surface rounded-2xl p-7">
            <h2 className="font-display text-[24px] font-semibold text-[var(--df-text-primary)]">
              Our approach to intelligent compatibility
            </h2>
            <p className="mt-3">
              DealFlow is an emerging product prototype built for HackNova 2026. Rather than treating
              discovery as a keyword search, it converts plain-language descriptions into structured
              needs and capabilities, enforces hard constraints first, and explains every match score
              transparently.
            </p>
          </section>

          <section className="df-surface rounded-2xl p-7">
            <h2 className="font-display text-[24px] font-semibold text-[var(--df-text-primary)]">
              Our vision for a connected business ecosystem
            </h2>
            <p className="mt-3">
              We want small and mid-sized manufacturers, brands, logistics providers, and service
              partners to find each other based on real operational fit—turning unused capacity into
              revenue and sourcing needs into trusted, long-term commercial relationships.
            </p>
          </section>
        </div>

        <div className="mt-10 flex flex-wrap gap-4">
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="inline-flex items-center gap-2 rounded-xl px-6 py-3 text-base font-semibold"
            style={{
              backgroundColor: 'var(--df-accent)',
              color: 'var(--df-accent-ink)',
            }}
          >
            <span>Discover Opportunities</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('vision')}
            className="df-surface rounded-xl px-6 py-3 text-base font-medium text-[var(--df-text-primary)]"
          >
            Read Our Vision
          </button>
        </div>
      </div>
    );
  }

  if (page === 'vision') {
    return (
      <div className="mx-auto max-w-4xl px-5 pb-24 pt-12 sm:px-8 sm:pt-16">
        {backToDiscover}
        <div className="mt-8">
          <div
            className="text-sm font-semibold uppercase tracking-widest"
            style={{ color: 'var(--df-secondary-accent)' }}
          >
            Our Vision
          </div>
          <h1 className="mt-3 font-hero text-[36px] font-semibold leading-tight text-[var(--df-text-primary)] sm:text-[48px]">
            Replace cold outreach with transparent commercial fit.
          </h1>
        </div>

        <div className="mt-10 space-y-6 text-[17px] leading-relaxed text-[var(--df-text-secondary)]">
          <div className="df-surface rounded-2xl p-7">
            <h2 className="font-display text-[22px] font-semibold text-[var(--df-text-primary)]">
              1. Explainable over opaque
            </h2>
            <p className="mt-2">
              Business owners should never be asked to trust an opaque score. Every recommendation on
              DealFlow shows exactly which requirement met which capability, and which mandatory
              constraints passed or failed.
            </p>
          </div>
          <div className="df-surface rounded-2xl p-7">
            <h2 className="font-display text-[22px] font-semibold text-[var(--df-text-primary)]">
              2. Two-sided by default
            </h2>
            <p className="mt-2">
              A manufacturer sourcing packaging today may also have spare capacity to offer tomorrow.
              Our goal is an ecosystem where businesses surface both procurement partners and
              reverse revenue opportunities in one place.
            </p>
          </div>
          <div className="df-surface rounded-2xl p-7">
            <h2 className="font-display text-[22px] font-semibold text-[var(--df-text-primary)]">
              3. Honest about data provenance
            </h2>
            <p className="mt-2">
              Trust depends on knowing what is confirmed and what is self-declared. DealFlow clearly
              labels where every profile field came from and distinguishes simulated demo records
              from external verification.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (page === 'contact') {
    const formattedDraft = `To: DealFlow Demo Desk (Placeholder — no live email server configured)\nFrom: ${
      contactName || 'Business Visitor'
    } (${contactEmail || 'no-email-provided'})\nMessage:\n${contactMessage}`;

    return (
      <div className="mx-auto max-w-3xl px-5 pb-24 pt-12 sm:px-8 sm:pt-16">
        {backToDiscover}
        <div className="mt-8">
          <div className="text-sm font-semibold uppercase tracking-widest text-[var(--df-text-secondary)]">
            Contact
          </div>
          <h1 className="mt-3 font-hero text-[36px] font-semibold text-[var(--df-text-primary)] sm:text-[44px]">
            Get in touch with DealFlow
          </h1>
          <p className="mt-3 text-[17px] leading-relaxed text-[var(--df-text-secondary)]">
            DealFlow is currently running as an interactive hackathon prototype. No live mail server,
            physical office address, or phone line is attached to this demo.
          </p>
        </div>

        <div
          className="mt-6 flex items-start gap-3 rounded-2xl border p-4 text-[15px]"
          style={{
            borderColor: 'var(--df-secondary-accent)',
            backgroundColor: 'var(--df-secondary-soft)',
            color: 'var(--df-secondary-accent)',
          }}
        >
          <Info className="mt-0.5 h-5 w-5 shrink-0" />
          <span>
            Placeholder contact channel: preparing a message below creates a local copyable draft—it
            does not transmit data to an external inbox.
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setDraftPrepared(true);
            setCopied(false);
          }}
          className="df-surface mt-6 space-y-4 rounded-2xl p-6"
        >
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--df-text-secondary)]">
              Your name
            </label>
            <input
              type="text"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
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
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="name@company.in"
              className="df-input w-full rounded-xl px-4 py-2.5 text-base"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--df-text-secondary)]">
              Inquiry message
            </label>
            <textarea
              rows={4}
              required
              value={contactMessage}
              onChange={(e) => setContactMessage(e.target.value)}
              placeholder="Tell us about your partnership or feedback..."
              className="df-input w-full rounded-xl p-4 text-base"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl px-6 py-3 text-base font-semibold"
            style={{
              backgroundColor: 'var(--df-accent)',
              color: 'var(--df-accent-ink)',
            }}
          >
            Prepare Inquiry Draft
          </button>

          {draftPrepared && (
            <div
              className="mt-4 rounded-xl border p-4 text-[15px]"
              style={{ borderColor: 'var(--df-border)', backgroundColor: 'var(--df-bg)' }}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--df-text-primary)]">
                  Local Draft Ready (Not Transmitted)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(formattedDraft);
                    setCopied(true);
                  }}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold"
                  style={{ color: 'var(--df-accent)' }}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  <span>{copied ? 'Copied' : 'Copy Draft'}</span>
                </button>
              </div>
              <pre className="mt-2 whitespace-pre-wrap font-sans text-sm text-[var(--df-text-secondary)]">
                {formattedDraft}
              </pre>
            </div>
          )}
        </form>
      </div>
    );
  }

  if (page === 'help') {
    return (
      <div className="mx-auto max-w-4xl px-5 pb-24 pt-12 sm:px-8 sm:pt-16">
        {backToDiscover}
        <div className="mt-8">
          <div className="text-sm font-semibold uppercase tracking-widest text-[var(--df-text-secondary)]">
            Help Centre
          </div>
          <h1 className="mt-3 font-hero text-[36px] font-semibold text-[var(--df-text-primary)] sm:text-[44px]">
            Using DealFlow effectively
          </h1>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {[
            {
              title: 'Plain-language discovery',
              body: 'Include your product or service, monthly quantity, target state, and mandatory certifications (such as FSSAI or ISO 9001) in one sentence for accurate extraction.',
            },
            {
              title: 'Understanding excluded matches',
              body: 'Click "Excluded" above the match results to inspect suppliers blocked by mandatory delivery region, minimum order quantity, budget, or certification rules.',
            },
            {
              title: 'Using The Synergy Map',
              body: 'Click "Synergy Map" on any match card to inspect compatibility drivers, projected Net Business Profit, Collaborative Profit, and simulated feedback.',
            },
            {
              title: 'Testing two-sided Deal Rooms',
              body: 'After sending an introduction or Smart RFQ, open Connections and click "View as [Partner]" to accept or negotiate from the receiving company’s perspective.',
            },
          ].map((card) => (
            <div key={card.title} className="df-surface rounded-2xl p-6">
              <h2 className="font-display text-[21px] font-semibold text-[var(--df-text-primary)]">
                {card.title}
              </h2>
              <p className="mt-2 text-base leading-relaxed text-[var(--df-text-secondary)]">
                {card.body}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8">
          <button
            type="button"
            onClick={onScrollToFaq}
            className="df-surface rounded-xl px-5 py-3 text-base font-medium text-[var(--df-text-primary)]"
          >
            Jump to Frequently Asked Questions →
          </button>
        </div>
      </div>
    );
  }

  if (page === 'privacy') {
    return (
      <div className="mx-auto max-w-3xl px-5 pb-24 pt-12 sm:px-8 sm:pt-16">
        {backToDiscover}
        <h1 className="mt-8 font-hero text-[36px] font-semibold text-[var(--df-text-primary)] sm:text-[44px]">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-[var(--df-text-secondary)]">
          Prototype Notice · Updated December 2026
        </p>

        <div className="mt-8 space-y-6 text-[17px] leading-relaxed text-[var(--df-text-secondary)]">
          <p>
            <strong className="text-[var(--df-text-primary)]">Local Demo Storage:</strong> DealFlow
            currently runs entirely in your browser. Demo accounts, business profiles, connection
            requests, Smart RFQs, and theme preferences are stored locally in your browser&apos;s{' '}
            <code className="font-mono-data text-sm">localStorage</code>.
          </p>
          <p>
            <strong className="text-[var(--df-text-primary)]">No External Data Transmission:</strong>{' '}
            Information entered during onboarding or discovery is not transmitted to external
            third-party analytics, advertising networks, or remote AI APIs in this demo build.
          </p>
          <p>
            <strong className="text-[var(--df-text-primary)]">Fictional Catalog:</strong> Seeded
            businesses in the catalog are fictional demo records containing no real personal contact
            information. Do not enter sensitive production passwords or confidential trade secrets
            into the demo authentication flow.
          </p>
        </div>
      </div>
    );
  }

  // Terms of Service
  return (
    <div className="mx-auto max-w-3xl px-5 pb-24 pt-12 sm:px-8 sm:pt-16">
      {backToDiscover}
      <h1 className="mt-8 font-hero text-[36px] font-semibold text-[var(--df-text-primary)] sm:text-[44px]">
        Terms of Service
      </h1>
      <p className="mt-2 text-sm text-[var(--df-text-secondary)]">
        HackNova 2026 Demonstration Terms · Updated December 2026
      </p>

      <div className="mt-8 space-y-6 text-[17px] leading-relaxed text-[var(--df-text-secondary)]">
        <p>
          <strong className="text-[var(--df-text-primary)]">Demonstration Prototype:</strong>{' '}
          DealFlow is provided as an interactive prototype to demonstrate two-sided B2B matching,
          hard-constraint filtering, and commercial workflow concepts.
        </p>
        <p>
          <strong className="text-[var(--df-text-primary)]">Illustrative Projections:</strong>{' '}
          Financial figures shown in Opportunity summaries and The Synergy Map—including projected
          Net Business Profit and Collaborative Profit—are illustrative estimates derived from
          declared inputs and are not guaranteed financial outcomes.
        </p>
        <p>
          <strong className="text-[var(--df-text-primary)]">Verification Disclaimer:</strong>{' '}
          Simulated verification indicators inside this demo do not constitute legal, regulatory,
          FSSAI, GST, or credit due diligence. Businesses must independently verify partners before
          entering commercial contracts.
        </p>
      </div>
    </div>
  );
};
