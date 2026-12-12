import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import {
  Company,
  ConnectionRequest,
  MatchResult,
  SuccessMetricsReport,
} from '../types/dealflow';
import { formatInr } from '../engine/domainTaxonomy';
import { PrimaryRoute } from './Navbar';

interface ZeynDrawerProps {
  activeCompany: Company;
  qualifiedMatches: MatchResult[];
  reverseMatches: MatchResult[];
  excludedMatches: MatchResult[];
  requests: ConnectionRequest[];
  metrics: SuccessMetricsReport;
  onViewMatch: (match: MatchResult) => void;
  onOpenSynergyMap: (match?: MatchResult) => void;
  onOpenCompare: () => void;
  onNavigate: (route: PrimaryRoute) => void;
  isOpen?: boolean;
  onOpenChange?: (next: boolean) => void;
}

interface ZeynMessage {
  id: string;
  sender: 'zeyn' | 'user';
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

const SUGGESTED_ACTIONS = [
  'Find my best supplier',
  'Explain my strongest match',
  'Discover new opportunities',
  'Compare potential partners',
  'Help me prepare an RFQ',
  'Analyse my business compatibility',
];

export const ZeynDrawer: React.FC<ZeynDrawerProps> = ({
  activeCompany,
  qualifiedMatches,
  reverseMatches,
  excludedMatches,
  requests,
  metrics,
  onViewMatch,
  onOpenSynergyMap,
  onOpenCompare,
  onNavigate,
  isOpen,
  onOpenChange,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isOpen !== undefined ? isOpen : internalOpen;
  const setOpen = (next: boolean) => {
    if (onOpenChange) onOpenChange(next);
    else setInternalOpen(next);
  };
  const [input, setInput] = useState('');
  const [showBenchmarks, setShowBenchmarks] = useState(false);
  const [messages, setMessages] = useState<ZeynMessage[]>([]);

  const topMatch = qualifiedMatches[0];
  const topReverse = reverseMatches[0];

  const generateReply = (prompt: string): ZeynMessage => {
    const q = prompt.toLowerCase();
    const id = `zeyn-${Date.now()}`;

    if (q.includes('best supplier') || q.includes('strongest match') || q.includes('explain')) {
      if (!topMatch) {
        return {
          id,
          sender: 'zeyn',
          text: `${activeCompany.name} has no qualified suppliers under current filters. Try relaxing your delivery or budget constraints on Discover.`,
        };
      }
      return {
        id,
        sender: 'zeyn',
        text: `Your strongest match is ${topMatch.targetCompany.name} (${topMatch.score}% compatibility in ${topMatch.targetCompany.city}). They passed all mandatory checks (${topMatch.constraints
          .map((c) => c.name)
          .join(', ')}), and ${
          topMatch.direction === 'two_sided'
            ? 'also have a reciprocal requirement matching your capabilities.'
            : 'match your commercial budget.'
        }`,
        actionLabel: `View ${topMatch.targetCompany.name}`,
        onAction: () => {
          setOpen(false);
          onViewMatch(topMatch);
        },
      };
    }

    if (q.includes('discover') || q.includes('opportunit') || q.includes('reverse')) {
      if (!topReverse) {
        return {
          id,
          sender: 'zeyn',
          text: `Add what ${activeCompany.name} offers in My Business so I can spot businesses actively looking for your spare capacity.`,
          actionLabel: 'Go to My Business',
          onAction: () => {
            setOpen(false);
            onNavigate('business');
          },
        };
      }
      return {
        id,
        sender: 'zeyn',
        text: `I found ${reverseMatches.length} businesses looking for what ${activeCompany.name} offers. Top lead: ${topReverse.targetCompany.name} needs ${
          topReverse.reverseMatchedNeed?.title.toLowerCase() || 'your capability'
        } (projected ${formatInr(topReverse.estimatedMonthlyValueInr)}/mo).`,
        actionLabel: `Explore ${topReverse.targetCompany.name}`,
        onAction: () => {
          setOpen(false);
          onViewMatch(topReverse);
        },
      };
    }

    if (q.includes('compare')) {
      const top3 = qualifiedMatches.slice(0, 3);
      return {
        id,
        sender: 'zeyn',
        text:
          top3.length >= 2
            ? `Your top candidates are ${top3
                .map((m) => `${m.targetCompany.name} (${m.score}%)`)
                .join(', ')}. Select any 2–4 cards on Discover or open Comparison Studio now.`
            : 'Need at least 2 qualified matches to run a side-by-side comparison.',
        actionLabel: top3.length >= 2 ? 'Compare Top Matches' : undefined,
        onAction:
          top3.length >= 2
            ? () => {
                setOpen(false);
                onOpenCompare();
              }
            : undefined,
      };
    }

    if (q.includes('rfq')) {
      if (!topMatch) {
        return {
          id,
          sender: 'zeyn',
          text: 'Select a qualified supplier first, then click "Create Smart RFQ" inside their match drawer to auto-fill quantity, target unit price, and certifications.',
        };
      }
      return {
        id,
        sender: 'zeyn',
        text: `I can pre-fill a Smart RFQ for ${topMatch.targetCompany.name} using your ${
          topMatch.matchedNeed?.quantity || 'declared volume'
        } and ${
          topMatch.matchedNeed?.required_certifications?.join(', ') || 'compliance'
        } specs. Open their match view to review and send.`,
        actionLabel: 'Prepare Smart RFQ',
        onAction: () => {
          setOpen(false);
          onViewMatch(topMatch);
        },
      };
    }

    if (q.includes('compatib') || q.includes('synergy')) {
      return {
        id,
        sender: 'zeyn',
        text: `I can visualize compatibility, projected Net Business Profit, Collaborative Profit, and simulated feedback between ${activeCompany.name} and ${
          topMatch?.targetCompany.name || 'any partner'
        } on The Synergy Map.`,
        actionLabel: 'Open The Synergy Map',
        onAction: () => {
          setOpen(false);
          onOpenSynergyMap(topMatch);
        },
      };
    }

    const pendingIncoming = requests.filter(
      (r) => r.toCompanyId === activeCompany.id && r.status === 'Requested'
    ).length;

    return {
      id,
      sender: 'zeyn',
      text: `For ${activeCompany.name}: ${qualifiedMatches.length} qualified matches are ready, ${excludedMatches.length} non-compliant vendors were excluded, ${reverseMatches.length} reverse leads match your offers, and you have ${pendingIncoming} pending incoming request(s). (Answered locally using live application data.)`,
    };
  };

  const handleAsk = (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;
    const userMsg: ZeynMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };
    const reply = generateReply(trimmed);
    setMessages((prev) => [...prev, userMsg, reply]);
    setInput('');
  };

  return (
    <>
      {/* Discreet Floating ZEYN Trigger */}
      <button
        onClick={() => setOpen(true)}
        aria-label="Open ZEYN Business Intelligence Companion"
        className="df-surface fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full px-5 py-3 text-base font-semibold text-[var(--df-text-primary)] shadow-lg transition hover:border-[var(--df-accent)]"
      >
        <Sparkles className="h-4 w-4" style={{ color: 'var(--df-accent)' }} />
        <span>ZEYN</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm">
          <div
            className="flex h-full w-full max-w-lg flex-col border-l"
            style={{
              backgroundColor: 'var(--df-bg)',
              borderColor: 'var(--df-border-strong)',
            }}
          >
            {/* Header */}
            <div
              className="flex items-start justify-between gap-3 border-b px-6 py-5"
              style={{ borderColor: 'var(--df-border)' }}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: 'var(--df-accent)',
                      color: 'var(--df-accent-ink)',
                    }}
                  >
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <span className="font-display text-lg font-bold text-[var(--df-text-primary)]">
                    ZEYN
                  </span>
                </div>
                <p className="mt-1 text-sm text-[var(--df-text-secondary)]">
                  ZEYN — Your Business Intelligence Companion.
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close ZEYN"
                className="rounded-lg p-1.5 text-[var(--df-text-secondary)] hover:text-[var(--df-text-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Conversational Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
              {/* Greeting */}
              <div className="df-surface rounded-2xl p-5">
                <h3 className="font-hero text-2xl font-semibold text-[var(--df-text-primary)]">
                  Hello! I&apos;m Zeyn.
                </h3>
                <p className="mt-1.5 text-base text-[var(--df-text-secondary)]">
                  What&apos;s happening with your business today?
                </p>
                <p className="mt-2 text-sm text-[var(--df-text-secondary)]">
                  Context: <strong className="text-[var(--df-text-primary)]">{activeCompany.name}</strong> ·{' '}
                  {qualifiedMatches.length} qualified matches · {reverseMatches.length} reverse leads
                </p>
              </div>

