import { CapabilityDomain, QuantitySpec } from '../types/dealflow';

export const INDIAN_STATES = [
  'Madhya Pradesh',
  'Maharashtra',
  'Gujarat',
  'Rajasthan',
  'Chhattisgarh',
  'Uttar Pradesh',
  'Delhi',
  'Telangana',
  'Andhra Pradesh',
  'Karnataka',
  'Tamil Nadu',
  'Kerala',
  'Punjab',
  'Haryana',
  'West Bengal',
  'Bihar',
  'Odisha',
  'Pan India',
] as const;

export const CITY_TO_STATE: Record<string, string> = {
  bhopal: 'Madhya Pradesh',
  indore: 'Madhya Pradesh',
  ujjain: 'Madhya Pradesh',
  jabalpur: 'Madhya Pradesh',
  gwalior: 'Madhya Pradesh',
  dewas: 'Madhya Pradesh',
  pithampur: 'Madhya Pradesh',
  sagar: 'Madhya Pradesh',
  satna: 'Madhya Pradesh',
  pune: 'Maharashtra',
  mumbai: 'Maharashtra',
  nagpur: 'Maharashtra',
  nashik: 'Maharashtra',
  aurangabad: 'Maharashtra',
  thane: 'Maharashtra',
  vadodara: 'Gujarat',
  ahmedabad: 'Gujarat',
  surat: 'Gujarat',
  rajkot: 'Gujarat',
  vapi: 'Gujarat',
  jaipur: 'Rajasthan',
  udaipur: 'Rajasthan',
  jodhpur: 'Rajasthan',
  kota: 'Rajasthan',
  raipur: 'Chhattisgarh',
  bilaspur: 'Chhattisgarh',
  lucknow: 'Uttar Pradesh',
  noida: 'Uttar Pradesh',
  kanpur: 'Uttar Pradesh',
  agra: 'Uttar Pradesh',
  delhi: 'Delhi',
  'new delhi': 'Delhi',
  hyderabad: 'Telangana',
  warangal: 'Telangana',
  vijayawada: 'Andhra Pradesh',
  visakhapatnam: 'Andhra Pradesh',
  bengaluru: 'Karnataka',
  bangalore: 'Karnataka',
  mysuru: 'Karnataka',
  chennai: 'Tamil Nadu',
  coimbatore: 'Tamil Nadu',
  madurai: 'Tamil Nadu',
  kochi: 'Kerala',
  ludhiana: 'Punjab',
  chandigarh: 'Punjab',
  gurugram: 'Haryana',
  faridabad: 'Haryana',
  kolkata: 'West Bengal',
};

export const STATE_ABBREVIATIONS: Record<string, string> = {
  mp: 'Madhya Pradesh',
  mh: 'Maharashtra',
  gj: 'Gujarat',
  rj: 'Rajasthan',
  cg: 'Chhattisgarh',
  up: 'Uttar Pradesh',
  dl: 'Delhi',
  ncr: 'Delhi',
  ts: 'Telangana',
  ap: 'Andhra Pradesh',
  ka: 'Karnataka',
  tn: 'Tamil Nadu',
  kl: 'Kerala',
  pb: 'Punjab',
  hr: 'Haryana',
  wb: 'West Bengal',
};

export interface DomainMeta {
  label: string;
  keywords: string[];
  defaultMonthlyUnitValueInr: number;
}

