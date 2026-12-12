import starterRaw from './starterCompanies.json';
import {
  CapabilityDomain,
  Company,
  CompanyRole,
  NeedItem,
  OfferItem,
  VerificationStatus,
} from '../types/dealflow';
import { extractTags, inferDomain, parseQuantityString } from '../engine/domainTaxonomy';

interface RawStarterCompany {
  id: string;
  name: string;
  industry: string;
  city: string;
  state: string;
  employees: number;
  years_active: number;
  certifications: string[];
  offers: Array<{
    title: string;
    description: string;
    min_order?: string;
    price_inr_per_unit?: [number, number];
    price_inr_per_vehicle_per_month?: [number, number];
    regions_served: string[];
  }>;
  needs: Array<{
    title: string;
    description: string;
    quantity?: string;
    budget_inr_per_unit?: [number, number];
    budget_inr_per_month?: [number, number];
    budget_inr?: [number, number];
    required_certifications?: string[];
    delivery_region?: string;
  }>;
}

function hydrateStarterCompany(raw: RawStarterCompany, index: number): Company {
  const offers: OfferItem[] = raw.offers.map((o, i) => {
    const combined = `${o.title} ${o.description}`;
    const maxCapMatch = o.description.match(/(\d+(?:\.\d+)?)\s*(tonnes|kg|units)\s*per\s*month/i);
    return {
      id: `${raw.id}-offer-${i + 1}`,
      title: o.title,
      description: o.description,
      domain: inferDomain(combined),
      tags: extractTags(combined),
      min_order: o.min_order,
      minOrderParsed: parseQuantityString(o.min_order),
      maxCapacityMonthly: maxCapMatch ? parseQuantityString(`${maxCapMatch[1]} ${maxCapMatch[2]} per month`) : undefined,
      price_inr_per_unit: o.price_inr_per_unit,
      price_inr_per_vehicle_per_month: o.price_inr_per_vehicle_per_month,
      regions_served: o.regions_served,
    };
  });

  const needs: NeedItem[] = raw.needs.map((n, i) => {
    const combined = `${n.title} ${n.description}`;
    return {
      id: `${raw.id}-need-${i + 1}`,
      title: n.title,
      description: n.description,
      domain: inferDomain(combined),
      tags: extractTags(combined),
      quantity: n.quantity,
      quantityParsed: parseQuantityString(n.quantity),
      budget_inr_per_unit: n.budget_inr_per_unit,
      budget_inr_per_month: n.budget_inr_per_month,
      budget_inr: n.budget_inr,
      required_certifications: n.required_certifications,
      delivery_region: n.delivery_region,
    };
  });

  const roles: CompanyRole[] = [];
  if (needs.length > 0) roles.push('buyer');
  if (offers.length > 0) roles.push('seller');
  if (
    (needs.length > 0 && offers.length > 0) ||
    raw.offers.some((o) => /partner|co-brand|contract|bundle/i.test(`${o.title} ${o.description}`))
  ) {
    roles.push('collaborator');
  }

  const verifiedStarterIds = new Set(['c001', 'c002', 'c005', 'c006', 'c007', 'c008']);
  const isReg = verifiedStarterIds.has(raw.id);

  return {
    id: raw.id,
    name: raw.name,
    industry: raw.industry,
    city: raw.city,
    state: raw.state,
    employees: raw.employees,
    years_active: raw.years_active,
    certifications: raw.certifications,
    roles,
    offers,
    needs,
    dataSource: 'hacknova_starter',
    paymentTerms: index % 2 === 0 ? '30 days net post-inspection' : '40% advance, 60% on dispatch',
    leadTimeDays: 7 + (index % 5) * 2,
    verification: {
      status: isReg ? 'verified_demo_registry' : 'unverified',
      syntheticRegId: isReg ? `DEMO-REG-${raw.state.slice(0, 2).toUpperCase()}-${1040 + index}` : undefined,
      responseRatePct: isReg ? 86 + (index % 12) : 64 + (index % 15),
      avgResponseHours: isReg ? 4 + (index % 6) : 18 + (index % 14),
      profileReviewsCount: isReg ? 7 + (index % 9) : 1 + (index % 3),
      avgRating: isReg ? Number((4.3 + (index % 6) * 0.1).toFixed(1)) : 3.8,
      evidenceNote: isReg
        ? 'Fictional HackNova starter record · Simulated registry & compliance format verified for demo.'
        : 'Fictional HackNova starter record · Compliance certificates unverified / self-reported.',
    },
  };
}

interface ArchetypeTemplate {
  industry: string;
  offerDomain: CapabilityDomain;
  needDomain: CapabilityDomain;
  offerTitles: string[];
  offerDescs: string[];
  needTitles: string[];
  needDescs: string[];
  certsPool: string[][];
  minOrderOptions: string[];
  needQtyOptions: string[];
  unitPriceBands?: [number, number][];
  unitBudgetBands?: [number, number][];
  roles: CompanyRole[];
}