              {/* Suggested Actions */}
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_ACTIONS.map((action) => (
                  <button
                    key={action}
                    type="button"
                    onClick={() => handleAsk(action)}
                    className="df-surface rounded-xl px-3.5 py-2 text-sm font-medium text-[var(--df-text-primary)] transition hover:border-[var(--df-accent)]"
                  >
                    {action}
                  </button>
                ))}
              </div>

              {/* Thread */}
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-2xl p-4 text-base leading-relaxed ${
                    msg.sender === 'user'
                      ? 'ml-8 border border-[var(--df-border-strong)] bg-[var(--df-bg-secondary)] text-[var(--df-text-primary)]'
                      : 'mr-4 border border-[var(--df-border)] bg-[var(--df-card)] text-[var(--df-text-primary)]'
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.actionLabel && msg.onAction && (
                    <button
                      type="button"
                      onClick={msg.onAction}
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
                      style={{ color: 'var(--df-accent)' }}
                    >
                      <span>{msg.actionLabel}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}

              {/* Honest Offline Fallback + Benchmarks Disclosure */}
              <div className="df-surface rounded-xl">
                <button
                  type="button"
                  onClick={() => setShowBenchmarks((v) => !v)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-[var(--df-text-secondary)] hover:text-[var(--df-text-primary)]"
                >
                  <span>Data Intelligence &amp; Benchmark Metrics</span>
                  <ChevronDown
                    className={`h-4 w-4 transition ${showBenchmarks ? 'rotate-180' : ''}`}
                  />
                </button>
                {showBenchmarks && (
                  <div
                    className="grid grid-cols-2 gap-3 border-t p-4 font-mono-data text-sm"
                    style={{ borderColor: 'var(--df-border)' }}
                  >
                    <div>
                      <span className="block text-sm text-[var(--df-text-secondary)]">
                        Constraint Accuracy
                      </span>
                      <span className="font-bold" style={{ color: 'var(--df-success)' }}>
                        {metrics.constraintAccuracyPct}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-sm text-[var(--df-text-secondary)]">
                        Match Precision@5
                      </span>
                      <span className="font-bold" style={{ color: 'var(--df-accent)' }}>
                        {metrics.precisionAt5Pct}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-sm text-[var(--df-text-secondary)]">
                        Intake Accuracy
                      </span>
                      <span
                        className="font-bold"
                        style={{ color: 'var(--df-secondary-accent)' }}
                      >
                        {metrics.avgIntakeAccuracyPct}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-sm text-[var(--df-text-secondary)]">
                        First Match Latency
                      </span>
                      <span className="font-bold text-[var(--df-text-primary)]">
                        {metrics.timeToFirstQualifiedMatchMs} ms
                      </span>
                    </div>
                    <div className="col-span-2 font-sans text-sm text-[var(--df-text-secondary)]">
                      Zeyn currently operates using deterministic local matching data (no external AI backend key required).
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Message Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAsk(input);
              }}
              className="border-t p-4"
              style={{ borderColor: 'var(--df-border)' }}
            >
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask Zeyn about matches, RFQs, or synergy..."
                  className="df-input flex-1 rounded-xl px-4 py-2.5 text-base"
                />
                <button
                  type="submit"
                  aria-label="Send message to Zeyn"
                  className="inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-base font-semibold"
                  style={{
                    backgroundColor: 'var(--df-accent)',
                    color: 'var(--df-accent-ink)',
                  }}
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
