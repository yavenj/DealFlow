import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Minus,
  Network,
  Sparkles,
  Target,
} from 'lucide-react';
import { MatchResult } from '../types/dealflow';

interface LandingSectionsProps {
  onFocusDiscoveryInput: () => void;
  onOpenZeyn: () => void;
  onOpenSynergyMap: () => void;
  sampleMatch?: MatchResult;
}

const FAQ_ITEMS: Array<{ id: string; question: string; answer: string }> = [
  {
    id: 'what-is-dealflow',
    question: 'What is DealFlow?',
    answer:
      'DealFlow is an intelligent B2B opportunity discovery platform built to help businesses find compatible suppliers, buyers, and collaborators. Instead of browsing static keyword directories, you describe what you need and what you offer in plain language and receive ranked, explainable matches.',
  },
  {
    id: 'who-can-use',
    question: 'Who can use DealFlow?',
    answer:
      'Any B2B buyer, seller, or manufacturing/service collaborator—from regional food processors and packaging converters to D2C brands, logistics operators, and distributors. One business profile can act as a buyer, seller, and collaborator at the same time.',
  },
  {
    id: 'how-matching-works',
    question: 'How does business matching work?',
    answer:
      'First, DealFlow converts your plain-language description into structured fields such as capability domain, monthly quantity, delivery region, budget band, and required certifications. Next, mandatory hard constraints exclude businesses that cannot meet your region, certification, or minimum order requirements before ranking the remaining qualified partners.',
  },
  {
    id: 'how-compatibility-calculated',
    question: 'How does DealFlow calculate compatibility?',
    answer:
      'Compatibility is calculated deterministically across five inspectable factors: capability and requirement alignment (up to 45 points), two-sided reciprocal fit (up to 20 points), commercial term and pricing overlap (up to 15 points), profile trust signals (up to 10 points), and geographic proximity (up to 10 points).',
  },
  {
    id: 'are-companies-verified',
    question: 'Are companies verified?',
    answer:
      'Not externally in this demo version. The current catalog uses the HackNova starter dataset and synthetic demo businesses, clearly labeled with simulated or unverified status badges. User-created profiles are marked as self-declared. DealFlow does not connect to live government or tax registries yet and never claims external verification where none occurred.',
  },
  {
    id: 'what-is-zeyn',
    question: 'What is ZEYN?',
    answer:
      'ZEYN is DealFlow’s Business Intelligence Companion. It helps you interpret your top matches, spot reverse opportunities for spare capacity, prepare Smart RFQs, and explore Synergy Map insights using your live application data. Currently, ZEYN runs deterministically inside the app without an external AI backend.',
  },
  {
    id: 'what-is-synergy-map',
    question: 'What is the Synergy Map?',
    answer:
      'The Synergy Map is an interactive relationship view showing how two businesses fit together across four dimensions: Business Compatibility, projected Net Business Profit, projected Collaborative Profit (without double-counting), and simulated Feedback Intelligence. All financial figures are clearly marked as illustrative projections rather than guaranteed outcomes.',
  },
  {
    id: 'is-dealflow-free',
    question: 'Is DealFlow free?',
    answer:
      'Yes—the current HackNova 2026 prototype is completely free to explore with demo authentication and local browser persistence. In a production rollout, core profile creation and basic discovery are planned to remain free, with optional paid tiers for automated RFQs, analytics, and verified onboarding.',
  },
];

