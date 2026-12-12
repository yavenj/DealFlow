import { Company } from '../types/dealflow';

export interface ResolvedLocation {
  status: 'resolved' | 'missing';
  lat?: number;
  lng?: number;
  precision: 'exact' | 'city_approximate' | 'none';
  city: string;
  state: string;
  country: string;
  displayLocation: string;
  precisionLabel: string;
}

interface LatLng {
  lat: number;
  lng: number;
}

const CITY_COORDS: Record<string, LatLng> = {
  bhopal: { lat: 23.2599, lng: 77.4126 },
  indore: { lat: 22.7196, lng: 75.8577 },
  ujjain: { lat: 23.1765, lng: 75.7885 },
  jabalpur: { lat: 23.1815, lng: 79.9864 },
  gwalior: { lat: 26.2183, lng: 78.1828 },
  dewas: { lat: 22.9676, lng: 76.0534 },
  pithampur: { lat: 22.6013, lng: 75.6956 },
  sagar: { lat: 23.8388, lng: 78.7378 },
  satna: { lat: 24.6005, lng: 80.8322 },
  pune: { lat: 18.5204, lng: 73.8567 },
  mumbai: { lat: 19.076, lng: 72.8777 },
  nagpur: { lat: 21.1458, lng: 79.0882 },
  nashik: { lat: 19.9975, lng: 73.7898 },
  aurangabad: { lat: 19.8762, lng: 75.3433 },
  thane: { lat: 19.2183, lng: 72.9781 },
  vadodara: { lat: 22.3072, lng: 73.1812 },
  ahmedabad: { lat: 23.0225, lng: 72.5714 },
  surat: { lat: 21.1702, lng: 72.8311 },
  rajkot: { lat: 22.3039, lng: 70.8022 },
  vapi: { lat: 20.3893, lng: 72.9106 },
  jaipur: { lat: 26.9124, lng: 75.7873 },
  udaipur: { lat: 24.5854, lng: 73.7125 },
  jodhpur: { lat: 26.2389, lng: 73.0243 },
  kota: { lat: 25.2138, lng: 75.8648 },
  raipur: { lat: 21.2514, lng: 81.6296 },
  bilaspur: { lat: 22.0797, lng: 82.1409 },
  lucknow: { lat: 26.8467, lng: 80.9462 },
  noida: { lat: 28.5355, lng: 77.391 },
  kanpur: { lat: 26.4499, lng: 80.3319 },
  agra: { lat: 27.1767, lng: 78.0081 },
  delhi: { lat: 28.6139, lng: 77.209 },
  'new delhi': { lat: 28.6139, lng: 77.209 },
  hyderabad: { lat: 17.385, lng: 78.4867 },
  warangal: { lat: 17.9689, lng: 79.5941 },
  vijayawada: { lat: 16.5062, lng: 80.648 },
  visakhapatnam: { lat: 17.6868, lng: 83.2185 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  mysuru: { lat: 12.2958, lng: 76.6394 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  coimbatore: { lat: 11.0168, lng: 76.9558 },
  madurai: { lat: 9.9252, lng: 78.1198 },
  kochi: { lat: 9.9312, lng: 76.2673 },
  ludhiana: { lat: 30.901, lng: 75.8573 },
  chandigarh: { lat: 30.7333, lng: 76.7794 },
  gurugram: { lat: 28.4595, lng: 77.0266 },
  faridabad: { lat: 28.4089, lng: 77.3178 },
  kolkata: { lat: 22.5726, lng: 88.3639 },
};

const STATE_COORDS: Record<string, LatLng> = {
  'madhya pradesh': { lat: 23.4733, lng: 77.947 },
  maharashtra: { lat: 19.7515, lng: 75.7139 },
  gujarat: { lat: 22.2587, lng: 71.1924 },
  rajasthan: { lat: 27.0238, lng: 74.2179 },
  chhattisgarh: { lat: 21.2787, lng: 81.8661 },
  'uttar pradesh': { lat: 26.8467, lng: 80.9462 },
  delhi: { lat: 28.6139, lng: 77.209 },
  telangana: { lat: 18.1124, lng: 79.0193 },
  'andhra pradesh': { lat: 15.9129, lng: 79.74 },
  karnataka: { lat: 15.3173, lng: 75.7139 },
  'tamil nadu': { lat: 11.1271, lng: 78.6569 },
  kerala: { lat: 10.8505, lng: 76.2711 },
  punjab: { lat: 31.1471, lng: 75.3412 },
  haryana: { lat: 29.0588, lng: 76.0856 },
  'west bengal': { lat: 22.9868, lng: 87.855 },
  bihar: { lat: 25.0961, lng: 85.3131 },
  odisha: { lat: 20.9517, lng: 85.0985 },
};

const geocodeCache = new Map<string, LatLng | null>();

function isBlankLocationValue(val?: string): boolean {
  if (!val) return true;
  const trimmed = val.trim().toLowerCase();
  return (
    trimmed === '' ||
    trimmed === 'unspecified' ||
    trimmed === 'unknown' ||
    trimmed === 'none' ||
    trimmed === 'n/a'
  );
}

/**
 * Resolves a company's location from existing fields without fabricating street addresses.
 * Returns status: 'missing' when no reliable city or state is present.
 */
export function resolveCompanyLocationSync(company: Company): ResolvedLocation {
  const city = isBlankLocationValue(company.city) ? '' : company.city.trim();
  const state = isBlankLocationValue(company.state) ? '' : company.state.trim();
  const country = company.country?.trim() || (city || state ? 'India' : '');

  if (!city && !state && !company.coordinates) {
    return {
      status: 'missing',
      precision: 'none',
      city: '',
      state: '',
      country: '',
      displayLocation: 'Location not provided',
      precisionLabel: 'No location supplied',
    };
  }

  const displayLocation = [city, state, country].filter(Boolean).join(', ');

  if (company.coordinates) {
    return {
      status: 'resolved',
      lat: company.coordinates.lat,
      lng: company.coordinates.lng,
      precision: company.coordinates.precision,
      city,
      state,
      country,
      displayLocation,
      precisionLabel:
        company.coordinates.precision === 'exact'
          ? 'Provided coordinates'
          : 'Approximate city-level location',
    };
  }

  const cityKey = city.toLowerCase();
  if (cityKey && CITY_COORDS[cityKey]) {
    const coords = CITY_COORDS[cityKey];
    return {
      status: 'resolved',
      lat: coords.lat,
      lng: coords.lng,
      precision: 'city_approximate',
      city,
      state,
      country,
      displayLocation,
      precisionLabel: 'Approximate city-level location',
    };
  }

  const stateKey = state.toLowerCase();
  if (stateKey && STATE_COORDS[stateKey]) {
    const coords = STATE_COORDS[stateKey];
    return {
      status: 'resolved',
      lat: coords.lat,
      lng: coords.lng,
      precision: 'city_approximate',
      city,
      state,
      country,
      displayLocation,
      precisionLabel: city
        ? 'Approximate regional location (city center not indexed)'
        : 'Approximate state-level location',
    };
  }

  return {
    status: 'missing',
    precision: 'none',
    city,
    state,
    country,
    displayLocation: displayLocation || 'Location not provided',
    precisionLabel: 'Coordinates unavailable',
  };
}

/**
 * Optional public Nominatim geocoding fallback ONLY when a reliable city/state exists
 * and is not already in our verified coordinate index.
 */
export async function geocodeLocationIfNeeded(
  company: Company,
  signal?: AbortSignal
): Promise<ResolvedLocation> {
  const syncResult = resolveCompanyLocationSync(company);
  if (syncResult.status === 'resolved' || (!syncResult.city && !syncResult.state)) {
    return syncResult;
  }

  const query = [syncResult.city, syncResult.state, syncResult.country]
    .filter(Boolean)
    .join(', ');
  if (!query) return syncResult;

  if (geocodeCache.has(query)) {
    const cached = geocodeCache.get(query);
    if (cached) {
      return {
        ...syncResult,
        status: 'resolved',
        lat: cached.lat,
        lng: cached.lng,
        precision: 'city_approximate',
        precisionLabel: 'Approximate city-level location',
      };
    }
    return syncResult;
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
      query
    )}`;
    const resp = await fetch(url, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) {
      geocodeCache.set(query, null);
      return syncResult;
    }
    const rows = (await resp.json()) as Array<{ lat?: string; lon?: string }>;
    const first = rows[0];
    if (first?.lat && first?.lon) {
      const lat = parseFloat(first.lat);
      const lng = parseFloat(first.lon);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        geocodeCache.set(query, { lat, lng });
        return {
          ...syncResult,
          status: 'resolved',
          lat,
          lng,
          precision: 'city_approximate',
          precisionLabel: 'Approximate city-level location',
        };
      }
    }
    geocodeCache.set(query, null);
  } catch {
    // Graceful fallback if network/provider unavailable
  }

  return syncResult;
}

/**
 * When two businesses in a connection share nearly identical coordinates (same city),
 * separates their display markers slightly so both pins and names remain legible without overlap.
 */
export function separateSameCityMarkers(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): { a: LatLng; b: LatLng; wasOffset: boolean } {
  const dLat = Math.abs(a.lat - b.lat);
  const dLng = Math.abs(a.lng - b.lng);
  if (dLat < 0.01 && dLng < 0.01) {
    return {
      a: { lat: a.lat + 0.009, lng: a.lng - 0.016 },
      b: { lat: b.lat - 0.009, lng: b.lng + 0.016 },
      wasOffset: true,
    };
  }
  return { a, b, wasOffset: false };
}

export function buildExternalMapUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat.toFixed(4)}&mlon=${lng.toFixed(
    4
  )}#map=11/${lat.toFixed(4)}/${lng.toFixed(4)}`;
}
