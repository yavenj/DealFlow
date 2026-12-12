import {
  Company,
  ConstraintCheck,
  MatchDirection,
  MatchFilters,
  MatchResult,
  MatchScoreBreakdown,
  NeedItem,
  OfferItem,
  RFQDocument,
} from '../types/dealflow';
import {
  DOMAIN_META,
  compareQuantities,
  formatInr,
  normalizeStateName,
  parseQuantityString,
  regionCovers,
} from './domainTaxonomy';

export interface ReadinessAssessment {
  score: number;
  tier: 'Deal-Ready' | 'Growing' | 'Incomplete';
  completedItems: string[];
  missingItems: string[];
}

/**
 * Computes profile completeness and flags missing commercial/compliance fields.
 */
export function computeReadinessScore(company: Company): ReadinessAssessment {
  const checks: { label: string; ok: boolean; weight: number }[] = [
    { label: 'HQ City & State specified', ok: Boolean(company.city && company.state), weight: 10 },
    { label: 'Active capability offers listed', ok: company.offers.length > 0, weight: 20 },
    { label: 'Procurement needs defined', ok: company.needs.length > 0, weight: 15 },
    { label: 'Minimum order / capacity terms set', ok: company.offers.every((o) => Boolean(o.min_order)) || company.offers.length === 0, weight: 15 },
    { label: 'Compliance certifications declared', ok: company.certifications.length > 0, weight: 15 },
    {
      label: 'Pricing or budget bands provided',
      ok:
        company.needs.some((n) => Boolean(n.budget_inr_per_unit || n.budget_inr_per_month || n.budget_inr)) ||
        company.offers.some((o) => Boolean(o.price_inr_per_unit || o.price_inr_per_vehicle_per_month || o.price_inr_per_month)),
      weight: 15,
    },
    { label: 'Payment & lead-time terms specified', ok: Boolean(company.paymentTerms && company.leadTimeDays), weight: 10 },
  ];

  let score = 0;
  const completedItems: string[] = [];
  const missingItems: string[] = [];

  for (const c of checks) {
    if (c.ok) {
      score += c.weight;
      completedItems.push(c.label);
    } else {
      missingItems.push(c.label);
    }
  }

  const tier: ReadinessAssessment['tier'] =
    score >= 80 ? 'Deal-Ready' : score >= 55 ? 'Growing' : 'Incomplete';

  return { score, tier, completedItems, missingItems };
}

/**
 * Deterministic Trust Score (0-100) clearly distinguishing simulated registry signals vs unverified claims.
 */
export function computeTrustScore(company: Company): number {
  let score = 20;
  // Years active (up to 22 pts)
  score += Math.min(22, Math.round(company.years_active * 1.1));
  // Certifications (up to 18 pts)
  score += Math.min(18, company.certifications.length * 7);
  // Verification status (up to 18 pts)
  if (company.verification.status === 'verified_demo_registry') score += 18;
  else if (company.verification.status === 'user_declared') score += 8;
  else score += 3;
  // Response rate (up to 12 pts)
  score += Math.round((company.verification.responseRatePct / 100) * 12);
  // Reviews & rating (up to 10 pts)
  if (company.verification.profileReviewsCount > 0) {
    score += Math.min(10, Math.round((company.verification.avgRating / 5) * 6 + Math.min(4, company.verification.profileReviewsCount / 3)));
  }
  return Math.min(100, score);
}

/**
 * Checks whether a Need and an Offer operate in a compatible capability domain.
 */
function domainCompatibilityScore(need: NeedItem, offer: OfferItem): number {
  if (need.domain === offer.domain) {
    // Domain match base + tag overlap
    const needTokens = new Set([...need.tags, ...need.title.toLowerCase().split(/\s+/)]);
    const offerTokens = new Set([...offer.tags, ...offer.title.toLowerCase().split(/\s+/)]);
    let overlap = 0;
    needTokens.forEach((t) => {
      if (t.length >= 3 && offerTokens.has(t)) overlap++;
    });
    return Math.min(45, 34 + overlap * 3);
  }

  // Complementary cross-domain bridges
  const bridges: Record<string, string[]> = {
    flexible_packaging: ['bopp_pet_films'],
    contract_manufacturing_food: ['d2c_brand_collab', 'fmcg_distribution'],
    fmcg_distribution: ['contract_manufacturing_food', 'd2c_brand_collab'],
    logistics_freight: ['warehouse_fulfillment'],
  };

  if (bridges[need.domain]?.includes(offer.domain)) {
    return 18;
  }
  return 0;
}

