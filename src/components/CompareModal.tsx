import React, { useMemo } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { ArrowRight, X } from 'lucide-react';
import { MatchResult } from '../types/dealflow';
import { formatInr } from '../engine/domainTaxonomy';
import { useTheme } from '../context/ThemeContext';

interface CompareModalProps {
  matches: MatchResult[];
  onClose: () => void;
  onViewMatch: (match: MatchResult) => void;
}

export const CompareModal: React.FC<CompareModalProps> = ({
  matches,
  onClose,
  onViewMatch,
}) => {
  const { theme } = useTheme();
  const colors =
    theme === 'dark'
      ? ['#C6FF5E', '#48D9E8', '#38D996', '#F5B749']
      : ['#527A37', '#1F6E7A', '#2B7A4B', '#A66912'];

  const radarData = useMemo(() => {
    const dims = [
      { key: 'Capability', get: (m: MatchResult) => Math.round((m.breakdown.capabilityFit / 45) * 100) },
      { key: 'Two-Sided', get: (m: MatchResult) => Math.round((m.breakdown.twoSidedSymmetry / 20) * 100) },
      { key: 'Commercial', get: (m: MatchResult) => Math.round((m.breakdown.commercialCompatibility / 15) * 100) },
      { key: 'Trust', get: (m: MatchResult) => m.trustScore },
      { key: 'Readiness', get: (m: MatchResult) => m.readinessScore },
    ];
    return dims.map((d) => {
      const row: Record<string, string | number> = { metric: d.key };
      matches.forEach((m) => {
        row[m.targetCompany.id] = d.get(m);
      });
      return row;
    });
  }, [matches]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border p-6 sm:p-8"
        style={{
          backgroundColor: 'var(--df-bg)',
          borderColor: 'var(--df-border-strong)',
        }}
      >
        <div
          className="flex items-start justify-between gap-4 border-b pb-4"
          style={{ borderColor: 'var(--df-border)' }}
        >
          <div>
            <div
              className="text-sm font-semibold uppercase tracking-wider"
              style={{ color: 'var(--df-secondary-accent)' }}
            >
              Side-by-Side Comparison
            </div>
            <h2 className="mt-1 font-display text-[26px] font-semibold text-[var(--df-text-primary)]">
              Comparing {matches.length} Qualified Partners
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close comparison"
            className="rounded-lg p-1.5 text-[var(--df-text-secondary)] hover:text-[var(--df-text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData}>
              <PolarGrid stroke={theme === 'dark' ? 'rgba(255,255,255,0.12)' : '#CBD1C2'} />
              <PolarAngleAxis
                dataKey="metric"
                tick={{ fill: theme === 'dark' ? '#929CAD' : '#626B64', fontSize: 13 }}
              />
              <PolarRadiusAxis
                domain={[0, 100]}
                tick={{ fill: theme === 'dark' ? '#647084' : '#626B64', fontSize: 11 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: theme === 'dark' ? '#101725' : '#FFFFFF',
                  borderColor: theme === 'dark' ? 'rgba(255,255,255,0.14)' : '#E5E8DF',
                  borderRadius: '10px',
                  color: theme === 'dark' ? '#F5F5F0' : '#171B19',
                  fontSize: '14px',
                }}
              />
              {matches.map((m, i) => (
                <Radar
                  key={m.targetCompany.id}
                  name={m.targetCompany.name}
                  dataKey={m.targetCompany.id}
                  stroke={colors[i % colors.length]}
                  fill={colors[i % colors.length]}
                  fillOpacity={0.14}
                />
              ))}
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-[15px]">
            <thead>
              <tr
                className="border-b text-[var(--df-text-secondary)]"
                style={{ borderColor: 'var(--df-border)' }}
              >
                <th className="py-3 pr-4 font-medium">Criteria</th>
                {matches.map((m, i) => (
                  <th
                    key={m.targetCompany.id}
                    className="px-3 py-3 font-display text-base font-semibold"
                    style={{ color: colors[i % colors.length] }}
                  >
                    {m.targetCompany.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody
              className="divide-y text-[var(--df-text-secondary)]"
              style={{ borderColor: 'var(--df-border)' }}
            >
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--df-text-primary)]">Match Score</td>
                {matches.map((m) => (
                  <td
                    key={m.targetCompany.id}
                    className="px-3 py-3 font-mono-data font-bold"
                    style={{ color: 'var(--df-accent)' }}
                  >
                    {m.score}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--df-text-primary)]">Location</td>
                {matches.map((m) => (
                  <td key={m.targetCompany.id} className="px-3 py-3">
                    {m.targetCompany.city}, {m.targetCompany.state}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--df-text-primary)]">
                  Certifications
                </td>
                {matches.map((m) => (
                  <td
                    key={m.targetCompany.id}
                    className="px-3 py-3 font-mono-data"
                    style={{ color: 'var(--df-success)' }}
                  >
                    {m.targetCompany.certifications.join(', ') || 'None'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--df-text-primary)]">
                  Pricing / MOQ
                </td>
                {matches.map((m) => (
                  <td key={m.targetCompany.id} className="px-3 py-3 font-mono-data">
                    {m.matchedOffer?.price_inr_per_unit
                      ? `₹${m.matchedOffer.price_inr_per_unit[0]}–₹${m.matchedOffer.price_inr_per_unit[1]}/unit`
                      : 'Custom quote'}{' '}
                    · MOQ {m.matchedOffer?.min_order || 'Flex'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--df-text-primary)]">
                  Est. Monthly Value
                </td>
                {matches.map((m) => (
                  <td
                    key={m.targetCompany.id}
                    className="px-3 py-3 font-mono-data text-[var(--df-text-primary)]"
                  >
                    {formatInr(m.estimatedMonthlyValueInr)}/mo
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3.5 pr-4" />
                {matches.map((m) => (
                  <td key={m.targetCompany.id} className="px-3 py-3.5">
                    <button
                      onClick={() => {
                        onClose();
                        onViewMatch(m);
                      }}
                      className="df-surface inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold text-[var(--df-text-primary)] hover:border-[var(--df-accent)]"
                    >
                      <span>View Match</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
