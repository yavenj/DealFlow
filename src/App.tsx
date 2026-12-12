import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import {
  Company,
  ConnectionRequest,
  DealStage,
  DemoUserAccount,
  MatchFilters,
  MatchResult,
} from './types/dealflow';
import { SHARMA_FOODS_ID, getSeededCompanies } from './data/seedCompanies';
import {
  DEFAULT_FILTERS,
  computeReadinessScore,
  evaluateMatchesForCompany,
} from './engine/matchingEngine';
import { parseNaturalLanguageIntake } from './engine/nlpIntake';
import { computeLiveSuccessMetrics } from './engine/benchmarkMetrics';
import { Navbar, PrimaryRoute } from './components/Navbar';
import { DiscoverView } from './components/DiscoverView';
import { ConnectionsView } from './components/ConnectionsView';
import { MyBusinessView } from './components/MyBusinessView';
import { MatchDetailDrawer } from './components/MatchDetailDrawer';
import { CompareModal } from './components/CompareModal';
import { SynergyMapModal } from './components/SynergyMapModal';
import { ZeynDrawer } from './components/ZeynDrawer';
import { AuthOnboardingModal } from './components/AuthOnboardingModal';
import { Footer } from './components/Footer';
import { InfoPageRoute, InfoPagesView } from './components/InfoPagesView';

const STORAGE_COMPANIES_KEY = 'dealflow_companies_v2';
const STORAGE_REQUESTS_KEY = 'dealflow_requests_v2';
const STORAGE_ACTIVE_COMPANY_KEY = 'dealflow_active_company_v2';
const STORAGE_USERS_KEY = 'dealflow_demo_users_v2';
const STORAGE_CURRENT_USER_KEY = 'dealflow_current_demo_user_v2';

const INITIAL_DEMO_USERS: DemoUserAccount[] = [
  {
    id: 'demo-user-sharma',
    fullName: 'Rajesh Sharma (Demo)',
    email: 'demo@sharmafoods.in',
    password: 'demo',
    companyId: 'c001',
    createdAt: '2026-12-12T05:00:00.000Z',
    isDemoAccount: true,
  },
  {
    id: 'demo-user-narmada',
    fullName: 'Anita Verma (Demo)',
    email: 'sales@narmadaflexipack.in',
    password: 'demo',
    companyId: 'c002',
    createdAt: '2026-12-12T05:00:00.000Z',
    isDemoAccount: true,
  },
  {
    id: 'demo-user-sanchi',
    fullName: 'Vikram Joshi (Demo)',
    email: 'ops@sanchipack.in',
    password: 'demo',
    companyId: 'c020',
    createdAt: '2026-12-12T05:00:00.000Z',
    isDemoAccount: true,
  },
  {
    id: 'demo-user-packpro',
    fullName: 'Meera Patel (Demo)',
    email: 'hello@packpro.in',
    password: 'demo',
    companyId: 'c021',
    createdAt: '2026-12-12T05:00:00.000Z',
    isDemoAccount: true,
  },
];

const INITIAL_DEMO_REQUEST: ConnectionRequest = {
  id: 'req-seed-001',
  fromCompanyId: 'c004',
  fromCompanyName: 'Malwa Crunch',
  toCompanyId: 'c001',
  toCompanyName: 'Sharma Foods',
  direction: 'reverse',
  matchScore: 74,
  matchReasons: [
    'Supplies "Contract manufacturing of namkeen and snacks" matching your need "Contract manufacturer for fried snacks"',
    'Delivery Region: Covers Madhya Pradesh within active service footprint.',
    'Certifications: Holds required FSSAI certification(s).',
    'Minimum Order Quantity: Order volume (2,000 kg) meets supplier MOQ (500 kg).',
  ],
  matchedPairSummary:
    'Malwa Crunch Need (2 tonnes/mo namkeen contract mfg) ↔ Sharma Foods Offer (8 tonnes/mo spare fried snack capacity)',
  subject: 'Contract Snack Manufacturing Inquiry: Malwa Crunch → Sharma Foods',
  introMessage:
    'Hello Sharma Foods team,\n\nWe are Malwa Crunch in Ujjain, MP. We are scaling our D2C namkeen range (30k monthly orders) and need an FSSAI-licensed contract manufacturer for 2 tonnes/month in Madhya Pradesh.\n\nDealFlow matched your 8 tonnes/month spare fried-snack line. Could we schedule a sample trial run next week?\n\nRegards,\nSourcing Lead, Malwa Crunch',
  status: 'Requested',
  estimatedMonthlyValueInr: 270000,
  createdAt: '2026-12-12T05:30:00.000Z',
  updatedAt: '2026-12-12T05:30:00.000Z',
  timeline: [
    {
      at: '2026-12-12T05:30:00.000Z',
      actor: 'Malwa Crunch',
      event: 'Sent inbound reverse-match inquiry for 2 tonnes/mo contract manufacturing',
    },
  ],
};