const ARCHETYPES: ArchetypeTemplate[] = [
  {
    industry: 'Packaging',
    offerDomain: 'flexible_packaging',
    needDomain: 'bopp_pet_films',
    offerTitles: [
      'Food-grade rotogravure printed pouches',
      'Multi-layer laminated stand-up pouches',
      'Nitrogen-flush barrier snack pouches',
      'Printed center-seal namkeen pouches',
    ],
    offerDescs: [
      'FSSAI-compliant multi-layer laminate printed pouches for namkeen, chips, and dry snacks.',
      'High-barrier MET-PET and BOPP printed pouches with 8-colour rotogravure line.',
      'Food-safe heat-seal pouches engineered for snack and condiment brands.',
    ],
    needTitles: [
      'BOPP and metallised PET film rolls',
      'Food-grade solvent-free lamination adhesive',
    ],
    needDescs: [
      'Monthly procurement of 4 tonnes BOPP and PET packaging films delivered to plant.',
      'Seeking regular BOPP film coils for snack pouch conversion.',
    ],
    certsPool: [['FSSAI', 'ISO 9001'], ['FSSAI', 'ISO 22000'], ['FSSAI', 'HACCP'], ['ISO 9001']],
    minOrderOptions: ['10000 units', '15000 units', '5000 units', '20000 units'],
    needQtyOptions: ['4 tonnes per month', '6 tonnes per month'],
    unitPriceBands: [[2.4, 3.9], [2.7, 4.3], [2.2, 3.6], [3.0, 4.8]],
    roles: ['seller', 'buyer', 'collaborator'],
  },
  {
    industry: 'Food and beverage (D2C brand)',
    offerDomain: 'd2c_brand_collab',
    needDomain: 'contract_manufacturing_food',
    offerTitles: [
      'D2C regional snack & healthy munchies storefront',
      'Modern trade & quick-commerce snack distribution brand',
    ],
    offerDescs: [
      'Growing packaged snack brand open to co-branded SKU launches and retail bundles.',
      'Omnichannel snack label with 25k monthly orders seeking reliable production partners.',
    ],
    needTitles: [
      'Contract manufacturer for namkeen and fried snacks',
      'Third-party FSSAI snack & extruded namkeen co-packer',
    ],
    needDescs: [
      'Need an FSSAI-licensed snack unit for 1.5 tonnes per month of namkeen and extruded snacks.',
      'Looking for spare fried-snack line capacity (2.5 tonnes/month) with consistent oil quality.',
    ],
    certsPool: [['FSSAI'], ['FSSAI', 'ISO 22000'], []],
    minOrderOptions: ['500 units'],
    needQtyOptions: ['1.5 tonnes per month', '2.5 tonnes per month', '3 tonnes per month'],
    roles: ['buyer', 'collaborator'],
  },
  {
    industry: 'Food processing',
    offerDomain: 'contract_manufacturing_food',
    needDomain: 'flexible_packaging',
    offerTitles: [
      'Contract manufacturing for traditional namkeen & roasted snacks',
      'Bulk spice-coated snack and pellet frying facility',
    ],
    offerDescs: [
      'FSSAI & ISO 22000 certified snack manufacturing unit with 10 tonnes/month spare capacity.',
      'Automated continuous namkeen frying and nitrogen-packing line for B2B private labels.',
    ],
    needTitles: [
      'Food-grade printed laminated pouches',
      'Printed 3-layer snack pouches (25k/month)',
    ],
    needDescs: [
      'Require FSSAI-compliant printed pouches, 25000 units per month delivered to our plant.',
      'Sourcing moisture-barrier food-safe pouches for namkeen SKUs.',
    ],
    certsPool: [['FSSAI', 'ISO 22000'], ['FSSAI', 'HACCP'], ['FSSAI']],
    minOrderOptions: ['500 kg', '1000 kg'],
    needQtyOptions: ['25000 units per month', '30000 units per month'],
    unitBudgetBands: [[2.5, 4.2], [2.8, 4.5]],
    roles: ['buyer', 'seller', 'collaborator'],
  },
  {
    industry: 'Corrugated & Secondary Packaging',
    offerDomain: 'corrugated_packaging',
    needDomain: 'logistics_freight',
    offerTitles: [
      '5-ply heavy-duty corrugated master cartons',
      'Printed duplex and kraft shipping boxes for FMCG',
    ],
    offerDescs: [
      'High-burst-factor 3-ply and 5-ply corrugated boxes for snack and FMCG transit.',
      'Custom die-cut corrugated cartons with flexo branding.',
    ],
    needTitles: [
      'Regional part-truckload dispatch freight',
      'Scheduled PTL transport across central and western India',
    ],
    needDescs: [
      'Daily bundled carton dispatch across MP, Gujarat, and Maharashtra.',
      'Looking for reliable PTL freight partner with 200 kg minimum load.',
    ],
    certsPool: [['ISO 9001'], ['ISO 9001', 'ISO 14001']],
    minOrderOptions: ['1000 units', '2500 units'],
    needQtyOptions: ['8 tonnes per month'],
    unitPriceBands: [[28, 46], [32, 54]],
    roles: ['seller', 'buyer'],
  },
  {
    industry: 'Plastics and films',
    offerDomain: 'bopp_pet_films',
    needDomain: 'industrial_solar',
    offerTitles: [
      'Co-extruded BOPP & CPP barrier packaging films',
      'Metallised PET and heat-sealable laminate films',
    ],
    offerDescs: [
      'Virgin food-contact BOPP, CPP, and MET-PET reels for flexible pouch converters.',
      'High-clarity high-barrier packaging films with consistent gauge tolerance.',
    ],
    needTitles: [
      'Industrial rooftop solar plant (250–500 kW)',
      'Captive solar EPC installation for extrusion facility',
    ],
    needDescs: [
      'Looking for industrial rooftop solar EPC partner to reduce daytime extrusion power cost.',
      'Evaluating 300 kW solar PPA or turnkey capex EPC.',
    ],
    certsPool: [['ISO 9001', 'ISO 14001'], ['ISO 9001', 'FSSAI']],
    minOrderOptions: ['1 tonne', '2 tonnes'],
    needQtyOptions: ['300 kw'],
    roles: ['seller', 'buyer'],
  },
  {
    industry: 'Food Ingredients & Spices',
    offerDomain: 'food_ingredients_spices',
    needDomain: 'food_testing_compliance',
    offerTitles: [
      'Bulk besan, corn flour & namkeen seasoning premixes',
      'Cold-pressed spice blends and refined palmolein supply',
    ],
    offerDescs: [
      'Batch-consistent snack masala blends, besan, and edible oils for food processors.',
      'Custom savoury seasoning formulations for namkeen and extruded snacks.',
    ],
    needTitles: [
      'NABL shelf-life & nutritional batch testing',
      'Monthly FSSAI heavy-metal & aflatoxin lab testing',
    ],
    needDescs: [
      'Need accredited NABL food testing lab for quarterly nutritional & microbial reports.',
      'Looking for rapid shelf-life certification partner.',
    ],
    certsPool: [['FSSAI', 'ISO 22000'], ['FSSAI', 'GMP']],
    minOrderOptions: ['250 kg', '500 kg'],
    needQtyOptions: ['20 units per month'],
    roles: ['seller', 'buyer'],
  },
  {
    industry: 'Logistics',
    offerDomain: 'logistics_freight',
    needDomain: 'fleet_saas',
    offerTitles: [
      'Express PTL & full-truckload FMCG freight',
      'Hub-and-spoke ambient distribution transport',
    ],
    offerDescs: [
      'Scheduled daily lanes connecting Indore, Bhopal, Pune, Ahmedabad, and Nagpur.',
      'GPS-tracked ambient cargo haulage for packaged food and packaging rolls.',
    ],
    needTitles: [
      'Fleet GPS tracking & route optimisation SaaS',
      'Driver telematics and fuel monitoring platform',
    ],
    needDescs: [
      'Need fleet tracking software for 45 commercial vehicles with live ETA alerts.',
      'Looking for SaaS route planner within ₹600–₹1,000 per vehicle per month.',
    ],
    certsPool: [['ISO 9001'], []],
    minOrderOptions: ['200 kg', '500 kg'],
    needQtyOptions: ['45 vehicles'],
    roles: ['seller', 'buyer'],
  },
  {
    industry: 'Cold Chain & Reefer Logistics',
    offerDomain: 'cold_chain_logistics',
    needDomain: 'warehouse_fulfillment',
    offerTitles: [
      'Temperature-controlled (-18°C to +15°C) reefer transport',
      'Chilled food & dairy intercity reefer lanes',
    ],
    offerDescs: [
      'IoT-monitored reefer vans serving central, western, and southern corridors.',
      'Dedicated cold-chain fleet for perishable foods and ingredients.',
    ],
    needTitles: [
      'Regional dark-store & cold storage staging hubs',
      '3PL cross-docking warehouse space',
    ],
    needDescs: [
      'Need 5,000 sq ft cross-docking hub in central India.',
      'Seeking palletized 3PL staging partner.',
    ],
    certsPool: [['ISO 9001', 'FSSAI'], ['ISO 22000']],
    minOrderOptions: ['500 kg'],
    needQtyOptions: ['10 tonnes per month'],
    roles: ['seller', 'buyer'],
  },
  {
    industry: 'FMCG distribution',
    offerDomain: 'fmcg_distribution',
    needDomain: 'contract_manufacturing_food',
    offerTitles: [
      'General trade & kirana distribution network (3,500+ stores)',
      'Tier-2 & Tier-3 regional FMCG super-stockist coverage',
    ],
    offerDescs: [
      'Established beat-plan distribution for packaged snacks, beverages, and confectionery.',
      'Direct retail fulfillment across regional kirana and mini-supermarkets.',
    ],
    needTitles: [
      'Regional FSSAI packaged snack brands for distribution',
      'Private-label namkeen SKUs for retail channel',
    ],
    needDescs: [
      'Seeking FSSAI-certified snack manufacturers with reliable supply for our retail network.',
      'Looking for contract-manufactured snack packs (1.5 tonnes/month) for regional launch.',
    ],
    certsPool: [['FSSAI'], []],
    minOrderOptions: ['1000 units'],
    needQtyOptions: ['1.5 tonnes per month', '2 tonnes per month'],
    roles: ['seller', 'buyer', 'collaborator'],
  },
  {
    industry: 'Software (SaaS)',
    offerDomain: 'fleet_saas',
    needDomain: 'b2b_it_reseller',
    offerTitles: [
      'AI-assisted fleet dispatch & telematics SaaS',
      'Logistics control tower & proof-of-delivery suite',
    ],
    offerDescs: [
      'Live GPS tracking, route optimization, and e-POD mobile app priced per vehicle.',
      'Cloud fleet operations platform for regional PTL and cold-chain operators.',
    ],
    needTitles: [
      'Regional B2B IT & telematics reseller partners',
      'Channel partners serving mid-market transporters',
    ],
    needDescs: [
      'Seeking IT channel resellers with active relationships in logistics and manufacturing.',
      'Looking for regional implementation partners.',
    ],
    certsPool: [['ISO 27001'], ['ISO 27001', 'ISO 9001']],
    minOrderOptions: ['10 vehicles'],
    needQtyOptions: ['5 units per month'],
    roles: ['seller', 'collaborator'],
  },
  {
    industry: 'Clean Energy & Solar EPC',
    offerDomain: 'industrial_solar',
    needDomain: 'industrial_automation',
    offerTitles: [
      'Turnkey industrial rooftop solar EPC (100 kW – 2 MW)',
      'Zero-capex OPEX solar PPA for manufacturing plants',
    ],
    offerDescs: [
      'Tier-1 monocrystalline rooftop solar plants engineered for industrial sheds.',
      'End-to-end net-metering, structural audit, and SCADA monitoring.',
    ],
    needTitles: [
      'PLC SCADA telemetry panels & industrial inverters',
      'Automated power-factor & harmonic control panels',
    ],
    needDescs: [
      'Sourcing industrial PLC panels for solar installations.',
      'Monthly requirement for switchgear and automation enclosures.',
    ],
    certsPool: [['ISO 9001', 'ISO 14001'], ['ISO 9001']],
    minOrderOptions: ['50 kw'],
    needQtyOptions: ['10 units per month'],
    roles: ['seller', 'buyer'],
  },
  {
    industry: 'Food Testing & Quality Labs',
    offerDomain: 'food_testing_compliance',
    needDomain: 'fmcg_distribution',
    offerTitles: [
      'NABL-accredited FSSAI food & packaging migration testing',
      'Shelf-life, nutrition labelling & food-contact safety audits',
    ],
    offerDescs: [
      '72-hour turnaround on FSSAI nutritional panel, rancidity, and packaging migration certs.',
      'ISO 17025 / NABL certified lab for snack processors and flexible packagers.',
    ],
    needTitles: [
      'Regional B2B compliance referrals via FMCG networks',
      'Warehouse sample pickup logistics partner',
    ],
    needDescs: [
      'Partnering with food hubs for recurring sample collection.',
      'Looking for daily courier pickup across MP and Maharashtra.',
    ],
    certsPool: [['NABL', 'ISO 9001', 'FSSAI'], ['NABL', 'ISO 22000']],
    minOrderOptions: ['5 units'],
    needQtyOptions: ['20 units per month'],
    roles: ['seller', 'collaborator'],
  },
];