export const DOMAIN_META: Record<CapabilityDomain, DomainMeta> = {
  flexible_packaging: {
    label: 'Flexible & Printed Pouches',
    keywords: [
      'pouch',
      'pouches',
      'laminate',
      'flexible packaging',
      'rotogravure',
      'stand-up',
      'standup',
      'sachet',
      'zipper pouch',
      'printed pouch',
      'food-grade pouch',
      'food safe pouch',
      'packaging',
    ],
    defaultMonthlyUnitValueInr: 3.4,
  },
  corrugated_packaging: {
    label: 'Corrugated Cartons & Master Boxes',
    keywords: ['corrugated', 'carton', 'master box', 'shipping box', '5-ply', '3-ply', 'kraft box'],
    defaultMonthlyUnitValueInr: 38,
  },
  contract_manufacturing_food: {
    label: 'Food & Snack Contract Manufacturing',
    keywords: [
      'contract manufacturing',
      'contract manufacturer',
      'third party manufacturing',
      'job work',
      'namkeen',
      'snack',
      'snacks',
      'fried snack',
      'extruded',
      'bhujia',
      'chips',
      'spare capacity',
      'production capacity',
      'co-packing',
    ],
    defaultMonthlyUnitValueInr: 145, // per kg conversion
  },
  bopp_pet_films: {
    label: 'BOPP, PET & Barrier Films',
    keywords: ['bopp', 'pet film', 'cpp film', 'metallised film', 'barrier film', 'packaging film'],
    defaultMonthlyUnitValueInr: 165,
  },
  logistics_freight: {
    label: 'Part-Truckload & Regional Freight',
    keywords: ['freight', 'ptl', 'part-truckload', 'truckload', 'logistics', 'transport', 'dispatch', 'haulage'],
    defaultMonthlyUnitValueInr: 45000,
  },
  cold_chain_logistics: {
    label: 'Cold Chain & Reefer Transport',
    keywords: ['cold chain', 'reefer', 'refrigerated', 'temperature controlled', 'frozen'],
    defaultMonthlyUnitValueInr: 85000,
  },
  fleet_saas: {
    label: 'Fleet Tracking & Route SaaS',
    keywords: ['fleet', 'gps', 'route planning', 'route optimisation', 'tracking software', 'telematics'],
    defaultMonthlyUnitValueInr: 850,
  },
  fmcg_distribution: {
    label: 'FMCG Retail & General Trade Distribution',
    keywords: ['distributor', 'distribution', 'retail outlets', 'general trade', 'super stockist', 'fmcg channel'],
    defaultMonthlyUnitValueInr: 180000,
  },
  industrial_solar: {
    label: 'Industrial Rooftop Solar & EPC',
    keywords: ['solar', 'rooftop solar', 'kw', 'photovoltaic', 'renewable epc'],
    defaultMonthlyUnitValueInr: 45000,
  },
  food_ingredients_spices: {
    label: 'Edible Oils, Flours & Spice Blends',
    keywords: ['spice', 'masala', 'besan', 'gram flour', 'edible oil', 'palmolein', 'seasoning', 'ingredient'],
    defaultMonthlyUnitValueInr: 110,
  },
  food_testing_compliance: {
    label: 'NABL Food Testing & FSSAI Lab',
    keywords: ['lab', 'testing', 'nabl', 'shelf life', 'nutritional', 'fssai audit', 'quality testing'],
    defaultMonthlyUnitValueInr: 25000,
  },
  d2c_brand_collab: {
    label: 'D2C Co-Branding & Bundle Partnerships',
    keywords: ['co-branded', 'bundle', 'd2c', 'private label', 'white label', 'brand partnership'],
    defaultMonthlyUnitValueInr: 120000,
  },
  industrial_automation: {
    label: 'Packaging & Food Machinery Automation',
    keywords: ['ffs machine', 'form fill seal', 'fryer line', 'machinery', 'plc', 'automation', 'conveyor'],
    defaultMonthlyUnitValueInr: 250000,
  },
  warehouse_fulfillment: {
    label: '3PL Warehousing & Dark Store Fulfillment',
    keywords: ['warehouse', '3pl', 'fulfillment', 'storage', 'hub'],
    defaultMonthlyUnitValueInr: 75000,
  },
  b2b_it_reseller: {
    label: 'Enterprise IT & SaaS Channel Resellers',
    keywords: ['reseller', 'channel partner', 'system integrator', 'it partner'],
    defaultMonthlyUnitValueInr: 60000,
  },
};

export const ALL_CERTIFICATIONS = [
  'FSSAI',
  'ISO 9001',
  'ISO 22000',
  'HACCP',
  'BRCGS',
  'ISO 27001',
  'ISO 14001',
  'NABL',
  'GMP',
] as const;