function loadInitialCompanies(): Company[] {
  try {
    const raw = localStorage.getItem(STORAGE_COMPANIES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Company[];
      if (Array.isArray(parsed) && parsed.length >= 8) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return getSeededCompanies();
}

function loadInitialRequests(): ConnectionRequest[] {
  try {
    const raw = localStorage.getItem(STORAGE_REQUESTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ConnectionRequest[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [INITIAL_DEMO_REQUEST];
}

function loadInitialUsers(): DemoUserAccount[] {
  try {
    const raw = localStorage.getItem(STORAGE_USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoUserAccount[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return INITIAL_DEMO_USERS;
}

export function App() {
  const [companies, setCompanies] = useState<Company[]>(loadInitialCompanies);
  const [requests, setRequests] = useState<ConnectionRequest[]>(loadInitialRequests);
  const [demoUsers, setDemoUsers] = useState<DemoUserAccount[]>(loadInitialUsers);
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    return localStorage.getItem(STORAGE_CURRENT_USER_KEY);
  });
  const [activeCompanyId, setActiveCompanyId] = useState<string>(() => {
    return localStorage.getItem(STORAGE_ACTIVE_COMPANY_KEY) || SHARMA_FOODS_ID;
  });

  const [route, setRoute] = useState<PrimaryRoute>('discover');
  const [filters, setFilters] = useState<MatchFilters>(DEFAULT_FILTERS);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [viewedMatch, setViewedMatch] = useState<MatchResult | null>(null);
  const [synergyTargetId, setSynergyTargetId] = useState<string | null>(null);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup' | null>(null);
  const [zeynOpen, setZeynOpen] = useState(false);
  const [lastQuerySummary, setLastQuerySummary] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_COMPANIES_KEY, JSON.stringify(companies));
    } catch {
      // ignore
    }
  }, [companies]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_REQUESTS_KEY, JSON.stringify(requests));
    } catch {
      // ignore
    }
  }, [requests]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(demoUsers));
    } catch {
      // ignore
    }
  }, [demoUsers]);

  useEffect(() => {
    if (currentUserId) localStorage.setItem(STORAGE_CURRENT_USER_KEY, currentUserId);
    else localStorage.removeItem(STORAGE_CURRENT_USER_KEY);
  }, [currentUserId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_ACTIVE_COMPANY_KEY, activeCompanyId);
  }, [activeCompanyId]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3400);
  };

  const currentUser = useMemo(
    () => demoUsers.find((u) => u.id === currentUserId) ?? null,
    [demoUsers, currentUserId]
  );

  const activeCompany = useMemo(
    () => companies.find((c) => c.id === activeCompanyId) ?? companies[0],
    [companies, activeCompanyId]
  );

  const allIndustries = useMemo(
    () => Array.from(new Set(companies.map((c) => c.industry))).sort(),
    [companies]
  );

  const readiness = useMemo(
    () => computeReadinessScore(activeCompany),
    [activeCompany]
  );

  const { qualified, excluded, reverseQualified } = useMemo(
    () => evaluateMatchesForCompany(activeCompany, companies, filters),
    [activeCompany, companies, filters]
  );

  const liveMetrics = useMemo(
    () => computeLiveSuccessMetrics(companies),
    [companies]
  );

  const compareMatches = useMemo(() => {
    if (compareIds.length >= 2) {
      return qualified.filter((m) => compareIds.includes(m.targetCompany.id));
    }
    return qualified.slice(0, 3);
  }, [qualified, compareIds]);

  const connectionsBadge = useMemo(
    () =>
      requests.filter(
        (r) => r.toCompanyId === activeCompany.id && r.status === 'Requested'
      ).length,
    [requests, activeCompany.id]
  );

  const handleSelectCompany = (id: string) => {
    setActiveCompanyId(id);
    setCompareIds([]);
    setViewedMatch(null);
    setLastQuerySummary(null);
  };

  const handleToggleCompare = (companyId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(companyId)) return prev.filter((id) => id !== companyId);
      if (prev.length >= 4) {
        showToast('You can compare up to 4 businesses at once.');
        return prev;
      }
      return [...prev, companyId];
    });
  };

  const handleRunNaturalLanguageQuery = (queryText: string) => {
    const parsed = parseNaturalLanguageIntake(queryText);

    const targetCompany =
      parsed.companyName?.toLowerCase().includes('sharma')
        ? companies.find((c) => c.id === SHARMA_FOODS_ID) ?? activeCompany
        : activeCompany;

    if (targetCompany.id !== activeCompany.id) {
      setActiveCompanyId(targetCompany.id);
    }

    setCompanies((prev) =>
      prev.map((c) => {
        if (c.id !== targetCompany.id) return c;
        return {
          ...c,
          city: parsed.city || c.city,
          state: parsed.state || c.state,
          needs: parsed.extractedNeeds.length > 0 ? parsed.extractedNeeds : c.needs,
          offers: parsed.extractedOffers.length > 0 ? parsed.extractedOffers : c.offers,
          roles: parsed.roles.length > 0 ? parsed.roles : c.roles,
          lastUpdated: new Date().toISOString(),
          fieldSources: {
            ...c.fieldSources,
            needs: 'Extracted from your description',
            offers: parsed.extractedOffers.length
              ? 'Extracted from your description'
              : c.fieldSources?.offers,
          },
        };
      })
    );

    const summaryParts: string[] = [];
    if (parsed.extractedNeeds[0]) {
      const n = parsed.extractedNeeds[0];
      summaryParts.push(
        `Looking for: ${n.title}${n.quantity ? ` (${n.quantity})` : ''}${
          n.delivery_region ? ` in ${n.delivery_region}` : ''
        }${
          n.required_certifications?.length
            ? ` · ${n.required_certifications.join(', ')} required`
            : ''
        }`
      );
    }
    if (parsed.extractedOffers[0]) {
      summaryParts.push(`Offering: ${parsed.extractedOffers[0].title}`);
    }
    setLastQuerySummary(
      summaryParts.join(' · ') || 'Updated your requirements and refreshed matches.'
    );
    setCompareIds([]);
  };

  const handleUpdateCompany = (updated: Company) => {
    setCompanies((prev) =>
      prev.map((c) => (c.id === updated.id ? updated : c))
    );
    showToast(`Saved changes for ${updated.name}`);
  };

  const handleSendRequest = (req: ConnectionRequest) => {
    setRequests((prev) => [req, ...prev]);
    setViewedMatch(null);
    setRoute('connections');
    showToast(`Connection request sent to ${req.toCompanyName}`);
  };

  const handleUpdateDealStatus = (
    requestId: string,
    nextStatus: DealStage,
    actorName: string,
    responseNote?: string
  ) => {
    const now = new Date().toISOString();
    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: nextStatus,
              responseNote: responseNote ?? r.responseNote,
              updatedAt: now,
              timeline: [
                ...r.timeline,
                {
                  at: now,
                  actor: actorName,
                  event: `Moved deal status to ${nextStatus}${
                    responseNote ? ` — "${responseNote}"` : ''
                  }`,
                },
              ],
            }
          : r
      )
    );
    showToast(`Updated status to ${nextStatus}`);
  };

  const handleSignInSuccess = (user: DemoUserAccount) => {
    setCurrentUserId(user.id);
    setActiveCompanyId(user.companyId);
    setAuthModalMode(null);
    setCompareIds([]);
    setViewedMatch(null);
    const comp = companies.find((c) => c.id === user.companyId);
    showToast(`Signed in as ${comp?.name || user.fullName} (Demo)`);
  };

  const handleCompleteSignUp = (user: DemoUserAccount, newCompany: Company) => {
    setCompanies((prev) => [newCompany, ...prev]);
    setDemoUsers((prev) => [...prev, user]);
    setCurrentUserId(user.id);
    setActiveCompanyId(newCompany.id);
    setAuthModalMode(null);
    setRoute('discover');
    setCompareIds([]);
    showToast(`Welcome, ${newCompany.name}!`);
  };

  const handleSignOut = () => {
    setCurrentUserId(null);
    setActiveCompanyId(SHARMA_FOODS_ID);
    showToast('Signed out of demo session');
  };

  const handleResetDemoData = () => {
    localStorage.removeItem(STORAGE_COMPANIES_KEY);
    localStorage.removeItem(STORAGE_REQUESTS_KEY);
    localStorage.removeItem(STORAGE_ACTIVE_COMPANY_KEY);
    localStorage.removeItem(STORAGE_USERS_KEY);
    localStorage.removeItem(STORAGE_CURRENT_USER_KEY);
    setCompanies(getSeededCompanies());
    setRequests([INITIAL_DEMO_REQUEST]);
    setDemoUsers(INITIAL_DEMO_USERS);
    setCurrentUserId(null);
    setActiveCompanyId(SHARMA_FOODS_ID);
    setFilters(DEFAULT_FILTERS);
    setCompareIds([]);
    setViewedMatch(null);
    setSynergyTargetId(null);
    setLastQuerySummary(null);
    setRoute('discover');
    showToast('Demo data restored to initial state');
  };

  const openSynergyMapForMatch = (match?: MatchResult) => {
    const fallbackTarget =
      match?.targetCompany.id ||
      qualified[0]?.targetCompany.id ||
      companies.find((c) => c.id === 'c021')?.id ||
      companies[1]?.id ||
      'c002';
    setSynergyTargetId(fallbackTarget);
  };

  const handleNavigateRoute = (nextRoute: PrimaryRoute) => {
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleScrollToSection = (
    sectionId: string,
    rolePreset?: 'buyer' | 'seller' | 'collaborator'
  ) => {
    if (rolePreset) {
      setFilters((prev) => ({ ...prev, roleFilter: rolePreset }));
      showToast(`Filtered opportunities for ${rolePreset}s`);
    } else {
      setFilters((prev) => ({ ...prev, roleFilter: 'all' }));
    }
    setRoute('discover');
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 180);
  };

  const isInfoPage = (r: PrimaryRoute): r is InfoPageRoute =>
    r === 'about' ||
    r === 'vision' ||
    r === 'contact' ||
    r === 'help' ||
    r === 'privacy' ||
    r === 'terms';

  return (
    <div
      className="min-h-screen transition-colors"
      style={{
        backgroundColor: 'var(--df-bg)',
        color: 'var(--df-text-primary)',
      }}
    >
      <Navbar
        activeRoute={route}
        onNavigate={handleNavigateRoute}
        companies={companies}
        activeCompany={activeCompany}
        onSelectCompany={handleSelectCompany}
        connectionsBadge={connectionsBadge}
        currentUser={currentUser}
        onOpenSignIn={() => setAuthModalMode('signin')}
        onOpenSignUp={() => setAuthModalMode('signup')}
        onSignOut={handleSignOut}
      />

      <main className="min-h-[70vh]">
        <AnimatePresence mode="wait">
          <motion.div
            key={route}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
          >
            {route === 'discover' && (
              <DiscoverView
                activeCompany={activeCompany}
                allIndustries={allIndustries}
                filters={filters}
                onChangeFilters={setFilters}
                qualifiedMatches={qualified}
                reverseMatches={reverseQualified}
                excludedMatches={excluded}
                compareIds={compareIds}
                onToggleCompare={handleToggleCompare}
                onOpenComparisonModal={() => setShowCompareModal(true)}
                onViewMatch={setViewedMatch}
                onOpenSynergyMap={openSynergyMapForMatch}
                onOpenZeyn={() => setZeynOpen(true)}
                onRunNaturalLanguageQuery={handleRunNaturalLanguageQuery}
                lastQuerySummary={lastQuerySummary}
                onClearQuerySummary={() => setLastQuerySummary(null)}
              />
            )}

            {route === 'connections' && (
              <ConnectionsView
                activeCompany={activeCompany}
                companies={companies}
                requests={requests}
                onUpdateStatus={handleUpdateDealStatus}
                onSwitchActiveCompany={handleSelectCompany}
              />
            )}

            {route === 'business' && (
              <MyBusinessView
                company={activeCompany}
                readiness={readiness}
                onUpdateCompany={handleUpdateCompany}
                onResetDemoData={handleResetDemoData}
                onDiscoverMatches={() => handleNavigateRoute('discover')}
              />
            )}

            {isInfoPage(route) && (
              <InfoPagesView
                page={route}
                onNavigate={handleNavigateRoute}
                onScrollToFaq={() => handleScrollToSection('faqs')}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer
        onNavigateRoute={handleNavigateRoute}
        onScrollToSection={handleScrollToSection}
        onOpenZeyn={() => setZeynOpen(true)}
        onOpenSynergyMap={() => openSynergyMapForMatch()}
      />

      {/* Contextual Match Detail + Inline Connect / Smart RFQ */}
      {viewedMatch && (
        <MatchDetailDrawer
          sourceCompany={activeCompany}
          match={viewedMatch}
          existingRequestCount={requests.length}
          onClose={() => setViewedMatch(null)}
          onSendRequest={handleSendRequest}
          onOpenSynergyMap={openSynergyMapForMatch}
        />
      )}

      {/* Contextual Match Comparison Modal */}
      {showCompareModal && compareMatches.length >= 2 && (
        <CompareModal
          matches={compareMatches}
          onClose={() => setShowCompareModal(false)}
          onViewMatch={setViewedMatch}
        />
      )}

      {/* Contextual Interactive Synergy Map */}
      {synergyTargetId && (
        <SynergyMapModal
          companies={companies}
          initialSourceId={activeCompany.id}
          initialTargetId={synergyTargetId}
          onClose={() => setSynergyTargetId(null)}
          onViewMatch={setViewedMatch}
        />
      )}

      {/* Demo Auth & 4-Screen Onboarding Modal */}
      {authModalMode && (
        <AuthOnboardingModal
          initialMode={authModalMode}
          existingUsers={demoUsers}
          companies={companies}
          onClose={() => setAuthModalMode(null)}
          onSignInSuccess={handleSignInSuccess}
          onCompleteSignUp={handleCompleteSignUp}
        />
      )}

      {/* Discreet ZEYN Companion */}
      <ZeynDrawer
        activeCompany={activeCompany}
        qualifiedMatches={qualified}
        reverseMatches={reverseQualified}
        excludedMatches={excluded}
        requests={requests}
        metrics={liveMetrics}
        onViewMatch={setViewedMatch}
        onOpenSynergyMap={openSynergyMapForMatch}
        onOpenCompare={() => setShowCompareModal(true)}
        onNavigate={handleNavigateRoute}
        isOpen={zeynOpen}
        onOpenChange={setZeynOpen}
      />

      {/* Quiet Toast Feedback */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="df-surface fixed bottom-5 left-5 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-[var(--df-text-primary)] shadow-lg"
          >
            <CheckCircle2
              className="h-4 w-4"
              style={{ color: 'var(--df-success)' }}
            />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