const CITIES: Array<{ city: string; state: string; regionCluster: string[] }> = [
  { city: 'Indore', state: 'Madhya Pradesh', regionCluster: ['Madhya Pradesh', 'Maharashtra', 'Gujarat', 'Rajasthan'] },
  { city: 'Bhopal', state: 'Madhya Pradesh', regionCluster: ['Madhya Pradesh', 'Chhattisgarh', 'Uttar Pradesh'] },
  { city: 'Dewas', state: 'Madhya Pradesh', regionCluster: ['Madhya Pradesh', 'Gujarat', 'Maharashtra'] },
  { city: 'Pithampur', state: 'Madhya Pradesh', regionCluster: ['Madhya Pradesh', 'Maharashtra', 'Rajasthan'] },
  { city: 'Ujjain', state: 'Madhya Pradesh', regionCluster: ['Madhya Pradesh', 'Rajasthan'] },
  { city: 'Gwalior', state: 'Madhya Pradesh', regionCluster: ['Madhya Pradesh', 'Uttar Pradesh', 'Delhi'] },
  { city: 'Jabalpur', state: 'Madhya Pradesh', regionCluster: ['Madhya Pradesh', 'Chhattisgarh'] },
  { city: 'Pune', state: 'Maharashtra', regionCluster: ['Maharashtra', 'Madhya Pradesh', 'Gujarat', 'Karnataka'] },
  { city: 'Nagpur', state: 'Maharashtra', regionCluster: ['Maharashtra', 'Madhya Pradesh', 'Chhattisgarh', 'Telangana'] },
  { city: 'Mumbai', state: 'Maharashtra', regionCluster: ['Maharashtra', 'Gujarat', 'Pan India'] },
  { city: 'Nashik', state: 'Maharashtra', regionCluster: ['Maharashtra', 'Gujarat', 'Madhya Pradesh'] },
  { city: 'Ahmedabad', state: 'Gujarat', regionCluster: ['Gujarat', 'Rajasthan', 'Madhya Pradesh', 'Maharashtra'] },
  { city: 'Vadodara', state: 'Gujarat', regionCluster: ['Gujarat', 'Maharashtra', 'Madhya Pradesh'] },
  { city: 'Surat', state: 'Gujarat', regionCluster: ['Gujarat', 'Maharashtra'] },
  { city: 'Jaipur', state: 'Rajasthan', regionCluster: ['Rajasthan', 'Madhya Pradesh', 'Delhi', 'Haryana'] },
  { city: 'Raipur', state: 'Chhattisgarh', regionCluster: ['Chhattisgarh', 'Madhya Pradesh', 'Odisha'] },
  { city: 'Hyderabad', state: 'Telangana', regionCluster: ['Telangana', 'Andhra Pradesh', 'Maharashtra'] },
  { city: 'Bengaluru', state: 'Karnataka', regionCluster: ['Karnataka', 'Tamil Nadu', 'Telangana', 'Pan India'] },
  { city: 'Chennai', state: 'Tamil Nadu', regionCluster: ['Tamil Nadu', 'Kerala', 'Andhra Pradesh'] },
  { city: 'Noida', state: 'Uttar Pradesh', regionCluster: ['Uttar Pradesh', 'Delhi', 'Haryana', 'Rajasthan'] },
  { city: 'Gurugram', state: 'Haryana', regionCluster: ['Haryana', 'Delhi', 'Punjab', 'Rajasthan'] },
];