export function inferDomain(text: string): CapabilityDomain {
  const lower = text.toLowerCase();
  let bestDomain: CapabilityDomain = 'flexible_packaging';
  let bestScore = -1;

  for (const [domain, meta] of Object.entries(DOMAIN_META) as [CapabilityDomain, DomainMeta][]) {
    let score = 0;
    for (const kw of meta.keywords) {
      if (lower.includes(kw)) {
        score += kw.includes(' ') ? 3 : 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestDomain = domain;
    }
  }
  return bestDomain;
}

export function extractTags(text: string): string[] {
  const stop = new Set([
    'with', 'need', 'want', 'for', 'and', 'the', 'from', 'into', 'across', 'per',
    'month', 'units', 'looking', 'company', 'brand', 'material', 'under', 'only',
  ]);
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !stop.has(t));
  return Array.from(new Set(tokens)).slice(0, 12);
}

export function parseQuantityString(raw?: string): QuantitySpec | undefined {
  if (!raw) return undefined;
  const cleaned = raw.toLowerCase().replace(/,/g, '').trim();
  const match = cleaned.match(
    /(\d+(?:\.\d+)?)\s*(?:(k|thousand|lakh|lakhs)(?![a-z]))?\s*(units|unit|pcs|pieces|pouches|boxes|kg|kilograms|tonnes|tons|mt|vehicles|kw|skus|outlets)?/i
  );
  if (!match) return undefined;

  let value = parseFloat(match[1]);
  const multiplier = match[2]?.toLowerCase();
  if (multiplier === 'k' || multiplier === 'thousand') value *= 1000;
  if (multiplier === 'lakh' || multiplier === 'lakhs') value *= 100000;

  const rawUnit = (match[3] || 'units').toLowerCase();
  let unit: QuantitySpec['unit'] = 'units';
  if (rawUnit === 'kg' || rawUnit === 'kilograms') unit = 'kg';
  else if (rawUnit === 'tonnes' || rawUnit === 'tons' || rawUnit === 'mt') unit = 'tonnes';
  else if (rawUnit === 'vehicles') unit = 'vehicles';
  else if (rawUnit === 'kw') unit = 'kw';
  else if (rawUnit === 'skus') unit = 'skus';
  else if (rawUnit === 'outlets') unit = 'outlets';

  const period: QuantitySpec['period'] = cleaned.includes('month')
    ? 'month'
    : cleaned.includes('one')
    ? 'one_time'
    : 'order';

  return { value, unit, period };
}

/**
 * Normalizes quantities to a common unit where compatible (e.g. tonnes -> kg).
 * Returns null if units are fundamentally incompatible (e.g., vehicles vs kg).
 */
export function compareQuantities(
  required: QuantitySpec,
  target: QuantitySpec
): { reqNormalized: number; targetNormalized: number; unitLabel: string } | null {
  const toBase = (q: QuantitySpec): { val: number; group: string; label: string } => {
    if (q.unit === 'tonnes') return { val: q.value * 1000, group: 'weight', label: 'kg' };
    if (q.unit === 'kg') return { val: q.value, group: 'weight', label: 'kg' };
    if (q.unit === 'units') return { val: q.value, group: 'count', label: 'units' };
    return { val: q.value, group: q.unit, label: q.unit };
  };

  const a = toBase(required);
  const b = toBase(target);
  if (a.group !== b.group) return null;
  return { reqNormalized: a.val, targetNormalized: b.val, unitLabel: a.label };
}

export function normalizeStateName(raw: string): string {
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();
  if (STATE_ABBREVIATIONS[lower]) return STATE_ABBREVIATIONS[lower];
  if (CITY_TO_STATE[lower]) return CITY_TO_STATE[lower];
  for (const state of INDIAN_STATES) {
    if (state.toLowerCase() === lower) return state;
  }
  if (lower.includes('pan india') || lower.includes('all india') || lower.includes('nationwide')) {
    return 'Pan India';
  }
  return trimmed;
}

export function regionCovers(regionsServed: string[], targetRegion?: string): boolean {
  if (!targetRegion) return true;
  const targetNorm = normalizeStateName(targetRegion).toLowerCase();
  if (targetNorm === 'pan india') return true;
  return regionsServed.some((r) => {
    const rNorm = normalizeStateName(r).toLowerCase();
    return rNorm === 'pan india' || rNorm === targetNorm || r.toLowerCase().includes(targetNorm);
  });
}

export function formatInr(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '₹0';
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  if (amount >= 1000) return `₹${Math.round(amount).toLocaleString('en-IN')}`;
  return `₹${amount.toFixed(1)}`;
}