/**
 * Evaluates all Hard Constraints between a Buyer's Need and a Supplier's Offer.
 * Any failed hard constraint MUST exclude the match from qualified recommendations.
 */
export function evaluateHardConstraints(
  need: NeedItem,
  offer: OfferItem,
  supplier: Company
): { passedAll: boolean; checks: ConstraintCheck[] } {
  const checks: ConstraintCheck[] = [];

  // 1. Delivery Region Hard Constraint
  if (need.delivery_region) {
    const ok = regionCovers(offer.regions_served, need.delivery_region);
    checks.push({
      name: 'Delivery Region',
      passed: ok,
      isHardConstraint: true,
      required: need.delivery_region,
      actual: offer.regions_served.join(', ') || 'Unspecified',
      detail: ok
        ? `Covers ${need.delivery_region} within active service footprint.`
        : `Excluded: Supplier only serves ${offer.regions_served.join(', ')}; does not cover ${need.delivery_region}.`,
    });
  }

  // 2. Certification Hard Constraint
  if (need.required_certifications && need.required_certifications.length > 0) {
    const supplierCertsNorm = supplier.certifications.map((c) => c.toLowerCase().trim());
    const missing = need.required_certifications.filter(
      (req) => !supplierCertsNorm.includes(req.toLowerCase().trim())
    );
    const ok = missing.length === 0;
    checks.push({
      name: 'Certifications',
      passed: ok,
      isHardConstraint: true,
      required: need.required_certifications.join(', '),
      actual: supplier.certifications.length ? supplier.certifications.join(', ') : 'None declared',
      detail: ok
        ? `Holds required ${need.required_certifications.join(', ')} certification(s).`
        : `Excluded: Missing mandatory ${missing.join(', ')} certification.`,
    });
  }

  // 3. Minimum Order Quantity (MOQ) & Capacity Hard Constraint
  const needQty = need.quantityParsed ?? parseQuantityString(need.quantity);
  const offerMoq = offer.minOrderParsed ?? parseQuantityString(offer.min_order);
  const offerMaxCap = offer.maxCapacityMonthly;

  if (needQty && offerMoq) {
    const cmp = compareQuantities(needQty, offerMoq);
    if (cmp) {
      const okMoq = cmp.reqNormalized >= cmp.targetNormalized;
      checks.push({
        name: 'Minimum Order Quantity',
        passed: okMoq,
        isHardConstraint: true,
        required: `Buyer qty ${need.quantity || `${cmp.reqNormalized} ${cmp.unitLabel}`}`,
        actual: `Supplier MOQ ${offer.min_order || `${cmp.targetNormalized} ${cmp.unitLabel}`}`,
        detail: okMoq
          ? `Order volume (${cmp.reqNormalized.toLocaleString('en-IN')} ${cmp.unitLabel}) meets supplier MOQ (${cmp.targetNormalized.toLocaleString('en-IN')} ${cmp.unitLabel}).`
          : `Excluded: Order volume (${cmp.reqNormalized.toLocaleString('en-IN')} ${cmp.unitLabel}) is below supplier MOQ (${cmp.targetNormalized.toLocaleString('en-IN')} ${cmp.unitLabel}).`,
      });
    }
  }

  if (needQty && offerMaxCap) {
    const capCmp = compareQuantities(needQty, offerMaxCap);
    if (capCmp) {
      const okCap = capCmp.reqNormalized <= capCmp.targetNormalized;
      checks.push({
        name: 'Capacity Fit',
        passed: okCap,
        isHardConstraint: true,
        required: `${capCmp.reqNormalized.toLocaleString('en-IN')} ${capCmp.unitLabel}/mo`,
        actual: `Max ${capCmp.targetNormalized.toLocaleString('en-IN')} ${capCmp.unitLabel}/mo`,
        detail: okCap
          ? `Fits within supplier's monthly spare capacity.`
          : `Excluded: Monthly requirement exceeds supplier's spare capacity.`,
      });
    }
  }

  // 4. Budget Compatibility Hard Constraint (for unit pricing)
  if (need.budget_inr_per_unit && offer.price_inr_per_unit) {
    const [bMin, bMax] = need.budget_inr_per_unit;
    const [pMin, pMax] = offer.price_inr_per_unit;
    const overlaps = pMin <= bMax && pMax >= bMin;
    checks.push({
      name: 'Budget Range',
      passed: overlaps,
      isHardConstraint: true,
      required: `₹${bMin.toFixed(1)}–₹${bMax.toFixed(1)}/unit`,
      actual: `₹${pMin.toFixed(1)}–₹${pMax.toFixed(1)}/unit`,
      detail: overlaps
        ? `Pricing overlaps buyer band at ₹${Math.max(bMin, pMin).toFixed(1)}–₹${Math.min(bMax, pMax).toFixed(1)}/unit.`
        : `Excluded: Supplier pricing (₹${pMin}–₹${pMax}) falls outside buyer budget (₹${bMin}–₹${bMax}).`,
    });
  } else if (need.budget_inr_per_month && offer.price_inr_per_vehicle_per_month) {
    const [, bMax] = need.budget_inr_per_month;
    const qty = needQty?.value ?? 50;
    const estMonthlyMin = offer.price_inr_per_vehicle_per_month[0] * qty;
    const ok = estMonthlyMin <= bMax * 1.1;
    checks.push({
      name: 'Budget Range',
      passed: ok,
      isHardConstraint: true,
      required: `Up to ${formatInr(bMax)}/mo`,
      actual: `${formatInr(estMonthlyMin)}+/mo`,
      detail: ok
        ? `Estimated fleet SaaS spend fits monthly budget.`
        : `Excluded: Estimated monthly SaaS cost exceeds budget ceiling.`,
    });
  }

  const passedAll = checks.every((c) => !c.isHardConstraint || c.passed);
  return { passedAll, checks };
}

