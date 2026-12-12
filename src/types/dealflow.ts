export type CompanyRole = 'buyer' | 'seller' | 'collaborator';

export type CapabilityDomain =
  | 'flexible_packaging'
  | 'corrugated_packaging'
  | 'contract_manufacturing_food'
  | 'bopp_pet_films'
  | 'logistics_freight'
  | 'cold_chain_logistics'
  | 'fleet_saas'
  | 'fmcg_distribution'
  | 'industrial_solar'
  | 'food_ingredients_spices'
  | 'food_testing_compliance'
  | 'd2c_brand_collab'
  | 'industrial_automation'
  | 'warehouse_fulfillment'
  | 'b2b_it_reseller';

export interface QuantitySpec {
  value: number;
  unit: 'units' | 'kg' | 'tonnes' | 'vehicles' | 'kw' | 'skus' | 'outlets';
  period?: 'month' | 'order' | 'one_time';
}

export interface OfferItem {
  id: string;
  title: string;
  description: string;
  domain: CapabilityDomain;
  tags: string[];
  min_order?: string;
  minOrderParsed?: QuantitySpec;
  maxCapacityMonthly?: QuantitySpec;
  price_inr_per_unit?: [number, number];
  price_inr_per_vehicle_per_month?: [number, number];
  price_inr_per_month?: [number, number];
  price_inr_total?: [number, number];
  regions_served: string[];
}

export interface NeedItem {
  id: string;
  title: string;
  description: string;
  domain: CapabilityDomain;
  tags: string[];
  quantity?: string;
  quantityParsed?: QuantitySpec;
  budget_inr_per_unit?: [number, number];
  budget_inr_per_month?: [number, number];
  budget_inr?: [number, number];
  required_certifications?: string[];
  delivery_region?: string;
}

export type VerificationStatus =
  | 'verified_demo_registry'
  | 'unverified'
  | 'user_declared';

export type DataSourceOrigin =
  | 'hacknova_starter'
  | 'synthetic_seed'
  | 'user_created';

export interface CompanyVerification {
  status: VerificationStatus;
  /** Illustrative synthetic GSTIN format — never a real GSTIN */
  syntheticRegId?: string;
  responseRatePct: number;
  avgResponseHours: number;
  profileReviewsCount: number;
  avgRating: number;
  evidenceNote: string;
}

export type FieldSourceLabel =
  | 'Added by you'
  | 'Extracted from your description'
  | 'Imported'
  | 'Manually edited';

export interface CompanyFieldSources {
  overview?: FieldSourceLabel;
  offers?: FieldSourceLabel;
  needs?: FieldSourceLabel;
  commercial?: FieldSourceLabel;
  certifications?: FieldSourceLabel;
  regions?: FieldSourceLabel;
}

export interface DemoUserAccount {
  id: string;
  fullName: string;
  email: string;
  password: string;
  companyId: string;
  createdAt: string;
  isDemoAccount: true;
}

export interface CompanyCoordinates {
  lat: number;
  lng: number;
  precision: 'exact' | 'city_approximate';
}

export interface Company {
  id: string;
  name: string;
  industry: string;
  city: string;
  state: string;
  country?: string;
  coordinates?: CompanyCoordinates;
  description?: string;
  employees: number;
  years_active: number;
  certifications: string[];
  roles: CompanyRole[];
  offers: OfferItem[];
  needs: NeedItem[];
  dataSource: DataSourceOrigin;
  verification: CompanyVerification;
  paymentTerms?: string;
  leadTimeDays?: number;
  lastUpdated?: string;
  fieldSources?: CompanyFieldSources;
}

export interface ConstraintCheck {
  name: 'Delivery Region' | 'Certifications' | 'Minimum Order Quantity' | 'Budget Range' | 'Capacity Fit';
  passed: boolean;
  isHardConstraint: boolean;
  required: string;
  actual: string;
  detail: string;
}

export interface MatchScoreBreakdown {
  capabilityFit: number; // max 45
  twoSidedSymmetry: number; // max 20
  commercialCompatibility: number; // max 15
  trustSignal: number; // max 10
  regionalProximity: number; // max 10
}

export type MatchDirection = 'forward' | 'reverse' | 'two_sided';

export interface MatchResult {
  id: string;
  targetCompany: Company;
  direction: MatchDirection;
  qualified: boolean;
  score: number; // 0-100
  breakdown: MatchScoreBreakdown;
  matchedNeed?: NeedItem;
  matchedOffer?: OfferItem;
  reverseMatchedNeed?: NeedItem;
  reverseMatchedOffer?: OfferItem;
  constraints: ConstraintCheck[];
  reasons: string[];
  excludedReasons: string[];
  trustScore: number;
  readinessScore: number;
  estimatedMonthlyValueInr: number;
  illustrativeAnnualValueInr: number;
}

export interface MatchFilters {
  industry: string;
  state: string;
  companySize: 'all' | 'micro' | 'small' | 'medium' | 'enterprise';
  certification: string;
  maxUnitBudgetInr: number | null;
  onlyVerifiedSignals: boolean;
  includeTwoSidedOnly: boolean;
  roleFilter: 'all' | CompanyRole;
  searchQuery: string;
}

export interface ParsedIntakeResult {
  rawText: string;
  companyName?: string;
  city?: string;
  state?: string;
  industry?: string;
  roles: CompanyRole[];
  extractedNeeds: NeedItem[];
  extractedOffers: OfferItem[];
  extractedFieldsCount: number;
  confidencePct: number;
  parserNotes: string[];
  usedAiFallback: boolean;
}

export type DealStage = 'Requested' | 'Accepted' | 'In Discussion' | 'Closed' | 'Declined';

export interface RFQDocument {
  rfqNumber: string;
  issuedAt: string;
  buyerName: string;
  supplierName: string;
  itemTitle: string;
  quantity: string;
  deliveryRegion: string;
  requiredCertifications: string[];
  targetUnitPriceInr: string;
  paymentTerms: string;
  deliverySchedule: string;
  notes: string;
}

export interface ConnectionRequest {
  id: string;
  fromCompanyId: string;
  fromCompanyName: string;
  toCompanyId: string;
  toCompanyName: string;
  direction: MatchDirection;
  matchScore: number;
  matchReasons: string[];
  matchedPairSummary: string;
  subject: string;
  introMessage: string;
  status: DealStage;
  estimatedMonthlyValueInr: number;
  rfq?: RFQDocument;
  responseNote?: string;
  createdAt: string;
  updatedAt: string;
  timeline: {
    at: string;
    actor: string;
    event: string;
  }[];
}

export interface SuccessMetricsReport {
  totalCompanies: number;
  starterCompaniesCount: number;
  syntheticCompaniesCount: number;
  constraintAccuracyPct: number;
  hardConstraintViolationsReturned: number;
  precisionAt5Pct: number;
  benchmarkQueriesEvaluated: number;
  avgIntakeAccuracyPct: number;
  timeToFirstQualifiedMatchMs: number;
  sharmaPouchQualifiedCount: number;
  sharmaPouchExcludedCount: number;
  sharmaReverseQualifiedCount: number;
}
