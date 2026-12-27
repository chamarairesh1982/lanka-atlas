import { useCallback, useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Maximize2 } from 'lucide-react';
import type { AtlasSite, DistrictSummary, Lang, SacredRoute, Theme } from './types';
import { getRouteCoordinates } from './data';
import { SHORT_MAP_LABELS, TIER_META, UI_STRINGS, pickText } from './strings';

interface MapViewProps {
  sites: AtlasSite[];
  districts: DistrictSummary[];
  selectedSite: AtlasSite | null;
  activeRoute: SacredRoute | null;
  activeStopIndex: number;
  showDistricts: boolean;
  lang: Lang;
  theme: Theme;
  onSelectSite: (site: AtlasSite) => void;
  onSelectDistrict: (districtId: string) => void;
  onFallbackToSvg: () => void;
}

const DEFAULT_CENTER: [number, number] = [80.72, 7.88];
const DEFAULT_ZOOM = 6.95;

// Spatially spaced anchor landmarks whose concise cartographic labels stay visible at island zoom
const ANCHOR_LANDMARKS = new Set([
  'lk_nagadipa',
  'lk_anuradhapura',
  'lk_seruwila',
  'lk_sigiriya',
  'lk_dalada_maligawa',
  'lk_kelaniya',
  'lk_dighavapi',
  'lk_sri_pada',
  'lk_kataragama',
]);

function createBasemapStyle(theme: Theme): maplibregl.StyleSpecification {
  if (theme === 'dark') {
    return {
      version: 8,
      sources: {
        esriDarkBase: {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
          attribution: '© Esri, HERE, Garmin, OpenStreetMap contributors',
        },
        esriDarkRef: {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
        },
      },
      layers: [
        {
          id: 'background',
          type: 'background',
          paint: { 'background-color': '#11100e' },
        },
        {
          id: 'esri-dark-base',
          type: 'raster',
          source: 'esriDarkBase',
          minzoom: 0,
          maxzoom: 16,
          paint: { 'raster-opacity': 0.92, 'raster-brightness-max': 0.92 },
        },
        {
          id: 'esri-dark-ref',
          type: 'raster',
          source: 'esriDarkRef',
          minzoom: 0,
          maxzoom: 16,
          paint: { 'raster-opacity': 0.72 },
        },
      ],
    };
  }

  return {
    version: 8,
    sources: {
      esriTopo: {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        attribution: '© Esri, DeLorme, NAVTEQ, OpenStreetMap contributors',
      },
    },
    layers: [
      {
        id: 'background',
        type: 'background',
        paint: { 'background-color': '#ebe4d4' },
      },
      {
        id: 'esri-topo',
        type: 'raster',
        source: 'esriTopo',
        minzoom: 0,
        maxzoom: 16,
        paint: {
          'raster-opacity': 0.88,
          'raster-saturation': -0.32,
          'raster-contrast': -0.05,
        },
      },
    ],
  };
}