function estimateMonthlyDealValue(need?: NeedItem, offer?: OfferItem): number {
  const qty = need?.quantityParsed ?? parseQuantityString(need?.quantity);
  if (need?.budget_inr_per_unit && qty) {
    const mid = (need.budget_inr_per_unit[0] + need.budget_inr_per_unit[1]) / 2;
    return Math.round(mid * qty.value);
  }
  if (offer?.price_inr_per_unit && qty) {
    const mid = (offer.price_inr_per_unit[0] + offer.price_inr_per_unit[1]) / 2;
    return Math.round(mid * qty.value);
  }
  if (need?.budget_inr_per_month) {
    return Math.round((need.budget_inr_per_month[0] + need.budget_inr_per_month[1]) / 2);
  }
  if (need?.budget_inr) {
    return Math.round(((need.budget_inr[0] + need.budget_inr[1]) / 2) / 12);
  }
  if (need?.domain === 'contract_manufacturing_food' && qty) {
    const kg = qty.unit === 'tonnes' ? qty.value * 1000 : qty.value;
    return Math.round(kg * 135); // ~₹135/kg contract conversion + material value
  }
  const meta = need ? DOMAIN_META[need.domain] : offer ? DOMAIN_META[offer.domain] : undefined;
  if (meta && qty) {
    return Math.round(meta.defaultMonthlyUnitValueInr * qty.value);
  }
  return meta?.defaultMonthlyUnitValueInr ?? 85000;
}

function computeCommercialScore(need: NeedItem, offer: OfferItem): number {
  let pts = 8;
  if (need.budget_inr_per_unit && offer.price_inr_per_unit) {
    const [bMin, bMax] = need.budget_inr_per_unit;
    const [pMin, pMax] = offer.price_inr_per_unit;
    const overlapMin = Math.max(bMin, pMin);
    const overlapMax = Math.min(bMax, pMax);
    if (overlapMax >= overlapMin) {
      const span = Math.max(0.1, bMax - bMin);
      const ratio = (overlapMax - overlapMin) / span;
      pts = Math.round(9 + Math.min(6, ratio * 6));
    }
  } else if (offer.min_order && need.quantity) {
    pts = 12;
  }
  return Math.min(15, pts);
}

function computeRegionalProximity(source: Company, target: Company, deliveryRegion?: string): number {
  const sCity = source.city.toLowerCase();
  const tCity = target.city.toLowerCase();
  if (sCity === tCity) return 10;
  const sState = normalizeStateName(source.state).toLowerCase();
  const tState = normalizeStateName(target.state).toLowerCase();
  if (sState === tState) return 8;
  if (deliveryRegion && tState === normalizeStateName(deliveryRegion).toLowerCase()) return 8;
  return 5;
}

export const DEFAULT_FILTERS: MatchFilters = {
  industry: 'all',
  state: 'all',
  companySize: 'all',
  certification: 'all',
  maxUnitBudgetInr: null,
  onlyVerifiedSignals: false,
  includeTwoSidedOnly: false,
  roleFilter: 'all',
  searchQuery: '',
};

