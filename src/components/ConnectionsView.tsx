import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  CheckCircle2,
  FileSpreadsheet,
  Inbox,
  MessageSquare,
  XCircle,
} from 'lucide-react';
import { Company, ConnectionRequest, DealStage } from '../types/dealflow';
import { formatInr } from '../engine/domainTaxonomy';
import { LocationMapCard } from './LocationMapCard';

interface ConnectionsViewProps {
  activeCompany: Company;
  companies: Company[];
  requests: ConnectionRequest[];
  onUpdateStatus: (
    requestId: string,
    nextStatus: DealStage,
    actorName: string,
    responseNote?: string
  ) => void;
  onSwitchActiveCompany: (companyId: string) => void;
}

type ConnectionTab = 'received' | 'sent' | 'active';

export const ConnectionsView: React.FC<ConnectionsViewProps> = ({
  activeCompany,
  companies,
  requests,
  onUpdateStatus,
  onSwitchActiveCompany,
}) => {
  const [tab, setTab] = useState<ConnectionTab>('received');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState('');

  const received = useMemo(
    () => requests.filter((r) => r.toCompanyId === activeCompany.id),
    [requests, activeCompany.id]
  );
  const sent = useMemo(
    () => requests.filter((r) => r.fromCompanyId === activeCompany.id),
    [requests, activeCompany.id]
  );
  const activeDeals = useMemo(
    () =>
      requests.filter(
        (r) =>
          (r.fromCompanyId === activeCompany.id || r.toCompanyId === activeCompany.id) &&
          (r.status === 'Accepted' || r.status === 'In Discussion' || r.status === 'Closed')
      ),
    [requests, activeCompany.id]
  );

  const list =
    tab === 'received' ? received : tab === 'sent' ? sent : activeDeals;

  const selectedRequest = useMemo(() => {
    if (selectedId) {
      const found = list.find((r) => r.id === selectedId);
      if (found) return found;
    }
    return list[0] ?? null;
  }, [list, selectedId]);

  const selectedFromCompany = useMemo(() => {
    if (!selectedRequest) return null;
    return (
      companies.find((c) => c.id === selectedRequest.fromCompanyId) ?? {
        ...activeCompany,
        id: selectedRequest.fromCompanyId,
        name: selectedRequest.fromCompanyName,
        city: '',
        state: '',
      }
    );
  }, [companies, selectedRequest, activeCompany]);

  const selectedToCompany = useMemo(() => {
    if (!selectedRequest) return null;
    return (
      companies.find((c) => c.id === selectedRequest.toCompanyId) ?? {
        ...activeCompany,
        id: selectedRequest.toCompanyId,
        name: selectedRequest.toCompanyName,
        city: '',
        state: '',
      }
    );
  }, [companies, selectedRequest, activeCompany]);

  const tabs: Array<{ id: ConnectionTab; label: string; count: number }> = [
    { id: 'received', label: 'Received requests', count: received.length },
    { id: 'sent', label: 'Sent requests', count: sent.length },
    { id: 'active', label: 'Active deals', count: activeDeals.length },
  ];

  const getStageColor = (status: DealStage) => {
    if (status === 'Accepted' || status === 'Closed') return 'var(--df-success)';
    if (status === 'In Discussion') return 'var(--df-accent)';
    if (status === 'Declined') return 'var(--df-danger)';
    return 'var(--df-secondary-accent)';
  };

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-10 sm:px-8">
      <div
        className="flex flex-wrap items-end justify-between gap-4 border-b pb-6"
        style={{ borderColor: 'var(--df-border)' }}
      >
        <div>
          <h1 className="font-display text-[36px] font-semibold text-[var(--df-text-primary)] sm:text-[42px]">
            Connections
          </h1>
          <p className="mt-1 text-base text-[var(--df-text-secondary)]">
            Conversations and deal rooms for{' '}
            <span className="font-medium text-[var(--df-text-primary)]">{activeCompany.name}</span>.
          </p>
        </div>

        <div className="df-surface flex flex-wrap gap-1.5 rounded-xl p-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id);
                setSelectedId(null);
              }}
              className="rounded-lg px-3.5 py-2 text-sm font-medium transition"
              style={{
                backgroundColor: tab === t.id ? 'var(--df-accent-soft)' : 'transparent',
                color: tab === t.id ? 'var(--df-text-primary)' : 'var(--df-text-secondary)',
              }}
            >
              {t.label}{' '}
              <span className="ml-1 font-mono-data">{t.count}</span>
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <div className="df-surface mt-8 rounded-2xl p-12 text-center">
          <Inbox className="mx-auto h-8 w-8 text-[var(--df-text-secondary)]" />
          <p className="mt-3 text-lg font-medium text-[var(--df-text-primary)]">
            No{' '}
            {tab === 'received'
              ? 'received requests'
              : tab === 'sent'
              ? 'sent requests'
              : 'active deals'}{' '}
            yet.
          </p>
          <p className="mt-1 text-base text-[var(--df-text-secondary)]">
            Discover matches and send a connection request to start a Deal Room.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left List */}
          <div className="space-y-3 lg:col-span-5">
            {list.map((req) => {
              const isSelected = selectedRequest?.id === req.id;
              const counterparty =
                req.fromCompanyId === activeCompany.id
                  ? req.toCompanyName
                  : req.fromCompanyName;

              return (
                <button
                  key={req.id}
                  onClick={() => setSelectedId(req.id)}
                  className="df-card w-full rounded-2xl p-5 text-left transition"
                  style={{
                    borderColor: isSelected ? 'var(--df-secondary-accent)' : 'var(--df-border)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-[21px] font-semibold text-[var(--df-text-primary)]">
                      {counterparty}
                    </span>
                    <span
                      className="rounded-md border px-2.5 py-0.5 text-sm font-medium"
                      style={{
                        borderColor: getStageColor(req.status),
                        color: getStageColor(req.status),
                      }}
                    >
                      {req.status}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-1 text-[15px] text-[var(--df-text-secondary)]">
                    {req.subject}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between font-mono-data text-sm text-[var(--df-text-secondary)]">
                    <span>{req.matchScore}% match</span>
                    <span>{formatInr(req.estimatedMonthlyValueInr)}/mo</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Deal Room Detail */}
          {selectedRequest && (
            <div className="df-surface rounded-2xl p-6 lg:col-span-7">
              <div
                className="flex flex-wrap items-start justify-between gap-3 border-b pb-5"
                style={{ borderColor: 'var(--df-border)' }}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className="rounded-md border px-2.5 py-0.5 text-sm font-medium"
                      style={{
                        borderColor: getStageColor(selectedRequest.status),
                        color: getStageColor(selectedRequest.status),
                      }}
                    >
                      {selectedRequest.status}
                    </span>
                    <span
                      className="font-mono-data text-sm font-semibold"
                      style={{ color: 'var(--df-accent)' }}
                    >
                      {selectedRequest.matchScore}% compatibility
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-[26px] font-semibold text-[var(--df-text-primary)]">
                    {selectedRequest.fromCompanyName} → {selectedRequest.toCompanyName}
                  </h2>
                  <p className="mt-1 text-[15px] text-[var(--df-text-secondary)]">
                    {selectedRequest.subject}
                  </p>
                </div>

                {selectedRequest.toCompanyId !== activeCompany.id && (
                  <button
                    onClick={() => {
                      onSwitchActiveCompany(selectedRequest.toCompanyId);
                      setTab('received');
                      setSelectedId(selectedRequest.id);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold"
                    style={{
                      borderColor: 'var(--df-secondary-accent)',
                      backgroundColor: 'var(--df-secondary-soft)',
                      color: 'var(--df-secondary-accent)',
                    }}
                  >
                    <ArrowRightLeft className="h-4 w-4" />
                    <span>View as {selectedRequest.toCompanyName}</span>
                  </button>
                )}
              </div>

              <div className="mt-5 space-y-5 text-base">
                {selectedFromCompany && selectedToCompany && (
                  <LocationMapCard
                    mode="connection"
                    primaryCompany={selectedFromCompany}
                    secondaryCompany={selectedToCompany}
                  />
                )}

                <div
                  className="rounded-xl border p-4"
                  style={{ borderColor: 'var(--df-border)', backgroundColor: 'var(--df-bg)' }}
                >
                  <div className="text-sm font-semibold uppercase tracking-wider text-[var(--df-text-secondary)]">
                    Why you matched
                  </div>
                  <p
                    className="mt-1 font-medium"
                    style={{ color: 'var(--df-secondary-accent)' }}
                  >
                    {selectedRequest.matchedPairSummary}
                  </p>
                  <ul className="mt-2.5 space-y-1.5 text-[15px] text-[var(--df-text-secondary)]">
                    {selectedRequest.matchReasons.slice(0, 3).map((r, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2
                          className="mt-1 h-4 w-4 shrink-0"
                          style={{ color: 'var(--df-success)' }}
                        />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="mb-1.5 text-sm font-semibold uppercase tracking-wider text-[var(--df-text-secondary)]">
                    Introduction Message
                  </div>
                  <div
                    className="whitespace-pre-line rounded-xl border p-4 text-base leading-relaxed text-[var(--df-text-primary)]"
                    style={{ borderColor: 'var(--df-border)', backgroundColor: 'var(--df-bg)' }}
                  >
                    {selectedRequest.introMessage}
                  </div>
                </div>

                {selectedRequest.rfq && (
                  <div
                    className="rounded-xl border p-4 text-[15px]"
                    style={{
                      borderColor: 'var(--df-secondary-accent)',
                      backgroundColor: 'var(--df-bg)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="flex items-center gap-2 font-semibold"
                        style={{ color: 'var(--df-secondary-accent)' }}
                      >
                        <FileSpreadsheet className="h-4 w-4" />
                        Smart RFQ · {selectedRequest.rfq.rfqNumber}
                      </span>
                      <span className="font-mono-data text-sm text-[var(--df-text-secondary)]">
                        {selectedRequest.rfq.issuedAt}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2.5 text-[var(--df-text-secondary)]">
                      <div>
                        Item:{' '}
                        <strong className="text-[var(--df-text-primary)]">
                          {selectedRequest.rfq.itemTitle}
                        </strong>
                      </div>
                      <div>
                        Qty:{' '}
                        <strong className="font-mono-data text-[var(--df-text-primary)]">
                          {selectedRequest.rfq.quantity}
                        </strong>
                      </div>
                      <div>
                        Target:{' '}
                        <strong
                          className="font-mono-data"
                          style={{ color: 'var(--df-accent)' }}
                        >
                          {selectedRequest.rfq.targetUnitPriceInr}
                        </strong>
                      </div>
                      <div>
                        Region:{' '}
                        <strong className="text-[var(--df-text-primary)]">
                          {selectedRequest.rfq.deliveryRegion}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                {selectedRequest.responseNote && (
                  <div
                    className="rounded-xl border p-4 text-[15px]"
                    style={{
                      borderColor: 'var(--df-success)',
                      backgroundColor: 'color-mix(in srgb, var(--df-success) 10%, transparent)',
                    }}
                  >
                    <div className="font-semibold" style={{ color: 'var(--df-success)' }}>
                      Latest Response
                    </div>
                    <p className="mt-1 text-[var(--df-text-primary)]">
                      {selectedRequest.responseNote}
                    </p>
                  </div>
                )}

                {/* Deal Room Actions */}
                <div className="border-t pt-5" style={{ borderColor: 'var(--df-border)' }}>
                  <div className="mb-2 text-sm font-semibold uppercase tracking-wider text-[var(--df-text-secondary)]">
                    Deal Room Actions
                  </div>
                  <textarea
                    rows={2}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Add a short response or next step..."
                    className="df-input mb-3 w-full rounded-xl p-3 text-base"
                  />
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      onClick={() => {
                        onUpdateStatus(
                          selectedRequest.id,
                          'Accepted',
                          activeCompany.name,
                          noteInput || 'Accepted connection — sharing technical specifications.'
                        );
                        setNoteInput('');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-base font-semibold"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--df-success) 18%, transparent)',
                        color: 'var(--df-success)',
                      }}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Accept
                    </button>
                    <button
                      onClick={() => {
                        onUpdateStatus(
                          selectedRequest.id,
                          'In Discussion',
                          activeCompany.name,
                          noteInput || 'Moved to sample & pricing discussion.'
                        );
                        setNoteInput('');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-base font-semibold"
                      style={{
                        backgroundColor: 'var(--df-accent-soft)',
                        color: 'var(--df-accent)',
                      }}
                    >
                      <MessageSquare className="h-4 w-4" />
                      In Discussion
                    </button>
                    <button
                      onClick={() => {
                        onUpdateStatus(
                          selectedRequest.id,
                          'Closed',
                          activeCompany.name,
                          noteInput || 'Agreement finalized.'
                        );
                        setNoteInput('');
                      }}
                      className="rounded-lg px-4 py-2 text-base font-semibold"
                      style={{
                        backgroundColor: 'var(--df-secondary-soft)',
                        color: 'var(--df-secondary-accent)',
                      }}
                    >
                      Close Deal
                    </button>
                    <button
                      onClick={() => {
                        onUpdateStatus(
                          selectedRequest.id,
                          'Declined',
                          activeCompany.name,
                          noteInput || 'Unable to accommodate at this time.'
                        );
                        setNoteInput('');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-base font-semibold"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--df-danger) 14%, transparent)',
                        color: 'var(--df-danger)',
                      }}
                    >
                      <XCircle className="h-4 w-4" />
                      Decline
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
