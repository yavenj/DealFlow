import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';

maplibregl.setWorkerUrl(maplibreWorkerUrl);
import { ExternalLink, MapPin } from 'lucide-react';
import { Company } from '../types/dealflow';
import { useTheme } from '../context/ThemeContext';
import {
  ResolvedLocation,
  buildExternalMapUrl,
  geocodeLocationIfNeeded,
  resolveCompanyLocationSync,
  separateSameCityMarkers,
} from '../utils/locationResolver';

const OPENFREEMAP_STYLES = {
  dark: 'https://tiles.openfreemap.org/styles/dark',
  light: 'https://tiles.openfreemap.org/styles/positron',
} as const;

type LocationMapCardProps =
  | {
      mode: 'single';
      company: Company;
      compact?: boolean;
    }
  | {
      mode: 'connection';
      primaryCompany: Company;
      secondaryCompany: Company;
    };

function createLabeledMarkerEl(
  label: string,
  dotColor: string,
  borderColor: string,
  textColor: string,
  bgColor: string,
  align: 'right-of-pin' | 'left-of-pin' | 'below-pin' | 'above-pin' = 'right-of-pin'
): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.style.display = 'flex';
  wrapper.style.alignItems = 'center';
  wrapper.style.gap = '6px';
  wrapper.style.pointerEvents = 'auto';
  if (align === 'left-of-pin') wrapper.style.flexDirection = 'row-reverse';
  else if (align === 'below-pin') wrapper.style.flexDirection = 'column';
  else if (align === 'above-pin') wrapper.style.flexDirection = 'column-reverse';

  const pin = document.createElement('span');
  pin.style.width = '14px';
  pin.style.height = '14px';
  pin.style.borderRadius = '9999px';
  pin.style.backgroundColor = dotColor;
  pin.style.border = `2.5px solid ${bgColor}`;
  pin.style.boxShadow = `0 0 0 1.5px ${dotColor}, 0 4px 10px rgba(0,0,0,0.45)`;
  pin.style.flexShrink = '0';

  const pill = document.createElement('span');
  pill.textContent = label;
  pill.style.backgroundColor = bgColor;
  pill.style.color = textColor;
  pill.style.border = `1px solid ${borderColor}`;
  pill.style.borderRadius = '8px';
  pill.style.padding = '3px 8px';
  pill.style.fontSize = '13px';
  pill.style.fontWeight = '600';
  pill.style.fontFamily = 'Inter, system-ui, sans-serif';
  pill.style.whiteSpace = 'nowrap';
  pill.style.maxWidth = '185px';
  pill.style.overflow = 'hidden';
  pill.style.textOverflow = 'ellipsis';
  pill.style.boxShadow = '0 4px 12px rgba(0,0,0,0.28)';

  wrapper.appendChild(pin);
  wrapper.appendChild(pill);
  return wrapper;
}