function matchesFilters(company: Company, match: MatchResult, filters: MatchFilters): boolean {
  if (filters.industry !== 'all' && company.industry !== filters.industry) return false;
  if (filters.state !== 'all' && normalizeStateName(company.state) !== filters.state) {
    const servesState = company.offers.some((o) => regionCovers(o.regions_served, filters.state));
    if (!servesState) return false;
  }
  if (filters.companySize !== 'all') {
    const e = company.employees;
    if (filters.companySize === 'micro' && e >= 20) return false;
    if (filters.companySize === 'small' && (e < 20 || e >= 75)) return false;
    if (filters.companySize === 'medium' && (e < 75 || e >= 200)) return false;
    if (filters.companySize === 'enterprise' && e < 200) return false;
  }
  if (
    filters.certification !== 'all' &&
    !company.certifications.some((c) => c.toLowerCase() === filters.certification.toLowerCase())
  ) {
    return false;
  }
  if (filters.maxUnitBudgetInr !== null && match.matchedOffer?.price_inr_per_unit) {
    if (match.matchedOffer.price_inr_per_unit[0] > filters.maxUnitBudgetInr) return false;
  }
  if (filters.onlyVerifiedSignals && company.verification.status !== 'verified_demo_registry') {
    return false;
  }
  if (filters.includeTwoSidedOnly && match.direction !== 'two_sided') {
    return false;
  }
  if (filters.roleFilter !== 'all' && !company.roles.includes(filters.roleFilter)) {
    return false;
  }
  if (filters.searchQuery.trim()) {
    const q = filters.searchQuery.toLowerCase();
    const hay = [
      company.name,
      company.industry,
      company.city,
      company.state,
      ...company.certifications,
      ...company.offers.map((o) => `${o.title} ${o.description}`),
      ...company.needs.map((n) => `${n.title} ${n.description}`),
    ]
      .join(' ')
      .toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

/**
 * Evaluates ALL companies against `sourceCompany` (Forward + Reverse + Two-Sided),
 * strictly enforcing hard constraints and producing full inspectable explanations.
 */
export function evaluateMatchesForCompany(
  sourceCompany: Company,
  allCompanies: Company[],
  filters: MatchFilters = DEFAULT_FILTERS,
  focusNeedId?: string
): {
  qualified: MatchResult[];
  excluded: MatchResult[];
  reverseQualified: MatchResult[];
} {
  const qualified: MatchResult[] = [];
  const excluded: MatchResult[] = [];
  const reverseQualified: MatchResult[] = [];

  const sourceNeeds = focusNeedId
    ? sourceCompany.needs.filter((n) => n.id === focusNeedId)
    : sourceCompany.needs;

  for (const target of allCompanies) {
    if (target.id === sourceCompany.id) continue;

    // 1. Evaluate best Forward pair (source.Need <- target.Offer)
    let bestForward: {
      need: NeedItem;
      offer: OfferItem;
      capScore: number;
      passedAll: boolean;
      checks: ConstraintCheck[];
    } | null = null;

    for (const need of sourceNeeds) {
      for (const offer of target.offers) {
        const capScore = domainCompatibilityScore(need, offer);
        if (capScore <= 0) continue;
        const { passedAll, checks } = evaluateHardConstraints(need, offer, target);
        if (
          !bestForward ||
          (passedAll && !bestForward.passedAll) ||
          (passedAll === bestForward.passedAll && capScore > bestForward.capScore)
        ) {
          bestForward = { need, offer, capScore, passedAll, checks };
        }
      }
    }

    // 2. Evaluate best Reverse pair (target.Need <- source.Offer)
    let bestReverse: {
      need: NeedItem;
      offer: OfferItem;
      capScore: number;
      passedAll: boolean;
      checks: ConstraintCheck[];
    } | null = null;

    for (const tNeed of target.needs) {
      for (const sOffer of sourceCompany.offers) {
        const capScore = domainCompatibilityScore(tNeed, sOffer);
        if (capScore <= 0) continue;
        const { passedAll, checks } = evaluateHardConstraints(tNeed, sOffer, sourceCompany);
        if (
          !bestReverse ||
          (passedAll && !bestReverse.passedAll) ||
          (passedAll === bestReverse.passedAll && capScore > bestReverse.capScore)
        ) {
          bestReverse = { need: tNeed, offer: sOffer, capScore, passedAll, checks };
        }
      }
    }

    if (!bestForward && !bestReverse) continue;

    const forwardQualified = Boolean(bestForward && bestForward.passedAll);
    const reverseOnlyQualified = Boolean(bestReverse && bestReverse.passedAll);

    let direction: MatchDirection = 'forward';
    if (forwardQualified && reverseOnlyQualified) direction = 'two_sided';
    else if (reverseOnlyQualified && !bestForward) direction = 'reverse';
    else if (forwardQualified) direction = 'forward';
    else if (bestReverse && !bestForward) direction = 'reverse';

    const primaryForwardOrReverse = bestForward ?? bestReverse!;
    const isQualified =
      direction === 'two_sided'
        ? true
        : direction === 'forward'
        ? forwardQualified
        : reverseOnlyQualified;

    const trustScore = computeTrustScore(target);
    const readiness = computeReadinessScore(target);

    const capabilityFit = primaryForwardOrReverse.capScore;
    const twoSidedSymmetry =
      direction === 'two_sided'
        ? 20
        : bestForward && bestReverse
        ? 8
        : target.roles.includes('collaborator') && sourceCompany.roles.includes('collaborator')
        ? 5
        : 0;
    const commercialCompatibility = computeCommercialScore(
      primaryForwardOrReverse.need,
      primaryForwardOrReverse.offer
    );
    const trustSignal = Math.round((trustScore / 100) * 10);
    const regionalProximity = computeRegionalProximity(
      sourceCompany,
      target,
      primaryForwardOrReverse.need.delivery_region
    );

    const breakdown: MatchScoreBreakdown = {
      capabilityFit,
      twoSidedSymmetry,
      commercialCompatibility,
      trustSignal,
      regionalProximity,
    };

    const rawScore =
      capabilityFit + twoSidedSymmetry + commercialCompatibility + trustSignal + regionalProximity;
    const score = isQualified ? Math.min(99, rawScore) : 0;

    const reasons: string[] = [];
    const excludedReasons: string[] = [];

    if (bestForward && bestForward.passedAll) {
      reasons.push(
        `Supplies "${bestForward.offer.title}" matching your need "${bestForward.need.title}"`
      );
      bestForward.checks.forEach((c) => {
        if (c.passed) reasons.push(`${c.name}: ${c.detail}`);
      });
    }
    if (bestReverse && bestReverse.passedAll) {
      reasons.push(
        `Reverse opportunity: Needs "${bestReverse.need.title}" which fits your "${bestReverse.offer.title}"`
      );
    }
    if (direction === 'two_sided') {
      reasons.unshift('Two-sided commercial symmetry: mutual buyer + seller fit.');
    }

    const activeChecks = primaryForwardOrReverse.checks;
    activeChecks
      .filter((c) => !c.passed)
      .forEach((c) => excludedReasons.push(c.detail));

    const estMonthly = estimateMonthlyDealValue(
      primaryForwardOrReverse.need,
      primaryForwardOrReverse.offer
    );

    const result: MatchResult = {
      id: `${sourceCompany.id}__${target.id}`,
      targetCompany: target,
      direction,
      qualified: isQualified,
      score,
      breakdown,
      matchedNeed: bestForward?.need,
      matchedOffer: bestForward?.offer,
      reverseMatchedNeed: bestReverse?.need,
      reverseMatchedOffer: bestReverse?.offer,
      constraints: activeChecks,
      reasons,
      excludedReasons,
      trustScore,
      readinessScore: readiness.score,
      estimatedMonthlyValueInr: estMonthly,
      illustrativeAnnualValueInr: estMonthly * 12,
    };

    if (!matchesFilters(target, result, filters)) continue;

    if (isQualified) {
      if (bestForward?.passedAll || sourceNeeds.length === 0) {
        qualified.push(result);
      }
      if (bestReverse?.passedAll) {
        reverseQualified.push({
          ...result,
          direction: forwardQualified ? 'two_sided' : 'reverse',
          constraints: bestReverse.checks,
          estimatedMonthlyValueInr: estimateMonthlyDealValue(bestReverse.need, bestReverse.offer),
          illustrativeAnnualValueInr: estimateMonthlyDealValue(bestReverse.need, bestReverse.offer) * 12,
        });
      }
    } else if (bestForward && !bestForward.passedAll) {
      excluded.push(result);
    }
  }

  qualified.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.trustScore - a.trustScore;
  });

  reverseQualified.sort((a, b) => b.score - a.score);
  excluded.sort((a, b) => b.breakdown.capabilityFit - a.breakdown.capabilityFit);

  return { qualified, excluded, reverseQualified };
}