export function MapView({
  sites,
  districts,
  selectedSite,
  activeRoute,
  activeStopIndex,
  showDistricts,
  lang,
  theme,
  onSelectSite,
  onSelectDistrict,
  onFallbackToSvg,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const districtMarkersRef = useRef<maplibregl.Marker[]>([]);
  const [mapReady, setMapReady] = useState(false);
  const [isZoomedIn, setIsZoomedIn] = useState(false);
  const t = UI_STRINGS[lang];

  // Initialize MapLibre once
  useEffect(() => {
    if (!containerRef.current) return;
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: createBasemapStyle(theme),
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        minZoom: 6.0,
        maxZoom: 15,
        attributionControl: false,
        maxBounds: [
          [77.5, 4.8],
          [83.8, 11.0],
        ],
      });
      map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');
      map.addControl(new maplibregl.NavigationControl({ visualizePitch: false }), 'bottom-right');
      map.on('load', () => setMapReady(true));
      map.on('zoomend', () => {
        setIsZoomedIn(map.getZoom() > DEFAULT_ZOOM + 0.6);
      });
      mapRef.current = map;
    } catch {
      onFallbackToSvg();
      return;
    }

    return () => {
      markersRef.current.forEach((m) => m.remove());
      districtMarkersRef.current.forEach((m) => m.remove());
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update basemap when theme toggles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    setMapReady(false);
    map.setStyle(createBasemapStyle(theme));
    const onStyle = () => setMapReady(true);
    map.once('styledata', onStyle);
    return () => {
      map.off('styledata', onStyle);
    };
  }, [theme]);

  // Render route polyline layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const sourceId = 'active-route-source';
    const layerId = 'active-route-line';
    const glowId = 'active-route-glow';

    if (map.getLayer(layerId)) map.removeLayer(layerId);
    if (map.getLayer(glowId)) map.removeLayer(glowId);
    if (map.getSource(sourceId)) map.removeSource(sourceId);

    if (!activeRoute) return;
    const coords = getRouteCoordinates(activeRoute);
    if (coords.length < 2) return;

    map.addSource(sourceId, {
      type: 'geojson',
      data: {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: coords,
        },
      },
    });

    map.addLayer({
      id: glowId,
      type: 'line',
      source: sourceId,
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': activeRoute.color,
        'line-width': 7,
        'line-opacity': 0.22,
      },
    });

    map.addLayer({
      id: layerId,
      type: 'line',
      source: sourceId,
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': activeRoute.color,
        'line-width': 2.5,
        'line-dasharray': [2.5, 2],
        'line-opacity': 0.95,
      },
    });
  }, [activeRoute, mapReady]);

  // Render cartographic site markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const routeStopMap = new Map<string, number>();
    if (activeRoute) {
      activeRoute.stops.forEach((st, idx) => routeStopMap.set(st.site_id, idx + 1));
    }

    for (const site of sites) {
      const isSelected = selectedSite?.id === site.id;
      const stopNum = routeStopMap.get(site.id);
      const isActiveStop =
        activeRoute && activeRoute.stops[activeStopIndex]?.site_id === site.id;
      const isLandmark = ANCHOR_LANDMARKS.has(site.id) && !showDistricts;
      const tierColor = TIER_META[site.primary_tier].color;

      const el = document.createElement('button');
      el.type = 'button';
      el.className = [
        'atlas-pin',
        `cat-${site.category}`,
        isSelected ? 'is-selected' : '',
        site.coord_precision === 'approximate_zone' ? 'is-approx' : '',
        isActiveStop ? 'is-route-active' : '',
        isLandmark ? 'is-landmark' : '',
      ]
        .filter(Boolean)
        .join(' ');
      el.style.setProperty('--pin-color', tierColor);
      el.setAttribute('aria-label', pickText(lang, site.name_si, site.name_en));

      const core = document.createElement('span');
      core.className = 'atlas-pin-core';
      el.appendChild(core);

      if (stopNum) {
        const badge = document.createElement('span');
        badge.className = 'pin-stop-badge';
        badge.textContent = String(stopNum);
        el.appendChild(badge);
      }

      const label = document.createElement('span');
      label.className = 'atlas-pin-label';
      const short = SHORT_MAP_LABELS[site.id];
      label.textContent = short
        ? pickText(lang, short.si, short.en)
        : pickText(lang, site.name_si, site.name_en).split('(')[0].trim();
      el.appendChild(label);

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectSite(site);
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([site.lng, site.lat])
        .addTo(map);
      markersRef.current.push(marker);
    }
  }, [sites, selectedSite, activeRoute, activeStopIndex, showDistricts, lang, onSelectSite]);

  // Render district bubble overlays
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    districtMarkersRef.current.forEach((m) => m.remove());
    districtMarkersRef.current = [];

    if (!showDistricts) return;

    for (const d of districts) {
      const size = Math.max(24, Math.min(50, 18 + Math.sqrt(d.temple_directory_rows) * 0.78));
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'district-bubble';
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.title = `${pickText(lang, d.name_si, d.name_en)}: ${d.temple_directory_rows.toLocaleString()} · ${d.aranya_rows} Aranya`;
      el.textContent = String(d.temple_directory_rows);
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectDistrict(d.id);
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([d.lng, d.lat])
        .addTo(map);
      districtMarkersRef.current.push(marker);
    }
  }, [districts, showDistricts, lang, onSelectDistrict]);

  // Smooth flyTo when user selects a site
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedSite) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const targetZoom = Math.max(map.getZoom(), 9.6);
    if (prefersReduced) {
      map.jumpTo({ center: [selectedSite.lng, selectedSite.lat], zoom: targetZoom });
    } else {
      map.flyTo({
        center: [selectedSite.lng, selectedSite.lat],
        zoom: targetZoom,
        duration: 850,
        padding: { right: 380, bottom: 80, top: 40, left: 40 },
        essential: true,
      });
    }
  }, [selectedSite]);

  const handleResetView = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({ center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM, duration: 700, padding: 0 });
  }, []);

  return (
    <div className="map-stage">
      <div ref={containerRef} className="map-canvas" />
      {isZoomedIn && (
        <button type="button" className="map-reset-btn" onClick={handleResetView}>
          <Maximize2 size={13} />
          <span>{t.resetMapView}</span>
        </button>
      )}
    </div>
  );
}