export const LocationMapCard: React.FC<LocationMapCardProps> = (props) => {
  const { theme } = useTheme();
  const isSingle = props.mode === 'single';
  const primaryCompany = isSingle ? props.company : props.primaryCompany;
  const secondaryCompany = isSingle ? null : props.secondaryCompany;
  const compact = isSingle ? Boolean(props.compact) : false;

  const [primaryLoc, setPrimaryLoc] = useState<ResolvedLocation>(() =>
    resolveCompanyLocationSync(primaryCompany)
  );
  const [secondaryLoc, setSecondaryLoc] = useState<ResolvedLocation | null>(() =>
    secondaryCompany ? resolveCompanyLocationSync(secondaryCompany) : null
  );

  const [mapLoading, setMapLoading] = useState(true);
  const [mapError, setMapError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const mountedThemeRef = useRef(theme);
  const hasLoadedRef = useRef(false);

  // Resolve locations (sync first, optional Nominatim fallback only if unindexed reliable city exists)
  useEffect(() => {
    const controller = new AbortController();
    setPrimaryLoc(resolveCompanyLocationSync(primaryCompany));
    geocodeLocationIfNeeded(primaryCompany, controller.signal).then((resolved) => {
      if (!controller.signal.aborted) setPrimaryLoc(resolved);
    });

    if (secondaryCompany) {
      setSecondaryLoc(resolveCompanyLocationSync(secondaryCompany));
      geocodeLocationIfNeeded(secondaryCompany, controller.signal).then((resolved) => {
        if (!controller.signal.aborted) setSecondaryLoc(resolved);
      });
    } else {
      setSecondaryLoc(null);
    }

    return () => controller.abort();
  }, [primaryCompany, secondaryCompany]);

  // Compute display coordinates & same-city separation
  const mapPoints = useMemo(() => {
    const pResolved =
      primaryLoc.status === 'resolved' &&
      primaryLoc.lat !== undefined &&
      primaryLoc.lng !== undefined;
    const sResolved =
      secondaryLoc &&
      secondaryLoc.status === 'resolved' &&
      secondaryLoc.lat !== undefined &&
      secondaryLoc.lng !== undefined;

    if (!isSingle && pResolved && sResolved && secondaryLoc) {
      const sep = separateSameCityMarkers(
        { lat: primaryLoc.lat!, lng: primaryLoc.lng! },
        { lat: secondaryLoc.lat!, lng: secondaryLoc.lng! }
      );
      return {
        primaryPoint: sep.a,
        secondaryPoint: sep.b,
        wasSameCityOffset: sep.wasOffset,
        hasAnyPoint: true,
      };
    }

    return {
      primaryPoint: pResolved ? { lat: primaryLoc.lat!, lng: primaryLoc.lng! } : null,
      secondaryPoint: sResolved ? { lat: secondaryLoc!.lat!, lng: secondaryLoc!.lng! } : null,
      wasSameCityOffset: false,
      hasAnyPoint: Boolean(pResolved || sResolved),
    };
  }, [isSingle, primaryLoc, secondaryLoc]);

  // Initialize / update MapLibre GL JS instance
  useEffect(() => {
    if (!mapPoints.hasAnyPoint || !containerRef.current) {
      setMapLoading(false);
      return;
    }

    setMapError(null);
    setMapLoading(true);
    hasLoadedRef.current = false;
    mountedThemeRef.current = theme;

    let map: maplibregl.Map | null = null;

    const addOverlayData = (instance: maplibregl.Map) => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      const isDark = mountedThemeRef.current === 'dark';
      const primaryColor = isDark ? '#C6FF5E' : '#527A37';
      const secondaryColor = isDark ? '#48D9E8' : '#1F6E7A';
      const pillBg = isDark ? '#101725' : '#FFFFFF';
      const pillText = isDark ? '#F5F5F0' : '#171B19';
      const pillBorder = isDark ? 'rgba(255,255,255,0.22)' : '#CBD1C2';

      const isNarrow = (containerRef.current?.clientWidth ?? 600) < 420;
      const bothPresent = Boolean(mapPoints.primaryPoint && mapPoints.secondaryPoint);
      const primaryIsEast =
        bothPresent && mapPoints.primaryPoint!.lng >= mapPoints.secondaryPoint!.lng;

      if (mapPoints.primaryPoint) {
        const align = !bothPresent
          ? 'right-of-pin'
          : isNarrow
          ? 'above-pin'
          : primaryIsEast
          ? 'left-of-pin'
          : 'right-of-pin';
        const anchor = !bothPresent
          ? 'left'
          : isNarrow
          ? 'bottom'
          : primaryIsEast
          ? 'right'
          : 'left';

        const el = createLabeledMarkerEl(
          primaryCompany.name,
          primaryColor,
          pillBorder,
          pillText,
          pillBg,
          align
        );
        const marker = new maplibregl.Marker({ element: el, anchor })
          .setLngLat([mapPoints.primaryPoint.lng, mapPoints.primaryPoint.lat])
          .addTo(instance);
        markersRef.current.push(marker);
      }

      if (mapPoints.secondaryPoint && secondaryCompany) {
        const align = !bothPresent
          ? 'right-of-pin'
          : isNarrow
          ? 'below-pin'
          : primaryIsEast
          ? 'right-of-pin'
          : 'left-of-pin';
        const anchor = !bothPresent
          ? 'left'
          : isNarrow
          ? 'top'
          : primaryIsEast
          ? 'left'
          : 'right';

        const el = createLabeledMarkerEl(
          secondaryCompany.name,
          secondaryColor,
          pillBorder,
          pillText,
          pillBg,
          align
        );
        const marker = new maplibregl.Marker({ element: el, anchor })
          .setLngLat([mapPoints.secondaryPoint.lng, mapPoints.secondaryPoint.lat])
          .addTo(instance);
        markersRef.current.push(marker);
      }

      // Draw connecting line when both locations exist
      if (mapPoints.primaryPoint && mapPoints.secondaryPoint) {
        const sourceId = 'df-connection-line';
        const layerId = 'df-connection-line-layer';
        const lineData: GeoJSON.Feature<GeoJSON.LineString> = {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: [
              [mapPoints.primaryPoint.lng, mapPoints.primaryPoint.lat],
              [mapPoints.secondaryPoint.lng, mapPoints.secondaryPoint.lat],
            ],
          },
        };

        if (instance.getSource(sourceId)) {
          (instance.getSource(sourceId) as maplibregl.GeoJSONSource).setData(lineData);
        } else {
          instance.addSource(sourceId, { type: 'geojson', data: lineData });
          instance.addLayer({
            id: layerId,
            type: 'line',
            source: sourceId,
            paint: {
              'line-color': secondaryColor,
              'line-width': 2.5,
              'line-dasharray': [2, 2],
              'line-opacity': 0.85,
            },
          });
        }
      }
    };

    try {
      const initialCenter: [number, number] = mapPoints.primaryPoint
        ? [mapPoints.primaryPoint.lng, mapPoints.primaryPoint.lat]
        : [mapPoints.secondaryPoint!.lng, mapPoints.secondaryPoint!.lat];

      map = new maplibregl.Map({
        container: containerRef.current,
        style: OPENFREEMAP_STYLES[theme],
        center: initialCenter,
        zoom: mapPoints.primaryPoint && mapPoints.secondaryPoint ? 5 : 10,
        attributionControl: { compact: false },
      });

      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

      const fitDualBounds = (instance: maplibregl.Map, animate: boolean) => {
        if (mapPoints.primaryPoint && mapPoints.secondaryPoint) {
          const bounds = new maplibregl.LngLatBounds(
            [mapPoints.primaryPoint.lng, mapPoints.primaryPoint.lat],
            [mapPoints.primaryPoint.lng, mapPoints.primaryPoint.lat]
          );
          bounds.extend([mapPoints.secondaryPoint.lng, mapPoints.secondaryPoint.lat]);
          instance.fitBounds(bounds, {
            padding: { top: 64, bottom: 64, left: 56, right: 56 },
            maxZoom: 11,
            duration: animate ? 350 : 0,
          });
        }
      };

      map.on('load', () => {
        if (!map) return;
        addOverlayData(map);
        fitDualBounds(map, true);
        hasLoadedRef.current = true;
        setMapLoading(false);
      });

      map.on('resize', () => {
        if (map && hasLoadedRef.current) {
          addOverlayData(map);
          fitDualBounds(map, false);
        }
      });

      map.on('style.load', () => {
        if (map) addOverlayData(map);
      });

      map.on('error', () => {
        if (!hasLoadedRef.current) {
          setMapLoading(false);
          setMapError('Map tiles could not be loaded right now.');
        }
      });

      mapRef.current = map;
    } catch {
      setMapLoading(false);
      setMapError('Interactive map could not be initialized in this browser environment.');
    }

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [
    mapPoints.hasAnyPoint,
    mapPoints.primaryPoint?.lat,
    mapPoints.primaryPoint?.lng,
    mapPoints.secondaryPoint?.lat,
    mapPoints.secondaryPoint?.lng,
    primaryCompany.name,
    secondaryCompany?.name,
  ]);

  // Switch OpenFreeMap style cleanly when theme changes
  useEffect(() => {
    mountedThemeRef.current = theme;
    const map = mapRef.current;
    if (!map) return;
    try {
      map.setStyle(OPENFREEMAP_STYLES[theme]);
    } catch {
      // ignore if style not yet ready
    }
  }, [theme]);

  const primaryDotColor = theme === 'dark' ? '#C6FF5E' : '#527A37';
  const secondaryDotColor = theme === 'dark' ? '#48D9E8' : '#1F6E7A';

  return (
    <div
      className="df-surface w-full overflow-hidden rounded-2xl"
      data-testid={isSingle ? 'business-location-card' : 'connection-location-card'}
    >
      {/* Header / Location Info Card */}
      <div
        className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4"
        style={{ borderColor: 'var(--df-border)' }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[var(--df-text-secondary)]">
            <MapPin className="h-4 w-4 shrink-0" style={{ color: primaryDotColor }} />
            <span>{isSingle ? 'Business Location' : 'Business Locations'}</span>
          </div>

          {isSingle ? (
            <div className="mt-1.5">
              <div className="font-display text-[19px] font-semibold text-[var(--df-text-primary)]">
                {primaryLoc.displayLocation}
              </div>
              <div className="mt-0.5 text-sm text-[var(--df-text-secondary)]">
                {primaryLoc.precisionLabel}
              </div>
            </div>
          ) : (
            <div className="mt-2 space-y-1.5 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-block h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: primaryDotColor }}
                />
                <strong className="text-[var(--df-text-primary)]">{primaryCompany.name}:</strong>
                <span className="text-[var(--df-text-secondary)]">
                  {primaryLoc.displayLocation}
                  {primaryLoc.status === 'resolved' ? ` (${primaryLoc.precisionLabel})` : ''}
                </span>
              </div>
              {secondaryCompany && secondaryLoc && (
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-block h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: secondaryDotColor }}
                  />
                  <strong className="text-[var(--df-text-primary)]">
                    {secondaryCompany.name}:
                  </strong>
                  <span className="text-[var(--df-text-secondary)]">
                    {secondaryLoc.displayLocation}
                    {secondaryLoc.status === 'resolved' ? ` (${secondaryLoc.precisionLabel})` : ''}
                  </span>
                </div>
              )}
              {mapPoints.wasSameCityOffset && (
                <div className="text-sm text-[var(--df-text-secondary)]">
                  Both businesses are in the same city — markers are slightly separated for clarity.
                </div>
              )}
            </div>
          )}
        </div>

        {/* External Map Service Button */}
        {isSingle && mapPoints.primaryPoint && (
          <a
            href={buildExternalMapUrl(mapPoints.primaryPoint.lat, mapPoints.primaryPoint.lng)}
            target="_blank"
            rel="noopener noreferrer"
            className="df-surface inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-[var(--df-text-primary)] transition hover:border-[var(--df-border-strong)]"
          >
            <span>Open in Maps</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {/* Map Body / Graceful Missing or Error Fallback */}
      {!mapPoints.hasAnyPoint ? (
        <div className="px-5 py-7 text-center">
          <div className="text-base font-medium text-[var(--df-text-primary)]">
            Location not provided
          </div>
          <p className="mt-1 text-sm text-[var(--df-text-secondary)]">
            Add a city or state to view an approximate location on the map.
          </p>
        </div>
      ) : mapError ? (
        <div className="px-5 py-7 text-center">
          <div className="text-base font-medium text-[var(--df-text-primary)]">{mapError}</div>
          <p className="mt-1 text-sm text-[var(--df-text-secondary)]">
            Location text remains available above without blocking your workflow.
          </p>
        </div>
      ) : (
        <div
          className={`relative w-full overflow-hidden ${compact ? 'h-56' : 'h-64 sm:h-72'}`}
          style={{ backgroundColor: 'var(--df-bg)' }}
        >
          <div ref={containerRef} className="h-full w-full" />
          {mapLoading && (
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-[var(--df-text-secondary)]"
              style={{ backgroundColor: 'color-mix(in srgb, var(--df-bg) 75%, transparent)' }}
            >
              Loading interactive map…
            </div>
          )}
        </div>
      )}
    </div>
  );
};