/**
 * Generates an editable commercial introduction grounded in actual matched specs.
 */
export function generateConnectionIntro(source: Company, match: MatchResult): {
  subject: string;
  body: string;
} {
  const target = match.targetCompany;
  if (match.direction === 'reverse' && match.reverseMatchedNeed && match.reverseMatchedOffer) {
    return {
      subject: `Contract Capability Match: ${source.name} x ${target.name} (${match.reverseMatchedNeed.title})`,
      body: `Hello ${target.name} team,\n\nWe are ${source.name} based in ${source.city}, ${source.state} (${source.years_active} yrs active${source.certifications.length ? `, ${source.certifications.join('/')} certified` : ''}).\n\nOn DealFlow, our "${match.reverseMatchedOffer.title}" capability matched your requirement for "${match.reverseMatchedNeed.title}" (${match.reverseMatchedNeed.quantity || 'monthly supply'}). All mandatory constraints—including ${match.constraints.map((c) => c.name).join(', ')}—checked out at ${match.score}% compatibility.\n\nWe would value a 15-minute technical call this week to align on trials, MOQ, and commercial terms.\n\nWarm regards,\nProcurement & Partnerships Desk, ${source.name}`,
    };
  }

  const needTitle = match.matchedNeed?.title || 'your capabilities';
  const offerTitle = match.matchedOffer?.title || 'supply partnership';
  const passedTags = match.constraints.filter((c) => c.passed).map((c) => c.name);

  return {
    subject: `Qualified Sourcing Enquiry: ${source.name} -> ${target.name} (${needTitle})`,
    body: `Hello ${target.name} team,\n\nWe are ${source.name} (${source.city}, ${source.state}). We are sourcing "${needTitle}"${match.matchedNeed?.quantity ? ` at ${match.matchedNeed.quantity}` : ''} with delivery in ${match.matchedNeed?.delivery_region || source.state}.\n\nDealFlow ranked ${target.name} at ${match.score}/100 for "${offerTitle}" after verifying ${passedTags.length ? passedTags.join(', ') : 'capability alignment'}.${match.direction === 'two_sided' && match.reverseMatchedNeed ? ` Additionally, we noticed a mutual opportunity around your requirement for "${match.reverseMatchedNeed.title}".` : ''}\n\nCould you share your latest spec sheet, sample availability, and unit pricing for this volume?\n\nBest regards,\nSourcing Desk, ${source.name}`,
  };
}

