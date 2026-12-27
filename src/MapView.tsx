import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { AtlasSite, DistrictSummary, Lang, SacredRoute, Theme } from './types';
import { getRouteCoordinates } from './data';
import { TIER_META, pickText } from './strings';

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
          attribution: 'Tiles © Esri — Esri, HERE, Garmin, OpenStreetMap contributors',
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
          paint: { 'background-color': '#0a0f1e' },
        },
        {
          id: 'esri-dark-base',
          type: 'raster',
          source: 'esriDarkBase',
          minzoom: 0,
          maxzoom: 16,
          paint: { 'raster-opacity': 0.94, 'raster-brightness-max': 0.95 },
        },
        {
          id: 'esri-dark-ref',
          type: 'raster',
          source: 'esriDarkRef',
          minzoom: 0,
          maxzoom: 16,
          paint: { 'raster-opacity': 0.85 },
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
        attribution: 'Tiles © Esri — Esri, DeLorme, NAVTEQ, OpenStreetMap contributors',
      },
    },
    layers: [
      {
        id: 'background',
        type: 'background',
        paint: { 'background-color': '#f4ead6' },
      },
      {
        id: 'esri-topo',
        type: 'raster',
        source: 'esriTopo',
        minzoom: 0,
        maxzoom: 16,
        paint: { 'raster-opacity': 0.92, 'raster-saturation': -0.15 },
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
  const hasInteractedRef = useRef(false);
  const [mapReady, setMapReady] = useState(false);

  // Initialize MapLibre once
  useEffect(() => {
    if (!containerRef.current) return;
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: createBasemapStyle(theme),
        center: [80.72, 7.87],
        zoom: 7.1,
        minZoom: 6.2,
        maxZoom: 15,
        maxBounds: [
          [78.5, 5.2],
          [82.8, 10.6],
        ],
      });
      map.addControl(new maplibregl.NavigationControl({ visualizePitch: false }), 'top-right');
      map.on('load', () => setMapReady(true));
      map.on('error', () => {
        // Keep running if individual tile fails; only fallback if WebGL context dies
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
        'line-width': 8,
        'line-opacity': 0.25,
      },
    });

    map.addLayer({
      id: layerId,
      type: 'line',
      source: sourceId,
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': activeRoute.color,
        'line-width': 3,
        'line-dasharray': [2, 1.5],
        'line-opacity': 0.95,
      },
    });
  }, [activeRoute, mapReady]);

  // Render site markers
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
      const tierColor = TIER_META[site.primary_tier].color;

      const el = document.createElement('button');
      el.type = 'button';
      el.className = `atlas-marker${isSelected ? ' is-selected' : ''}${
        site.coord_precision === 'approximate_zone' ? ' is-approx' : ''
      }${isActiveStop ? ' is-route-active' : ''}`;
      el.style.setProperty('--marker-color', tierColor);
      el.setAttribute('aria-label', pickText(lang, site.name_si, site.name_en));
      el.title = pickText(lang, site.name_si, site.name_en);

      if (stopNum) {
        const badge = document.createElement('span');
        badge.className = 'marker-stop-num';
        badge.textContent = String(stopNum);
        el.appendChild(badge);
      }

      const label = document.createElement('span');
      label.className = 'marker-label';
      label.textContent = pickText(lang, site.name_si, site.name_en);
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
  }, [sites, selectedSite, activeRoute, activeStopIndex, lang, onSelectSite]);

  // Render district bubble overlays
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    districtMarkersRef.current.forEach((m) => m.remove());
    districtMarkersRef.current = [];

    if (!showDistricts) return;

    for (const d of districts) {
      const size = Math.max(24, Math.min(54, 18 + Math.sqrt(d.temple_directory_rows) * 0.85));
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'district-bubble';
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.title = `${pickText(lang, d.name_si, d.name_en)}: ${d.temple_directory_rows.toLocaleString()} / ${d.aranya_rows} Aranya`;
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

  // Smooth flyTo on user-initiated selection (keep full Sri Lanka overview on initial load)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedSite) return;
    if (!hasInteractedRef.current) {
      hasInteractedRef.current = true;
      return;
    }
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      map.jumpTo({ center: [selectedSite.lng, selectedSite.lat], zoom: Math.max(map.getZoom(), 9.2) });
    } else {
      map.flyTo({
        center: [selectedSite.lng, selectedSite.lat],
        zoom: Math.max(map.getZoom(), 9.2),
        duration: 850,
        essential: true,
      });
    }
  }, [selectedSite]);

  return (
    <div className="map-stage">
      <div ref={containerRef} className="map-canvas" />
    </div>
  );
}