const PREFIXES = [
  'Narmada', 'Satpura', 'Malwa', 'Avanti', 'Sanchi', 'Chambal', 'Betwa', 'Kaveri',
  'Sahyadri', 'Vindhyachal', 'Aaravalli', 'Surya', 'Pragati', 'Nava', 'Apex', 'Zenith',
  'Kisan', 'Udyog', 'Kalpavriksha', 'Indus', 'Deccan', 'Konkan', 'Bhoj', 'Rewa',
  'Ganga', 'Triveni', 'Mahakal', 'Shakti', 'Vardhman', 'Navkar', 'Auro', 'Prime',
];

const SUFFIXES: Record<string, string[]> = {
  Packaging: ['Flexipack', 'PackTech', 'Polypacks', 'Laminates', 'PouchWorks'],
  'Food and beverage (D2C brand)': ['Naturals', 'Bites', 'Crunch Co.', 'Munchies', 'Treats'],
  'Food processing': ['Agro Foods', 'Namkeen Works', 'SnackCraft', 'NutriFoods'],
  'Corrugated & Secondary Packaging': ['CorruBox', 'CartonCraft', 'KraftPack'],
  'Plastics and films': ['PolyFilms', 'BarrierTech', 'Extrusion Works'],
  'Food Ingredients & Spices': ['Masala Mills', 'Agro Ingredients', 'SpiceCraft'],
  Logistics: ['FreightLine', 'Roadways', 'TransGrid', 'CargoLink'],
  'Cold Chain & Reefer Logistics': ['FrostLine', 'ReeferFlow', 'ChillTransit'],
  'FMCG distribution': ['RetailConnect', 'TradeLink', 'SupplyBridge'],
  'Software (SaaS)': ['Telematics', 'TrackOps', 'RouteSync', 'FleetIQ'],
  'Clean Energy & Solar EPC': ['Solaris EPC', 'VoltGrid', 'SunEdge'],
  'Food Testing & Quality Labs': ['BioAssay Labs', 'QualiCheck', 'PureTest Labs'],
};

/**
 * Curated high-signal synthetic companies ensuring realistic MP/Central India ecosystem
 * for both qualified top-5 matches AND explicit hard-constraint exclusion test cases.
 */