/**
 * Generates a structured, editable Smart RFQ from a qualified match.
 */
export function generateRfqDocument(source: Company, match: MatchResult, idx: number): RFQDocument {
  const need = match.matchedNeed ?? match.reverseMatchedNeed;
  const offer = match.matchedOffer ?? match.reverseMatchedOffer;
  const target = match.targetCompany;

  const budgetStr = need?.budget_inr_per_unit
    ? `₹${need.budget_inr_per_unit[0].toFixed(2)} – ₹${need.budget_inr_per_unit[1].toFixed(2)} / unit`
    : offer?.price_inr_per_unit
    ? `₹${offer.price_inr_per_unit[0].toFixed(2)} – ₹${offer.price_inr_per_unit[1].toFixed(2)} / unit`
    : 'Open to competitive commercial quote';

  return {
    rfqNumber: `DF-RFQ-2026-${String(100 + idx)}`,
    issuedAt: new Date().toISOString().slice(0, 10),
    buyerName: match.direction === 'reverse' ? target.name : source.name,
    supplierName: match.direction === 'reverse' ? source.name : target.name,
    itemTitle: need?.title || offer?.title || 'B2B Commercial Supply',
    quantity: need?.quantity || offer?.min_order || 'As per mutually agreed schedule',
    deliveryRegion: need?.delivery_region || source.state,
    requiredCertifications: need?.required_certifications ?? target.certifications,
    targetUnitPriceInr: budgetStr,
    paymentTerms: target.paymentTerms || '50% advance, 50% on dispatch / 30 days net post-trial',
    deliverySchedule: `Monthly recurring dispatch (${target.leadTimeDays || 10} days initial lead time)`,
    notes: `Generated via DealFlow Smart RFQ from ${match.score}% qualified match. Hard constraints verified: ${match.constraints.filter((c) => c.passed).map((c) => c.name).join(', ') || 'Capability & Region'}.`,
  };
}
