import { CompanyRole, NeedItem, OfferItem, ParsedIntakeResult } from '../types/dealflow';
import {
  ALL_CERTIFICATIONS,
  CITY_TO_STATE,
  INDIAN_STATES,
  STATE_ABBREVIATIONS,
  extractTags,
  inferDomain,
  parseQuantityString,
} from './domainTaxonomy';

/**
 * Deterministic Natural-Language Intake Parser (with safe client-side fallback).
 * Converts free-text B2B descriptions into structured Needs, Offers, Hard Constraints,
 * Commercial Terms, and Company Roles without exposing any API keys on the client.
 */
export function parseNaturalLanguageIntake(rawText: string): ParsedIntakeResult {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const parserNotes: string[] = [];

  // 1. Extract Company Name if stated
  let companyName: string | undefined;
  const nameMatch = text.match(
    /(?:we are|company(?: name)?(?:\s+is)?|this is|from|for)\s+([A-Z][A-Za-z0-9&.\- ]{2,36}?)(?=\s*(?:,|\.|in\s+|based|a\s+snack|a\s+manufacturer|looking|that\s+needs|needs|offers))/i
  );
  if (nameMatch?.[1]) {
    companyName = nameMatch[1].trim();
    parserNotes.push(`Detected organization name "${companyName}"`);
  }

  // 2. Extract City & State
  let city: string | undefined;
  let state: string | undefined;

  for (const [cityKey, mappedState] of Object.entries(CITY_TO_STATE)) {
    const regex = new RegExp(`\\b${cityKey}\\b`, 'i');
    if (regex.test(lower)) {
      city = cityKey.replace(/\b\w/g, (c) => c.toUpperCase());
      state = mappedState;
      break;
    }
  }

  if (!state) {
    for (const st of INDIAN_STATES) {
      if (lower.includes(st.toLowerCase())) {
        state = st;
        break;
      }
    }
  }
  if (!state) {
    for (const [abbr, full] of Object.entries(STATE_ABBREVIATIONS)) {
      if (new RegExp(`\\b${abbr}\\b`, 'i').test(lower)) {
        state = full;
        break;
      }
    }
  }
  if (city || state) {
    parserNotes.push(`Resolved HQ geography: ${[city, state].filter(Boolean).join(', ')}`);
  }

  // 3. Extract Certifications
  const detectedCerts: string[] = [];
  for (const cert of ALL_CERTIFICATIONS) {
    const pattern = cert.toLowerCase().replace(/\s+/g, '\\s*');
    if (new RegExp(`\\b${pattern}\\b`, 'i').test(lower)) {
      detectedCerts.push(cert);
    }
  }
  if (/food[- ]?(?:grade|safe|contact)/i.test(lower) && !detectedCerts.includes('FSSAI')) {
    detectedCerts.push('FSSAI');
    parserNotes.push('Mapped "food-grade / food-safe" requirement to FSSAI compliance');
  }

  // 4. Split sentences/clauses into Need vs Offer segments (preserve decimals like 2.5 or 4.0)
  const clauses = text
    .split(/(?:(?<!\d)\.(?!\d)|\n|;\s*|\band\s+we\s+(?:also\s+)?)/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const needClauses: string[] = [];
  const offerClauses: string[] = [];

  for (const clause of clauses) {
    const cl = clause.toLowerCase();
    const looksLikeOffer =
      /\b(offer|offers|offering|spare\s+(?:production\s+)?capacity|we\s+manufacture|we\s+supply|we\s+provide|contract\s+manufacturing\s+(?:capacity|line|for\s+others)|sell\s+(?:spare|excess)|available\s+capacity|can\s+produce)\b/i.test(
        cl
      ) && !/\b(need\s+a?\s*contract\s+manufacturer|looking\s+for\s+a?\s*contract)\b/i.test(cl);

    const looksLikeNeed =
      /\b(need|needs|needing|require|requires|looking\s+for|seeking|procure|source|want\s+to\s+buy|monthly\s+requirement)\b/i.test(
        cl
      );

    if (looksLikeOffer && !looksLikeNeed) {
      offerClauses.push(clause);
    } else if (looksLikeNeed && !looksLikeOffer) {
      needClauses.push(clause);
    } else if (looksLikeOffer && looksLikeNeed) {
      // Split on offer keyword
      const idx = cl.search(/\b(also\s+offer|we\s+offer|spare\s+(?:production\s+)?capacity|offering)\b/i);
      if (idx > 10) {
        needClauses.push(clause.slice(0, idx).trim());
        offerClauses.push(clause.slice(idx).trim());
      } else {
        needClauses.push(clause);
      }
    } else if (offerClauses.length > 0 && /min(?:imum)?\s*order|moq|capacity|tonnes|kg/i.test(cl)) {
      offerClauses[offerClauses.length - 1] += `. ${clause}`;
    } else if (needClauses.length > 0 && !/^(?:we\s+are|this\s+is|my\s+company)\b/i.test(cl)) {
      needClauses[needClauses.length - 1] += `. ${clause}`;
    } else if (
      needClauses.length === 0 &&
      offerClauses.length === 0 &&
      !/^(?:we\s+are|this\s+is|my\s+company)\b/i.test(cl)
    ) {
      needClauses.push(clause);
    }
  }

  if (needClauses.length === 0 && offerClauses.length === 0 && clauses.length > 0) {
    needClauses.push(clauses[clauses.length - 1]);
  }

  // 5. Extract Quantity, Budget, and Delivery Region per clause
  const extractQuantityFromText = (segment: string): string | undefined => {
    const m = segment.match(
      /(\d+(?:,\d+)*(?:\.\d+)?\s*(?:k|thousand|lakh|lakhs)?\s*(?:units|pcs|pieces|pouches|boxes|kg|tonnes|tons|mt|vehicles|kw)(?:\s*(?:per|\/|a)\s*(?:month|mo))?)/i
    );
    return m?.[1]?.replace(/\s+/g, ' ').trim();
  };

  const extractBudgetPerUnit = (segment: string): [number, number] | undefined => {
    const range = segment.match(
      /(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d+)?)\s*(?:to|-|–)\s*(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d+)?)\s*(?:per\s*unit|\/\s*unit|per\s*pouch|per\s*piece)?/i
    );
    if (range) {
      const a = parseFloat(range[1]);
      const b = parseFloat(range[2]);
      if (a <= 500 && b <= 500 && b >= a) return [a, b];
    }
    const maxOnly = segment.match(/(?:under|below|max(?:imum)?|budget\s*(?:of)?)\s*(?:rs\.?|inr|₹)\s*(\d+(?:\.\d+)?)/i);
    if (maxOnly) {
      const cap = parseFloat(maxOnly[1]);
      if (cap <= 500) return [Number((cap * 0.65).toFixed(1)), cap];
    }
    return undefined;
  };

  const extractDeliveryRegion = (segment: string): string | undefined => {
    const segLower = segment.toLowerCase();
    const deliveryMatch = segment.match(
      /(?:deliver(?:y|ed)?\s+(?:across|in|to)|regions?\s*(?:served)?[:\s]+|covering)\s+([A-Za-z ,&]+?)(?=(?:,|\.|with|and\s+|budget|fssai|iso|$))/i
    );
    const candidate = deliveryMatch?.[1]?.trim() || segment;
    for (const st of INDIAN_STATES) {
      if (candidate.toLowerCase().includes(st.toLowerCase()) || segLower.includes(st.toLowerCase())) {
        return st;
      }
    }
    for (const [abbr, full] of Object.entries(STATE_ABBREVIATIONS)) {
      if (new RegExp(`\\b${abbr}\\b`, 'i').test(candidate)) {
        return full;
      }
    }
    return state;
  };

  const extractedNeeds: NeedItem[] = needClauses.map((clause, i) => {
    const domain = inferDomain(clause);
    const qtyStr = extractQuantityFromText(clause);
    const budgetUnit = extractBudgetPerUnit(clause);
    const deliveryRegion = extractDeliveryRegion(clause) || 'Madhya Pradesh';
    const reqCerts = detectedCerts.filter((c) => {
      if (domain === 'flexible_packaging' || domain === 'contract_manufacturing_food') return true;
      return clause.toLowerCase().includes(c.toLowerCase());
    });

    let title = clause.replace(/^(?:we\s+)?(?:need|require|are\s+looking\s+for|seeking)\s+(?:a\s+supplier\s+of\s+)?/i, '').trim();
    if (title.length > 56) {
      title =
        domain === 'flexible_packaging'
          ? 'Food-grade printed pouches'
          : domain === 'contract_manufacturing_food'
          ? 'Contract manufacturing requirement'
          : title.slice(0, 52) + '...';
    }

    return {
      id: `intake-need-${i + 1}`,
      title: title.charAt(0).toUpperCase() + title.slice(1),
      description: clause,
      domain,
      tags: extractTags(clause),
      quantity: qtyStr,
      quantityParsed: parseQuantityString(qtyStr),
      budget_inr_per_unit: budgetUnit ?? (domain === 'flexible_packaging' ? [2.5, 4.0] : undefined),
      required_certifications: reqCerts.length > 0 ? reqCerts : undefined,
      delivery_region: deliveryRegion,
    };
  });

  const extractedOffers: OfferItem[] = offerClauses.map((clause, i) => {
    const domain = inferDomain(clause);
    const qtyStr = extractQuantityFromText(clause);
    const moqMatch = clause.match(/min(?:imum)?\s*order(?:\s*quantity)?\s*(?:of|:)?\s*(\d+(?:,\d+)*(?:\.\d+)?\s*(?:units|kg|tonnes|tons|k)?)/i);
    const minOrder = moqMatch?.[1]?.trim() || (domain === 'contract_manufacturing_food' ? '500 kg' : '1000 units');

    const regionList: string[] = [];
    for (const st of INDIAN_STATES) {
      if (clause.toLowerCase().includes(st.toLowerCase())) regionList.push(st);
    }
    if (regionList.length === 0 && state) regionList.push(state);
    if (regionList.length === 0) regionList.push('Madhya Pradesh');

    const title =
      domain === 'contract_manufacturing_food'
        ? 'Contract manufacturing of namkeen and snacks'
        : clause.slice(0, 52);

    return {
      id: `intake-offer-${i + 1}`,
      title,
      description: clause,
      domain,
      tags: extractTags(clause),
      min_order: minOrder,
      minOrderParsed: parseQuantityString(minOrder),
      maxCapacityMonthly: parseQuantityString(qtyStr),
      regions_served: regionList,
    };
  });

  const roles: CompanyRole[] = [];
  if (extractedNeeds.length > 0) roles.push('buyer');
  if (extractedOffers.length > 0) roles.push('seller');
  if (
    roles.length >= 2 ||
    /\b(partner|collaborat|co-brand|distributor|reseller|joint)\b/i.test(lower)
  ) {
    roles.push('collaborator');
  }
  if (roles.length === 0) roles.push('buyer');

  // Infer industry
  let industry = 'Food processing';
  if (/\b(packaging|pouch|laminate|carton|box)\b/i.test(lower) && !/\b(snack|namkeen|food\s+processing)\b/i.test(lower)) {
    industry = 'Packaging';
  } else if (/\b(logistics|freight|transport)\b/i.test(lower)) {
    industry = 'Logistics';
  } else if (/\b(software|saas|gps|fleet\s+tracking)\b/i.test(lower)) {
    industry = 'Software (SaaS)';
  } else if (/\b(snack|namkeen|food|beverage|d2c)\b/i.test(lower)) {
    industry = 'Food processing';
  }

  let extractedFieldsCount = 0;
  if (companyName) extractedFieldsCount++;
  if (city || state) extractedFieldsCount++;
  if (detectedCerts.length > 0) extractedFieldsCount++;
  extractedFieldsCount += extractedNeeds.length * 3 + extractedOffers.length * 2;

  const confidencePct = Math.min(97, Math.max(64, 58 + extractedFieldsCount * 4));
  parserNotes.push(
    `Structured ${extractedNeeds.length} procurement need(s) and ${extractedOffers.length} supply offer(s) via deterministic rule-engine`
  );

  return {
    rawText: text,
    companyName,
    city,
    state,
    industry,
    roles,
    extractedNeeds,
    extractedOffers,
    extractedFieldsCount,
    confidencePct,
    parserNotes,
    usedAiFallback: true,
  };
}