function buildCuratedSyntheticCompanies(): Company[] {
  const curated: Array<Omit<Company, 'dataSource'>> = [
    // Qualified MP Packaging Suppliers for Sharma Foods
    {
      id: 'c009',
      name: 'Avanti Print & Laminates',
      industry: 'Packaging',
      city: 'Dewas',
      state: 'Madhya Pradesh',
      employees: 95,
      years_active: 11,
      certifications: ['FSSAI', 'ISO 9001', 'ISO 22000'],
      roles: ['seller', 'buyer', 'collaborator'],
      paymentTerms: '30 days net post-delivery',
      leadTimeDays: 9,
      offers: [
        {
          id: 'c009-o1',
          title: 'Food-grade printed laminated pouches',
          description: 'FSSAI & ISO 22000 certified food-safe printed pouches with nitrogen-flush barrier film for namkeen.',
          domain: 'flexible_packaging',
          tags: ['food-grade', 'printed', 'pouches', 'laminated', 'namkeen', 'barrier', 'fssai'],
          min_order: '10000 units',
          minOrderParsed: { value: 10000, unit: 'units', period: 'order' },
          price_inr_per_unit: [2.6, 3.8],
          regions_served: ['Madhya Pradesh', 'Maharashtra', 'Rajasthan'],
        },
      ],
      needs: [
        {
          id: 'c009-n1',
          title: 'NABL food-contact migration lab testing',
          description: 'Periodic packaging migration testing.',
          domain: 'food_testing_compliance',
          tags: ['nabl', 'testing', 'migration', 'fssai'],
          quantity: '10 units per month',
          quantityParsed: { value: 10, unit: 'units', period: 'month' },
          delivery_region: 'Madhya Pradesh',
        },
      ],
      verification: {
        status: 'verified_demo_registry',
        syntheticRegId: 'DEMO-REG-MP-2009',
        responseRatePct: 94,
        avgResponseHours: 3,
        profileReviewsCount: 14,
        avgRating: 4.8,
        evidenceNote: 'Fictional demo company · Simulated registry, FSSAI & ISO 22000 verification.',
      },
    },
    {
      id: 'c010',
      name: 'Satpura Barrier Pack',
      industry: 'Packaging',
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      employees: 70,
      years_active: 8,
      certifications: ['FSSAI', 'ISO 9001'],
      roles: ['seller', 'buyer'],
      paymentTerms: '40% advance, balance on dispatch',
      leadTimeDays: 6,
      offers: [
        {
          id: 'c010-o1',
          title: 'Printed food-safe snack pouches & roll stock',
          description: 'Local Bhopal converter producing printed pouches for fried snacks and namkeen, FSSAI approved.',
          domain: 'flexible_packaging',
          tags: ['printed', 'food-safe', 'snack', 'pouches', 'namkeen', 'fssai'],
          min_order: '5000 units',
          minOrderParsed: { value: 5000, unit: 'units', period: 'order' },
          price_inr_per_unit: [2.9, 4.1],
          regions_served: ['Madhya Pradesh', 'Chhattisgarh'],
        },
      ],
      needs: [
        {
          id: 'c010-n1',
          title: 'BOPP film reels (3 tonnes/month)',
          description: 'Regular BOPP film supply for Bhopal unit.',
          domain: 'bopp_pet_films',
          tags: ['bopp', 'film', 'reels'],
          quantity: '3 tonnes per month',
          quantityParsed: { value: 3, unit: 'tonnes', period: 'month' },
          delivery_region: 'Madhya Pradesh',
        },
      ],
      verification: {
        status: 'verified_demo_registry',
        syntheticRegId: 'DEMO-REG-MP-2010',
        responseRatePct: 91,
        avgResponseHours: 5,
        profileReviewsCount: 9,
        avgRating: 4.6,
        evidenceNote: 'Fictional demo company · Simulated Bhopal industrial registry verified.',
      },
    },
    {
      id: 'c011',
      name: 'Pithampur PolyPack',
      industry: 'Packaging',
      city: 'Pithampur',
      state: 'Madhya Pradesh',
      employees: 165,
      years_active: 15,
      certifications: ['FSSAI', 'ISO 9001', 'HACCP'],
      roles: ['seller', 'buyer', 'collaborator'],
      paymentTerms: '30 days credit for repeat buyers',
      leadTimeDays: 10,
      offers: [
        {
          id: 'c011-o1',
          title: 'Rotogravure printed food-grade stand-up pouches',
          description: 'High-speed 9-colour rotogravure printed pouches, FSSAI & HACCP food-grade compliant.',
          domain: 'flexible_packaging',
          tags: ['rotogravure', 'printed', 'food-grade', 'pouches', 'stand-up', 'fssai'],
          min_order: '15000 units',
          minOrderParsed: { value: 15000, unit: 'units', period: 'order' },
          price_inr_per_unit: [2.5, 3.7],
          regions_served: ['Madhya Pradesh', 'Gujarat', 'Maharashtra', 'Pan India'],
        },
      ],
      needs: [
        {
          id: 'c011-n1',
          title: 'Part-truckload freight out of Pithampur',
          description: 'Daily PTL freight across MP and Maharashtra.',
          domain: 'logistics_freight',
          tags: ['freight', 'ptl', 'logistics'],
          quantity: '6 tonnes per month',
          quantityParsed: { value: 6, unit: 'tonnes', period: 'month' },
          delivery_region: 'Madhya Pradesh',
        },
      ],
      verification: {
        status: 'verified_demo_registry',
        syntheticRegId: 'DEMO-REG-MP-2011',
        responseRatePct: 89,
        avgResponseHours: 4,
        profileReviewsCount: 11,
        avgRating: 4.7,
        evidenceNote: 'Fictional demo company · Simulated FSSAI & HACCP registry verified.',
      },
    },
    {
      id: 'c012',
      name: 'Bhojpur FlexiPrint',
      industry: 'Packaging',
      city: 'Indore',
      state: 'Madhya Pradesh',
      employees: 52,
      years_active: 7,
      certifications: ['FSSAI'],
      roles: ['seller'],
      paymentTerms: '50% advance, 50% against dispatch',
      leadTimeDays: 8,
      offers: [
        {
          id: 'c012-o1',
          title: 'Printed pillow & zipper pouches for snacks',
          description: 'Food-grade printed laminated pouches tailored for regional namkeen makers in MP.',
          domain: 'flexible_packaging',
          tags: ['printed', 'pouches', 'snacks', 'food-grade', 'namkeen'],
          min_order: '10000 units',
          minOrderParsed: { value: 10000, unit: 'units', period: 'order' },
          price_inr_per_unit: [2.7, 3.9],
          regions_served: ['Madhya Pradesh', 'Chhattisgarh'],
        },
      ],
      needs: [],
      verification: {
        status: 'unverified',
        responseRatePct: 76,
        avgResponseHours: 11,
        profileReviewsCount: 3,
        avgRating: 4.1,
        evidenceNote: 'Fictional demo company · Self-declared FSSAI number; registry check pending.',
      },
    },
    {
      id: 'c013',
      name: 'Western Crest Packaging',
      industry: 'Packaging',
      city: 'Ahmedabad',
      state: 'Gujarat',
      employees: 210,
      years_active: 17,
      certifications: ['FSSAI', 'ISO 9001', 'BRCGS'],
      roles: ['seller', 'buyer'],
      paymentTerms: '30 days net',
      leadTimeDays: 12,
      offers: [
        {
          id: 'c013-o1',
          title: 'BRCGS & FSSAI certified printed snack pouches',
          description: 'Export-grade printed flexible pouches delivered across Pan India.',
          domain: 'flexible_packaging',
          tags: ['printed', 'pouches', 'snack', 'food-grade', 'fssai'],
          min_order: '20000 units',
          minOrderParsed: { value: 20000, unit: 'units', period: 'order' },
          price_inr_per_unit: [3.1, 4.4],
          regions_served: ['Gujarat', 'Maharashtra', 'Madhya Pradesh', 'Rajasthan', 'Pan India'],
        },
      ],
      needs: [
        {
          id: 'c013-n1',
          title: 'BOPP and CPP films',
          description: '10 tonnes/month film procurement.',
          domain: 'bopp_pet_films',
          tags: ['bopp', 'cpp', 'films'],
          quantity: '10 tonnes per month',
          quantityParsed: { value: 10, unit: 'tonnes', period: 'month' },
          delivery_region: 'Gujarat',
        },
      ],
      verification: {
        status: 'verified_demo_registry',
        syntheticRegId: 'DEMO-REG-GJ-2013',
        responseRatePct: 92,
        avgResponseHours: 4,
        profileReviewsCount: 16,
        avgRating: 4.8,
        evidenceNote: 'Fictional demo company · Simulated BRCGS & FSSAI registry check passed.',
      },
    },

    // Explicit Hard-Constraint EXCLUDED Packaging Suppliers (to demonstrate 100% hard filtering)
    {
      id: 'c014',
      name: 'Gwalior Industrial Laminates',
      industry: 'Packaging',
      city: 'Gwalior',
      state: 'Madhya Pradesh',
      employees: 48,
      years_active: 10,
      certifications: ['ISO 9001'], // FAILS FSSAI hard constraint!
      roles: ['seller'],
      offers: [
        {
          id: 'c014-o1',
          title: 'Printed industrial & detergent pouches',
          description: 'Printed laminate pouches in MP. Non-food industrial grade only (no FSSAI).',
          domain: 'flexible_packaging',
          tags: ['printed', 'pouches', 'laminate'],
          min_order: '10000 units',
          minOrderParsed: { value: 10000, unit: 'units', period: 'order' },
          price_inr_per_unit: [2.1, 3.2],
          regions_served: ['Madhya Pradesh', 'Uttar Pradesh'],
        },
      ],
      needs: [],
      verification: {
        status: 'verified_demo_registry',
        syntheticRegId: 'DEMO-REG-MP-2014',
        responseRatePct: 84,
        avgResponseHours: 8,
        profileReviewsCount: 5,
        avgRating: 4.2,
        evidenceNote: 'Fictional demo company · Verified non-food packaging plant (lacks FSSAI).',
      },
    },
    {
      id: 'c015',
      name: 'Sagar MegaPack Corp',
      industry: 'Packaging',
      city: 'Indore',
      state: 'Madhya Pradesh',
      employees: 290,
      years_active: 20,
      certifications: ['FSSAI', 'ISO 9001'],
      roles: ['seller'],
      offers: [
        {
          id: 'c015-o1',
          title: 'High-volume printed snack pouches',
          description: 'Ultra-high-speed rotogravure line for enterprise FMCG brands.',
          domain: 'flexible_packaging',
          tags: ['printed', 'pouches', 'snack', 'food-grade', 'fssai'],
          min_order: '100000 units', // FAILS MOQ 100k > 20k!
          minOrderParsed: { value: 100000, unit: 'units', period: 'order' },
          price_inr_per_unit: [2.0, 3.1],
          regions_served: ['Madhya Pradesh', 'Pan India'],
        },
      ],
      needs: [],
      verification: {
        status: 'verified_demo_registry',
        syntheticRegId: 'DEMO-REG-MP-2015',
        responseRatePct: 88,
        avgResponseHours: 6,
        profileReviewsCount: 12,
        avgRating: 4.5,
        evidenceNote: 'Fictional demo company · Enterprise MOQ 100,000 units.',
      },
    },
    {
      id: 'c016',
      name: 'Bengal Delta Pouches',
      industry: 'Packaging',
      city: 'Kolkata',
      state: 'West Bengal',
      employees: 85,
      years_active: 12,
      certifications: ['FSSAI', 'ISO 9001'],
      roles: ['seller'],
      offers: [
        {
          id: 'c016-o1',
          title: 'Food-grade printed pouches',
          description: 'FSSAI compliant printed pouches serving Eastern India.',
          domain: 'flexible_packaging',
          tags: ['food-grade', 'printed', 'pouches', 'fssai'],
          min_order: '10000 units',
          minOrderParsed: { value: 10000, unit: 'units', period: 'order' },
          price_inr_per_unit: [2.6, 3.8],
          regions_served: ['West Bengal', 'Bihar', 'Odisha'], // FAILS Delivery Region (MP not served)!
        },
      ],
      needs: [],
      verification: {
        status: 'verified_demo_registry',
        syntheticRegId: 'DEMO-REG-WB-2016',
        responseRatePct: 82,
        avgResponseHours: 9,
        profileReviewsCount: 6,
        avgRating: 4.3,
        evidenceNote: 'Fictional demo company · Regional East India service footprint only.',
      },
    },

    // Additional Reverse Opportunity companies needing Contract Snack Manufacturing in MP / Maharashtra
    {
      id: 'c017',
      name: 'Indori Tadka D2C',
      industry: 'Food and beverage (D2C brand)',
      city: 'Indore',
      state: 'Madhya Pradesh',
      employees: 16,
      years_active: 3,
      certifications: ['FSSAI'],
      roles: ['buyer', 'collaborator'],
      offers: [
        {
          id: 'c017-o1',
          title: 'D2C regional snack brand (45k monthly orders)',
          description: 'Fast-growing Indore namkeen & sev brand open to co-branded retail combos.',
          domain: 'd2c_brand_collab',
          tags: ['d2c', 'snack', 'namkeen', 'co-branded'],
          regions_served: ['Madhya Pradesh', 'Maharashtra', 'Pan India'],
        },
      ],
      needs: [
        {
          id: 'c017-n1',
          title: 'Contract manufacturing of fried namkeen & sev',
          description: 'Need an FSSAI-certified fried snack line for 3 tonnes/month in MP.',
          domain: 'contract_manufacturing_food',
          tags: ['contract', 'manufacturing', 'namkeen', 'fried', 'snacks', 'fssai'],
          quantity: '3 tonnes per month',
          quantityParsed: { value: 3, unit: 'tonnes', period: 'month' },
          required_certifications: ['FSSAI'],
          delivery_region: 'Madhya Pradesh',
        },
      ],
      verification: {
        status: 'verified_demo_registry',
        syntheticRegId: 'DEMO-REG-MP-2017',
        responseRatePct: 93,
        avgResponseHours: 4,
        profileReviewsCount: 6,
        avgRating: 4.7,
        evidenceNote: 'Fictional demo company · Simulated D2C FSSAI brand registration verified.',
      },
    },
    {
      id: 'c018',
      name: 'Vidarbha Munchies',
      industry: 'Food and beverage (D2C brand)',
      city: 'Nagpur',
      state: 'Maharashtra',
      employees: 22,
      years_active: 4,
      certifications: ['FSSAI'],
      roles: ['buyer', 'collaborator'],
      offers: [
        {
          id: 'c018-o1',
          title: 'Retail snack distribution across Vidarbha',
          description: 'Regional snack label with 900 retail touchpoints.',
          domain: 'd2c_brand_collab',
          tags: ['snack', 'retail', 'co-branded'],
          regions_served: ['Maharashtra', 'Madhya Pradesh'],
        },
      ],
      needs: [
        {
          id: 'c018-n1',
          title: 'Third-party fried snack & namkeen production',
          description: 'Require 2.5 tonnes per month contract manufacturing of traditional fried snacks.',
          domain: 'contract_manufacturing_food',
          tags: ['contract', 'manufacturing', 'fried', 'snacks', 'namkeen'],
          quantity: '2.5 tonnes per month',
          quantityParsed: { value: 2.5, unit: 'tonnes', period: 'month' },
          required_certifications: ['FSSAI'],
          delivery_region: 'Maharashtra',
        },
      ],
      verification: {
        status: 'verified_demo_registry',
        syntheticRegId: 'DEMO-REG-MH-2018',
        responseRatePct: 87,
        avgResponseHours: 6,
        profileReviewsCount: 5,
        avgRating: 4.4,
        evidenceNote: 'Fictional demo company · Simulated FSSAI brand record verified.',
      },
    },
    {
      id: 'c019',
      name: 'Chhattisgarh Agro Retail',
      industry: 'FMCG distribution',
      city: 'Raipur',
      state: 'Chhattisgarh',
      employees: 42,
      years_active: 11,
      certifications: ['FSSAI'],
      roles: ['buyer', 'seller', 'collaborator'],
      offers: [
        {
          id: 'c019-o1',
          title: 'FMCG distribution across Chhattisgarh (2,200 outlets)',
          description: 'General trade snack & grocery distributor.',
          domain: 'fmcg_distribution',
          tags: ['fmcg', 'distribution', 'retail', 'outlets'],
          regions_served: ['Chhattisgarh', 'Madhya Pradesh'],
        },
      ],
      needs: [
        {
          id: 'c019-n1',
          title: 'Private-label namkeen contract manufacturing',
          description: 'Need 4 tonnes/month of FSSAI-compliant fried namkeen packed under our house label.',
          domain: 'contract_manufacturing_food',
          tags: ['contract', 'manufacturing', 'namkeen', 'snacks', 'fssai'],
          quantity: '4 tonnes per month',
          quantityParsed: { value: 4, unit: 'tonnes', period: 'month' },
          required_certifications: ['FSSAI'],
          delivery_region: 'Chhattisgarh',
        },
      ],
      verification: {
        status: 'verified_demo_registry',
        syntheticRegId: 'DEMO-REG-CG-2019',
        responseRatePct: 90,
        avgResponseHours: 5,
        profileReviewsCount: 8,
        avgRating: 4.5,
        evidenceNote: 'Fictional demo company · Simulated distributor record verified.',
      },
    },
    // Two-sided match partner for Sharma Foods: supplies food-grade printed pouches AND needs snack contract capacity!
    {
      id: 'c020',
      name: 'Sanchi Pack & Foods Co.',
      industry: 'Packaging',
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      employees: 88,
      years_active: 12,
      certifications: ['FSSAI', 'ISO 9001'],
      roles: ['buyer', 'seller', 'collaborator'],
      paymentTerms: '30 days net',
      leadTimeDays: 5,
      offers: [
        {
          id: 'c020-o1',
          title: 'Food-grade printed pouches & roll laminates',
          description: 'FSSAI-certified food-grade printed pouches for snack & namkeen lines in Bhopal & MP.',
          domain: 'flexible_packaging',
          tags: ['food-grade', 'printed', 'pouches', 'laminates', 'namkeen', 'fssai'],
          min_order: '10000 units',
          minOrderParsed: { value: 10000, unit: 'units', period: 'order' },
          price_inr_per_unit: [2.7, 3.9],
          regions_served: ['Madhya Pradesh', 'Maharashtra'],
        },
      ],
      needs: [
        {
          id: 'c020-n1',
          title: 'Contract manufacturing of fried snacks for retail arm',
          description: 'Our sister retail label needs 1.5 tonnes/month FSSAI namkeen contract manufacturing in MP.',
          domain: 'contract_manufacturing_food',
          tags: ['contract', 'manufacturing', 'fried', 'snacks', 'namkeen', 'fssai'],
          quantity: '1.5 tonnes per month',
          quantityParsed: { value: 1.5, unit: 'tonnes', period: 'month' },
          required_certifications: ['FSSAI'],
          delivery_region: 'Madhya Pradesh',
        },
      ],
      verification: {
        status: 'verified_demo_registry',
        syntheticRegId: 'DEMO-REG-MP-2020',
        responseRatePct: 95,
        avgResponseHours: 2,
        profileReviewsCount: 15,
        avgRating: 4.9,
        evidenceNote: 'Fictional demo company · Simulated Bhopal dual-capability registry verified.',
      },
    },
    {
      id: 'c021',
      name: 'PackPro Industries',
      industry: 'Packaging',
      city: 'Indore',
      state: 'Madhya Pradesh',
      employees: 140,
      years_active: 13,
      certifications: ['FSSAI', 'ISO 9001', 'ISO 22000'],
      roles: ['seller', 'buyer', 'collaborator'],
      paymentTerms: '30 days net',
      leadTimeDays: 7,
      offers: [
        {
          id: 'c021-o1',
          title: 'Food-grade printed barrier pouches',
          description: 'FSSAI & ISO 22000 certified printed laminated pouches with nitrogen-barrier film for snacks and namkeen across MP.',
          domain: 'flexible_packaging',
          tags: ['food-grade', 'printed', 'pouches', 'barrier', 'snacks', 'namkeen', 'fssai'],
          min_order: '10000 units',
          minOrderParsed: { value: 10000, unit: 'units', period: 'order' },
          price_inr_per_unit: [2.65, 3.85],
          regions_served: ['Madhya Pradesh', 'Maharashtra', 'Gujarat', 'Chhattisgarh'],
        },
      ],
      needs: [
        {
          id: 'c021-n1',
          title: 'BOPP and PET packaging films',
          description: 'Sourcing 6 tonnes/month of BOPP film rolls.',
          domain: 'bopp_pet_films',
          tags: ['bopp', 'pet', 'films'],
          quantity: '6 tonnes per month',
          quantityParsed: { value: 6, unit: 'tonnes', period: 'month' },
          delivery_region: 'Madhya Pradesh',
        },
      ],
      verification: {
        status: 'verified_demo_registry',
        syntheticRegId: 'DEMO-REG-MP-2021',
        responseRatePct: 93,
        avgResponseHours: 3,
        profileReviewsCount: 13,
        avgRating: 4.7,
        evidenceNote: 'Fictional demo company · Simulated Indore packaging & FSSAI verification.',
      },
    },
  ];

  return curated.map((c) => ({ ...c, dataSource: 'synthetic_seed' as const }));
}

