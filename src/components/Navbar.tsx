import React from 'react';
import { ChevronDown, LogOut, Moon, Sun, UserPlus } from 'lucide-react';
import { Company, DemoUserAccount } from '../types/dealflow';
import { useTheme } from '../context/ThemeContext';

import { InfoPageRoute } from './InfoPagesView';

export type PrimaryRoute = 'discover' | 'connections' | 'business' | InfoPageRoute;

interface NavbarProps {
  activeRoute: PrimaryRoute;
  onNavigate: (route: PrimaryRoute) => void;
  companies: Company[];
  activeCompany: Company;
  onSelectCompany: (companyId: string) => void;
  connectionsBadge: number;
  currentUser: DemoUserAccount | null;
  onOpenSignIn: () => void;
  onOpenSignUp: () => void;
  onSignOut: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeRoute,
  onNavigate,
  companies,
  activeCompany,
  onSelectCompany,
  connectionsBadge,
  currentUser,
  onOpenSignIn,
  onOpenSignUp,
  onSignOut,
}) => {
  const { theme, toggleTheme } = useTheme();

  const navItems: Array<{ id: 'discover' | 'connections' | 'business'; label: string; count?: number }> = [
    { id: 'discover', label: 'Discover' },
    {
      id: 'connections',
      label: 'Connections',
      count: connectionsBadge > 0 ? connectionsBadge : undefined,
    },
    { id: 'business', label: 'My Business' },
  ];

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--df-bg) 90%, transparent)',
        borderColor: 'var(--df-border)',
      }}
    >
      <div className="mx-auto flex min-h-[72px] max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-3 sm:px-8">
        {/* Brand */}
        <button
          onClick={() => onNavigate('discover')}
          className="flex items-center gap-3 text-left"
        >
          <span
            className="flex h-8 w-8 items-center justify-center rounded-md font-display text-base font-bold"
            style={{
              backgroundColor: 'var(--df-accent)',
              color: 'var(--df-accent-ink)',
            }}
          >
            D
          </span>
          <span className="font-display text-xl font-bold tracking-tight text-[var(--df-text-primary)]">
            DealFlow
          </span>
        </button>

        {/* Primary Navigation */}
        <nav className="flex items-center gap-1 sm:gap-2">
          {navItems.map((item) => {
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className="flex items-center gap-2 rounded-lg px-3.5 py-2 text-base font-medium transition"
                style={{
                  backgroundColor: active ? 'var(--df-accent-soft)' : 'transparent',
                  color: active ? 'var(--df-text-primary)' : 'var(--df-text-secondary)',
                }}
              >
                <span>{item.label}</span>
                {item.count !== undefined && (
                  <span
                    className="rounded-full px-2 py-0.5 font-mono-data text-sm font-semibold"
                    style={{
                      backgroundColor: 'var(--df-accent-soft)',
                      color: 'var(--df-accent)',
                    }}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Theme Toggle + Auth / Business Switcher */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Theme Switcher */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light editorial mode' : 'Switch to obsidian dark mode'}
            className="df-surface inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--df-text-primary)] hover:border-[var(--df-border-strong)]"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-[#F5B749]" />
                <span className="hidden md:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-[#527A37]" />
                <span className="hidden md:inline">Dark</span>
              </>
            )}
          </button>

          {/* Active Business Switcher (useful for quick demo switching) */}
          <div className="relative hidden lg:block">
            <select
              aria-label="Switch active business perspective"
              value={activeCompany.id}
              onChange={(e) => onSelectCompany(e.target.value)}
              className="df-input appearance-none rounded-lg py-2 pl-3 pr-8 text-sm font-medium"
            >
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.city}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-3 h-4 w-4 text-[var(--df-text-secondary)]" />
          </div>

          {/* Auth Controls */}
          {currentUser ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('business')}
                className="df-surface rounded-lg px-3 py-2 text-sm font-medium text-[var(--df-text-primary)]"
                title={`Signed in as ${currentUser.fullName} (${currentUser.email})`}
              >
                {currentUser.fullName.split(' ')[0]} ·{' '}
                <span className="text-[var(--df-text-secondary)]">Demo</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="df-surface rounded-lg p-2 text-[var(--df-text-secondary)] hover:text-[var(--df-text-primary)]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenSignIn}
                className="df-surface rounded-lg px-3.5 py-2 text-base font-medium text-[var(--df-text-primary)] hover:border-[var(--df-border-strong)]"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={onOpenSignUp}
                className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-base font-semibold transition"
                style={{
                  backgroundColor: 'var(--df-accent)',
                  color: 'var(--df-accent-ink)',
                }}
              >
                <UserPlus className="h-4 w-4" />
                <span>Create account</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Business Switcher */}
      <div
        className="border-t px-5 py-2 lg:hidden"
        style={{ borderColor: 'var(--df-border)' }}
      >
        <select
          aria-label="Switch active business on mobile"
          value={activeCompany.id}
          onChange={(e) => onSelectCompany(e.target.value)}
          className="df-input w-full rounded-lg px-3 py-2 text-sm font-medium"
        >
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              Viewing as: {c.name} ({c.city})
            </option>
          ))}
        </select>
      </div>
    </header>
  );
};
