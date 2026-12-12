import React from 'react';
import { PrimaryRoute } from './Navbar';

interface FooterProps {
  onNavigateRoute: (route: PrimaryRoute) => void;
  onScrollToSection: (sectionId: string, rolePreset?: 'buyer' | 'seller' | 'collaborator') => void;
  onOpenZeyn: () => void;
  onOpenSynergyMap: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigateRoute,
  onScrollToSection,
  onOpenZeyn,
  onOpenSynergyMap,
}) => {
  const linkClass =
    'text-left text-[15px] text-[var(--df-text-secondary)] transition hover:text-[var(--df-text-primary)]';

  return (
    <footer
      className="border-t"
      style={{
        backgroundColor: 'var(--df-bg-secondary)',
        borderColor: 'var(--df-border)',
      }}
    >
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="min-w-0 lg:col-span-4">
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-7 w-7 items-center justify-center rounded-md font-display text-sm font-bold"
                style={{
                  backgroundColor: 'var(--df-accent)',
                  color: 'var(--df-accent-ink)',
                }}
              >
                D
              </span>
              <span className="font-display text-lg font-bold tracking-tight text-[var(--df-text-primary)]">
                DEALFLOW®
              </span>
            </div>
            <p className="mt-4 font-hero text-xl font-medium text-[var(--df-text-primary)]">
              Good businesses find each other.
            </p>
            <p className="mt-2.5 max-w-xs text-[15px] leading-relaxed text-[var(--df-text-secondary)]">
              An intelligent network connecting business needs, capabilities and opportunities.
            </p>
          </div>

          {/* 3 Right-Side Navigation Columns (PRODUCT, COMPANY, RESOURCES) */}
          <div className="grid min-w-0 grid-cols-1 gap-8 sm:grid-cols-3 lg:col-span-8">
            {/* PRODUCT */}
            <div className="min-w-0">
              <div className="text-sm font-semibold uppercase tracking-wider text-[var(--df-text-primary)]">
                Product
              </div>
              <ul className="mt-4 flex flex-col gap-3">
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollToSection('discover-workspace')}
                    className={linkClass}
                  >
                    Discover
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollToSection('how-it-works')}
                    className={linkClass}
                  >
                    How it works
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollToSection('beyond-discovery')}
                    className={linkClass}
                  >
                    Business Matching
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onOpenZeyn} className={linkClass}>
                    ZEYN
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onOpenSynergyMap} className={linkClass}>
                    Synergy Map
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateRoute('connections')}
                    className={linkClass}
                  >
                    Connections
                  </button>
                </li>
              </ul>
            </div>

            {/* COMPANY */}
            <div className="min-w-0">
              <div className="text-sm font-semibold uppercase tracking-wider text-[var(--df-text-primary)]">
                Company
              </div>
              <ul className="mt-4 flex flex-col gap-3">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateRoute('about')}
                    className={linkClass}
                  >
                    About Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateRoute('vision')}
                    className={linkClass}
                  >
                    Our Vision
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateRoute('contact')}
                    className={linkClass}
                  >
                    Contact
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollToSection('match-results', 'buyer')}
                    className={linkClass}
                  >
                    For Buyers
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollToSection('match-results', 'seller')}
                    className={linkClass}
                  >
                    For Sellers
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollToSection('match-results', 'collaborator')}
                    className={linkClass}
                  >
                    For Collaborators
                  </button>
                </li>
              </ul>
            </div>

            {/* RESOURCES */}
            <div className="min-w-0">
              <div className="text-sm font-semibold uppercase tracking-wider text-[var(--df-text-primary)]">
                Resources
              </div>
              <ul className="mt-4 flex flex-col gap-3">
                <li>
                  <button
                    type="button"
                    onClick={() => onScrollToSection('faqs')}
                    className={linkClass}
                  >
                    FAQs
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateRoute('help')}
                    className={linkClass}
                  >
                    Help Centre
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateRoute('privacy')}
                    className={linkClass}
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateRoute('terms')}
                    className={linkClass}
                  >
                    Terms of Service
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Footer */}
        <div
          className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t pt-8 text-sm text-[var(--df-text-secondary)]"
          style={{ borderColor: 'var(--df-border)' }}
        >
          <span>© 2026 DealFlow. All rights reserved.</span>
          <span>
            Emerging B2B compatibility prototype · Synthetic demo catalog &amp; illustrative projections
          </span>
        </div>
      </div>
    </footer>
  );
};