function generateRemainingSyntheticCompanies(startIdx: number, targetTotal: number): Company[] {
  const generated: Company[] = [];
  const usedNames = new Set<string>();

  for (let idx = startIdx; idx <= targetTotal; idx++) {
    const id = `c${String(idx).padStart(3, '0')}`;
    const arch = ARCHETYPES[(idx * 7 + 3) % ARCHETYPES.length];
    const loc = CITIES[(idx * 5 + 2) % CITIES.length];

    const prefix = PREFIXES[(idx * 3 + 1) % PREFIXES.length];
    const suffixList = SUFFIXES[arch.industry] || ['Enterprises', 'Industries'];
    const suffix = suffixList[idx % suffixList.length];
    let name = `${prefix} ${suffix}`;
    if (usedNames.has(name)) name = `${prefix} ${loc.city} ${suffix}`;
    usedNames.add(name);

    const certs = arch.certsPool[idx % arch.certsPool.length];
    const employees = 12 + ((idx * 19) % 310);
    const yearsActive = 2 + ((idx * 3) % 24);
    const isVerified = certs.length > 0 && idx % 5 !== 0;

    const offerTitle = arch.offerTitles[idx % arch.offerTitles.length];
    const offerDesc = arch.offerDescs[idx % arch.offerDescs.length];
    const minOrder = arch.minOrderOptions[idx % arch.minOrderOptions.length];
    const regionsServed =
      idx % 6 === 0
        ? ['Pan India']
        : loc.regionCluster;

    const unitPrice = arch.unitPriceBands
      ? arch.unitPriceBands[idx % arch.unitPriceBands.length]
      : undefined;

    const needTitle = arch.needTitles[idx % arch.needTitles.length];
    const needDesc = arch.needDescs[idx % arch.needDescs.length];
    const needQty = arch.needQtyOptions[idx % arch.needQtyOptions.length];
    const unitBudget = arch.unitBudgetBands
      ? arch.unitBudgetBands[idx % arch.unitBudgetBands.length]
      : undefined;

    const offer: OfferItem = {
      id: `${id}-o1`,
      title: offerTitle,
      description: offerDesc,
      domain: arch.offerDomain,
      tags: extractTags(`${offerTitle} ${offerDesc} ${arch.industry}`),
      min_order: minOrder,
      minOrderParsed: parseQuantityString(minOrder),
      maxCapacityMonthly:
        arch.offerDomain === 'contract_manufacturing_food'
          ? { value: 6 + (idx % 6), unit: 'tonnes', period: 'month' }
          : undefined,
      price_inr_per_unit: unitPrice,
      price_inr_per_vehicle_per_month:
        arch.offerDomain === 'fleet_saas' ? [650, 1050] : undefined,
      regions_served: regionsServed,
    };

    const need: NeedItem = {
      id: `${id}-n1`,
      title: needTitle,
      description: needDesc,
      domain: arch.needDomain,
      tags: extractTags(`${needTitle} ${needDesc}`),
      quantity: needQty,
      quantityParsed: parseQuantityString(needQty),
      budget_inr_per_unit: unitBudget,
      budget_inr_per_month:
        arch.needDomain === 'fleet_saas' ? [35000, 80000] : undefined,
      required_certifications:
        arch.needDomain === 'flexible_packaging' || arch.needDomain === 'contract_manufacturing_food'
          ? ['FSSAI']
          : undefined,
      delivery_region: loc.state,
    };

    const status: VerificationStatus = isVerified ? 'verified_demo_registry' : 'unverified';

    generated.push({
      id,
      name,
      industry: arch.industry,
      city: loc.city,
      state: loc.state,
      employees,
      years_active: yearsActive,
      certifications: certs,
      roles: arch.roles,
      offers: [offer],
      needs: [need],
      dataSource: 'synthetic_seed',
      paymentTerms: idx % 2 === 0 ? '30 days net' : '40% advance, 60% on dispatch',
      leadTimeDays: 5 + (idx % 10),
      verification: {
        status,
        syntheticRegId: isVerified
          ? `DEMO-REG-${loc.state.slice(0, 2).toUpperCase()}-${3000 + idx}`
          : undefined,
        responseRatePct: isVerified ? 82 + (idx % 16) : 58 + (idx % 20),
        avgResponseHours: isVerified ? 3 + (idx % 9) : 16 + (idx % 22),
        profileReviewsCount: isVerified ? 4 + (idx % 14) : idx % 3,
        avgRating: isVerified ? Number((4.1 + (idx % 8) * 0.1).toFixed(1)) : 3.6,
        evidenceNote: isVerified
          ? 'Fictional synthetic company · Simulated registry format verified for demo.'
          : 'Fictional synthetic company · Unverified self-reported profile.',
      },
    });
  }

  return generated;
}

let cachedSeedCompanies: Company[] | null = null;

export function getSeededCompanies(): Company[] {
  if (cachedSeedCompanies) return cachedSeedCompanies;
  const starter = (starterRaw as RawStarterCompany[]).map((c, idx) =>
    hydrateStarterCompany(c, idx)
  );
  const curated = buildCuratedSyntheticCompanies();
  const rest = generateRemainingSyntheticCompanies(22, 120);
  cachedSeedCompanies = [...starter, ...curated, ...rest];
  return cachedSeedCompanies;
}

export const SHARMA_FOODS_ID = 'c001';