export const LandingSections: React.FC<LandingSectionsProps> = ({
  onFocusDiscoveryInput,
  onOpenZeyn,
  onOpenSynergyMap,
}) => {
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  const toggleFaq = (id: string) => {
    setOpenFaqId((curr) => (curr === id ? null : id));
  };

  return (
    <div className="mt-20 space-y-24 sm:mt-28 sm:space-y-32">
      {/* 1. HOW DEALFLOW WORKS */}
      <motion.section
        id="how-it-works"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.35 }}
        className="scroll-mt-24 border-t pt-16"
        style={{ borderColor: 'var(--df-border)' }}
      >
        <div className="max-w-2xl">
          <div
            className="text-sm font-semibold uppercase tracking-widest"
            style={{ color: 'var(--df-secondary-accent)' }}
          >
            How DealFlow Works
          </div>
          <h2 className="mt-3 font-hero text-[34px] font-semibold leading-tight text-[var(--df-text-primary)] sm:text-[44px]">
            From business needs to meaningful connections.
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
          {[
            {
              num: '01',
              title: 'Tell us what you need.',
              body: 'Describe your business requirements and capabilities in plain language.',
              accent: 'var(--df-accent)',
            },
            {
              num: '02',
              title: 'Discover the right connections.',
              body: 'Our matching engine identifies businesses based on compatibility, capabilities and commercial requirements.',
              accent: 'var(--df-secondary-accent)',
            },
            {
              num: '03',
              title: 'Turn opportunities into partnerships.',
              body: 'Connect, exchange requests and move promising opportunities forward.',
              accent: 'var(--df-success)',
            },
          ].map((step) => (
            <div
              key={step.num}
              className="border-t pt-6"
              style={{ borderColor: 'var(--df-border-strong)' }}
            >
              <div
                className="font-mono-data text-base font-semibold"
                style={{ color: step.accent }}
              >
                {step.num}
              </div>
              <h3 className="mt-3 font-display text-[22px] font-semibold text-[var(--df-text-primary)]">
                {step.title}
              </h3>
              <p className="mt-3 text-[17px] leading-relaxed text-[var(--df-text-secondary)]">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </motion.section>

      {/* 2. BEYOND BUSINESS DISCOVERY */}
      <motion.section
        id="beyond-discovery"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.35 }}
        className="scroll-mt-24 border-t pt-16"
        style={{ borderColor: 'var(--df-border)' }}
      >
        <div className="max-w-2xl">
          <div
            className="text-sm font-semibold uppercase tracking-widest"
            style={{ color: 'var(--df-accent)' }}
          >
            Beyond Business Discovery
          </div>
          <h2 className="mt-3 font-hero text-[34px] font-semibold leading-tight text-[var(--df-text-primary)] sm:text-[42px]">
            Intelligence designed for real commercial decisions.
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Pillar 1: Intelligent Matching */}
          <div className="df-surface flex flex-col justify-between rounded-2xl p-7">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono-data text-sm font-semibold uppercase tracking-wider text-[var(--df-text-secondary)]">
                  Intelligent Matching
                </span>
                <Target className="h-5 w-5" style={{ color: 'var(--df-accent)' }} />
              </div>
              <p className="mt-4 text-[17px] leading-relaxed text-[var(--df-text-primary)]">
                Find businesses based on actual compatibility rather than just industry keywords.
              </p>

              {/* Minimal visual preview */}
              <div
                className="mt-6 space-y-2 rounded-xl border p-4 text-sm"
                style={{ borderColor: 'var(--df-border)', backgroundColor: 'var(--df-bg)' }}
              >
                <div className="flex items-center justify-between text-[var(--df-text-secondary)]">
                  <span>Region · MP</span>
                  <span className="font-mono-data font-semibold" style={{ color: 'var(--df-success)' }}>
                    PASSED
                  </span>
                </div>
                <div className="flex items-center justify-between text-[var(--df-text-secondary)]">
                  <span>FSSAI Compliance</span>
                  <span className="font-mono-data font-semibold" style={{ color: 'var(--df-success)' }}>
                    PASSED
                  </span>
                </div>
                <div className="flex items-center justify-between text-[var(--df-text-secondary)]">
                  <span>MOQ ≤ 20,000 units</span>
                  <span className="font-mono-data font-semibold" style={{ color: 'var(--df-success)' }}>
                    PASSED
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onFocusDiscoveryInput}
              className="mt-6 inline-flex items-center gap-2 text-base font-semibold hover:underline"
              style={{ color: 'var(--df-accent)' }}
            >
              <span>Try natural-language matching</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Pillar 2: ZEYN */}
          <div className="df-surface flex flex-col justify-between rounded-2xl p-7">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono-data text-sm font-semibold uppercase tracking-wider text-[var(--df-text-secondary)]">
                  ZEYN
                </span>
                <Sparkles
                  className="h-5 w-5"
                  style={{ color: 'var(--df-secondary-accent)' }}
                />
              </div>
              <p className="mt-4 text-[17px] leading-relaxed text-[var(--df-text-primary)]">
                Your Business Intelligence Companion. Get insights, understand matches and discover opportunities.
              </p>

              {/* Minimal conversational preview */}
              <div
                className="mt-6 space-y-2.5 rounded-xl border p-4 text-sm"
                style={{ borderColor: 'var(--df-border)', backgroundColor: 'var(--df-bg)' }}
              >
                <div className="font-medium text-[var(--df-text-primary)]">
                  &ldquo;Hello! I&apos;m Zeyn.&rdquo;
                </div>
                <div className="text-[var(--df-text-secondary)]">
                  Ask me to explain your strongest match, surface spare-capacity buyers, or draft a Smart RFQ.
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenZeyn}
              className="mt-6 inline-flex items-center gap-2 text-base font-semibold hover:underline"
              style={{ color: 'var(--df-secondary-accent)' }}
            >
              <span>Ask ZEYN now</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Pillar 3: The Synergy Map */}
          <div className="df-surface flex flex-col justify-between rounded-2xl p-7">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono-data text-sm font-semibold uppercase tracking-wider text-[var(--df-text-secondary)]">
                  The Synergy Map
                </span>
                <Network className="h-5 w-5" style={{ color: 'var(--df-success)' }} />
              </div>
              <p className="mt-4 text-[17px] leading-relaxed text-[var(--df-text-primary)]">
                Visualise business compatibility, projected financial benefits and collaboration insights.
              </p>

              {/* Minimal SVG connection graphic */}
              <div
                className="mt-6 rounded-xl border p-4"
                style={{ borderColor: 'var(--df-border)', backgroundColor: 'var(--df-bg)' }}
              >
                <svg
                  viewBox="0 0 240 60"
                  className="h-14 w-full"
                  aria-hidden="true"
                >
                  <circle cx="32" cy="30" r="10" fill="var(--df-accent)" />
                  <circle cx="208" cy="30" r="10" fill="var(--df-secondary-accent)" />
                  <path
                    d="M 46 30 Q 120 6 194 30"
                    fill="none"
                    stroke="var(--df-accent)"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <path
                    d="M 194 30 Q 120 54 46 30"
                    fill="none"
                    stroke="var(--df-secondary-accent)"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <rect
                    x="94"
                    y="17"
                    width="52"
                    height="26"
                    rx="13"
                    fill="var(--df-bg-secondary)"
                    stroke="var(--df-border-strong)"
                  />
                  <text
                    x="120"
                    y="34"
                    textAnchor="middle"
                    fill="var(--df-text-primary)"
                    fontSize="11"
                    className="font-mono-data"
                    fontWeight="600"
                  >
                    Fit %
                  </text>
                </svg>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenSynergyMap}
              className="mt-6 inline-flex items-center gap-2 text-base font-semibold hover:underline"
              style={{ color: 'var(--df-success)' }}
            >
              <span>Explore The Synergy Map</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </motion.section>

      {/* 3. WHY DEALFLOW? */}
      <motion.section
        id="why-dealflow"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.35 }}
        className="scroll-mt-24 border-t pt-16"
        style={{ borderColor: 'var(--df-border)' }}
      >
        <div className="max-w-2xl">
          <div className="text-sm font-semibold uppercase tracking-widest text-[var(--df-text-secondary)]">
            Why DealFlow?
          </div>
          <h2 className="mt-3 font-hero text-[34px] font-semibold leading-tight text-[var(--df-text-primary)] sm:text-[44px]">
            More than a business directory.
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Traditional Directories */}
          <div className="df-surface rounded-2xl p-8">
            <h3 className="font-display text-[22px] font-semibold text-[var(--df-text-secondary)]">
              Traditional directories
            </h3>
            <ul className="mt-6 space-y-4 text-[17px] text-[var(--df-text-secondary)]">
              {[
                'Show company listings.',
                'Depend on keyword searches.',
                'Leave compatibility evaluation to the user.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <Minus className="mt-1.5 h-4 w-4 shrink-0 text-[var(--df-text-secondary)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* DealFlow */}
          <div
            className="df-surface rounded-2xl p-8"
            style={{ borderColor: 'var(--df-accent)' }}
          >
            <h3
              className="font-display text-[22px] font-semibold"
              style={{ color: 'var(--df-accent)' }}
            >
              DealFlow
            </h3>
            <ul className="mt-6 space-y-4 text-[17px] text-[var(--df-text-primary)]">
              {[
                'Matches business needs with actual capabilities.',
                'Evaluates commercial compatibility.',
                'Explains why a match is relevant.',
                'Helps turn discoveries into connections.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <Check
                    className="mt-1 h-5 w-5 shrink-0"
                    style={{ color: 'var(--df-success)' }}
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </motion.section>

      {/* 4. FREQUENTLY ASKED QUESTIONS */}
      <motion.section
        id="faqs"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.35 }}
        className="mx-auto max-w-4xl scroll-mt-24 border-t pt-16"
        style={{ borderColor: 'var(--df-border)' }}
      >
        <div className="text-center">
          <div className="text-sm font-semibold uppercase tracking-widest text-[var(--df-text-secondary)]">
            Frequently Asked Questions
          </div>
          <h2 className="mt-3 font-hero text-[34px] font-semibold text-[var(--df-text-primary)] sm:text-[42px]">
            Clear answers, zero guesswork.
          </h2>
        </div>

        <div
          className="mt-10 divide-y rounded-2xl border"
          style={{
            borderColor: 'var(--df-border)',
            backgroundColor: 'var(--df-bg-secondary)',
          }}
        >
          {FAQ_ITEMS.map((faq) => {
            const isOpen = openFaqId === faq.id;
            const panelId = `faq-panel-${faq.id}`;
            const btnId = `faq-btn-${faq.id}`;

            return (
              <div key={faq.id} style={{ borderColor: 'var(--df-border)' }}>
                <button
                  id={btnId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleFaq(faq.id)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition hover:opacity-90"
                >
                  <span className="font-display text-[19px] font-semibold text-[var(--df-text-primary)] sm:text-[21px]">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[var(--df-text-secondary)] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-labelledby={btnId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <p className="px-6 pb-6 text-[16px] leading-relaxed text-[var(--df-text-secondary)] sm:text-[17px]">
                        {faq.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </motion.section>

      {/* 5. FINAL CALL TO ACTION */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.35 }}
        className="border-t pt-16 text-center"
        style={{ borderColor: 'var(--df-border)' }}
      >
        <div className="df-surface mx-auto max-w-4xl rounded-3xl px-6 py-14 sm:px-12 sm:py-16">
          <h2 className="font-hero text-[34px] font-semibold leading-tight text-[var(--df-text-primary)] sm:text-[46px]">
            Your next business opportunity is closer than you think.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[17px] leading-relaxed text-[var(--df-text-secondary)] sm:text-[18px]">
            Discover businesses that complement what you need and what you offer.
          </p>
          <div className="mt-8">
            <button
              type="button"
              onClick={onFocusDiscoveryInput}
              className="inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-[17px] font-semibold transition hover:opacity-95"
              style={{
                backgroundColor: 'var(--df-accent)',
                color: 'var(--df-accent-ink)',
              }}
            >
              <span>Discover Opportunities</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </motion.section>
    </div>
  );
};
