import { useCallback, useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { Maximize2 } from 'lucide-react';
import type {
  AtlasSite,
  DistrictsGeoJSON,
  HistoricalRegion,
  HydraulicCanalsData,
  Lang,
  SacredRoute,
  Theme,
} from './types';
import { ANURADHAPURA_PRECINCT_IDS, getRouteCoordinates } from './data';
import { SHORT_MAP_LABELS, TIER_META, UI_STRINGS, pickSiteName, pickText } from './strings';

interface MapViewProps {
  sites: AtlasSite[];
  districtsGeo: DistrictsGeoJSON | null;
  historicalRegions: HistoricalRegion[] | null;
  hydraulicCanals: HydraulicCanalsData | null;
  highlightSiteIds: Set<string> | null;
  focusCoord: { lat: number; lng: number; label: string } | null;
  selectedSite: AtlasSite | null;
  selectedDistrictId: string | 'all';
  activeRoute: SacredRoute | null;
  activeStopIndex: number;
  showDistricts: boolean;
  showRegions: boolean;
  showCanals: boolean;
  isPickingCoord?: boolean;
  lang: Lang;
  theme: Theme;
  onSelectSite: (site: AtlasSite) => void;
  onSelectDistrict: (districtId: string) => void;
  onPickCoord?: (lat: number, lng: number) => void;
  onFallbackToSvg: () => void;
}

const DEFAULT_CENTER: [number, number] = [80.72, 7.88];
const DEFAULT_ZOOM = 6.95;
const PRECINCT_EXPAND_ZOOM = 10.6;

// Spatially spaced anchor landmarks whose concise cartographic labels stay visible at island zoom
const ANCHOR_LANDMARKS = new Set([
  'lk_nagadipa',
  'lk_seruwila',
  'lk_sigiriya',
  'lk_polonnaruwa',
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
  districtsGeo,
  historicalRegions,
  hydraulicCanals,
  highlightSiteIds,
  focusCoord,
  selectedSite,
  selectedDistrictId,
  activeRoute,
  activeStopIndex,
  showDistricts,
  showRegions,
  showCanals,
  isPickingCoord = false,
  lang,
  theme,
  onSelectSite,
  onSelectDistrict,
  onPickCoord,
  onFallbackToSvg,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const appliedTheme = useRef(theme);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const [mapReady, setMapReady] = useState(false);
  const [currentZoom, setCurrentZoom] = useState(DEFAULT_ZOOM);
  const t = UI_STRINGS[lang];

  const isZoomedIn = currentZoom > DEFAULT_ZOOM + 0.6;
  const precinctExpanded = currentZoom >= PRECINCT_EXPAND_ZOOM;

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
      map.once('styledata', () => setMapReady(true));
      map.on('zoomend', () => {
        setCurrentZoom(map.getZoom());
      });
      mapRef.current = map;
    } catch {
      onFallbackToSvg();
      return;
    }

    return () => {
      markersRef.current.forEach((m) => m.remove());
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update basemap when theme toggles
  useEffect(() => {
    const map = mapRef.current;
    if (!map || appliedTheme.current === theme) return;
    appliedTheme.current = theme;
    setMapReady(false);
    const onStyle = () => setMapReady(true);
    map.once('styledata', onStyle);
    map.setStyle(createBasemapStyle(theme));
    return () => {
      map.off('styledata', onStyle);
    };
  }, [theme]);

  // Render 25-District GeoJSON Choropleth polygons
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const srcId = 'lanka-districts-source';
    const fillId = 'lanka-districts-fill';
    const lineId = 'lanka-districts-line';
    const selLineId = 'lanka-districts-selected';

    const cleanup = () => {
      if (map.getLayer(selLineId)) map.removeLayer(selLineId);
      if (map.getLayer(lineId)) map.removeLayer(lineId);
      if (map.getLayer(fillId)) map.removeLayer(fillId);
      if (map.getSource(srcId)) map.removeSource(srcId);
    };

    cleanup();
    if ((!showDistricts && !showRegions) || !districtsGeo) return;

    const regionColorByDist = new Map<string, string>();
    if (showRegions && historicalRegions) {
      for (const reg of historicalRegions) {
        for (const dId of reg.district_ids) regionColorByDist.set(dId, reg.color);
      }
    }

    const enrichedGeo = showRegions
      ? {
          ...districtsGeo,
          features: districtsGeo.features.map((f) => ({
            ...f,
            properties: {
              ...f.properties,
              region_color: regionColorByDist.get(f.properties.id) ?? '#94631e',
            },
          })),
        }
      : districtsGeo;

    map.addSource(srcId, {
      type: 'geojson',
      data: enrichedGeo as unknown as GeoJSON.GeoJSON,
    });

    map.addLayer({
      id: fillId,
      type: 'fill',
      source: srcId,
      paint: showRegions
        ? {
            'fill-color': ['get', 'region_color'],
            'fill-opacity': theme === 'dark' ? 0.34 : 0.28,
          }
        : {
            'fill-color': [
              'interpolate',
              ['linear'],
              ['get', 'temple_directory_rows'],
              0,
              theme === 'dark' ? '#25211c' : '#f2ead9',
              150,
              theme === 'dark' ? '#3d3326' : '#e3cea9',
              500,
              theme === 'dark' ? '#6b4c2d' : '#cf9c67',
              950,
              theme === 'dark' ? '#945232' : '#b4623e',
              1600,
              theme === 'dark' ? '#b85038' : '#8d3522',
            ],
            'fill-opacity': theme === 'dark' ? 0.52 : 0.56,
          },
    });

    map.addLayer({
      id: lineId,
      type: 'line',
      source: srcId,
      paint: {
        'line-color': theme === 'dark' ? '#8c7e6a' : '#7b6c58',
        'line-width': 1,
        'line-opacity': 0.85,
      },
    });

    map.addLayer({
      id: selLineId,
      type: 'line',
      source: srcId,
      filter: ['==', ['get', 'id'], selectedDistrictId === 'all' ? '' : selectedDistrictId],
      paint: {
        'line-color': theme === 'dark' ? '#e8c47a' : '#7e2a18',
        'line-width': 2.6,
      },
    });

    const onClick = (e: maplibregl.MapLayerMouseEvent) => {
      const id = e.features?.[0]?.properties?.id as string | undefined;
      if (id) onSelectDistrict(id);
    };
    const onEnter = () => {
      map.getCanvas().style.cursor = 'pointer';
    };
    const onLeave = () => {
      map.getCanvas().style.cursor = '';
    };

    map.on('click', fillId, onClick);
    map.on('mouseenter', fillId, onEnter);
    map.on('mouseleave', fillId, onLeave);

    return () => {
      map.off('click', fillId, onClick);
      map.off('mouseenter', fillId, onEnter);
      map.off('mouseleave', fillId, onLeave);
      cleanup();
    };
  }, [
    showDistricts,
    showRegions,
    historicalRegions,
    districtsGeo,
    selectedDistrictId,
    theme,
    mapReady,
    onSelectDistrict,
  ]);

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

  // Render Ancient Hydraulic Feeder Canals overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const srcId = 'lanka-canals-source';
    const glowId = 'lanka-canals-glow';
    const lineId = 'lanka-canals-line';

    const cleanup = () => {
      if (map.getLayer(lineId)) map.removeLayer(lineId);
      if (map.getLayer(glowId)) map.removeLayer(glowId);
      if (map.getSource(srcId)) map.removeSource(srcId);
    };

    cleanup();
    if (!showCanals || !hydraulicCanals) return;

    map.addSource(srcId, {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: hydraulicCanals.canals.map((c) => ({
          type: 'Feature',
          properties: { id: c.id, color: c.color, linked_site_id: c.linked_site_id },
          geometry: { type: 'LineString', coordinates: c.coordinates },
        })),
      },
    });

    map.addLayer({
      id: glowId,
      type: 'line',
      source: srcId,
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': ['get', 'color'],
        'line-width': 8,
        'line-opacity': theme === 'dark' ? 0.34 : 0.24,
      },
    });

    map.addLayer({
      id: lineId,
      type: 'line',
      source: srcId,
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': ['get', 'color'],
        'line-width': 2.8,
        'line-dasharray': [4, 2],
        'line-opacity': 0.96,
      },
    });

    return cleanup;
  }, [showCanals, hydraulicCanals, theme, mapReady]);

  // Render cartographic site markers + Anuradhapura Sacred Precinct Cluster
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const routeStopMap = new Map<string, number>();
    if (activeRoute) {
      activeRoute.stops.forEach((st, idx) => routeStopMap.set(st.site_id, idx + 1));
    }

    const precinctSites = sites.filter((s) => ANURADHAPURA_PRECINCT_IDS.has(s.id));
    const selectedIsInPrecinct = Boolean(
      selectedSite && ANURADHAPURA_PRECINCT_IDS.has(selectedSite.id),
    );
    const shouldClusterPrecinct =
      !precinctExpanded &&
      precinctSites.length > 1 &&
      !selectedIsInPrecinct &&
      !activeRoute;

    const sitesToRender = shouldClusterPrecinct
      ? sites.filter((s) => !ANURADHAPURA_PRECINCT_IDS.has(s.id))
      : sites;

    // Render single Anuradhapura Sacred Precinct cluster badge at island zoom
    if (shouldClusterPrecinct) {
      const clusterEl = document.createElement('button');
      clusterEl.type = 'button';
      clusterEl.className = 'precinct-cluster-pin';
      clusterEl.setAttribute('aria-label', t.precinctBadge(precinctSites.length));
      clusterEl.innerHTML = `<span class="precinct-count">${precinctSites.length}</span><span class="precinct-label">${t.precinctName}</span>`;
      clusterEl.addEventListener('click', (e) => {
        e.stopPropagation();
        map.flyTo({
          center: [80.3965, 8.354],
          zoom: 13.4,
          duration: 900,
          essential: true,
        });
      });
      const cm = new maplibregl.Marker({ element: clusterEl, anchor: 'center' })
        .setLngLat([80.3964, 8.352])
        .addTo(map);
      markersRef.current.push(cm);
    }

    for (const site of sitesToRender) {
      const isSelected = selectedSite?.id === site.id;
      const stopNum = routeStopMap.get(site.id);
      const isActiveStop =
        activeRoute && activeRoute.stops[activeStopIndex]?.site_id === site.id;
      const isLandmark = ANCHOR_LANDMARKS.has(site.id) && !showDistricts;
      const isTimelineMatch = !highlightSiteIds || highlightSiteIds.has(site.id);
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
        !isTimelineMatch ? 'is-dimmed' : '',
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
        ? pickText(lang, short.si, short.en, short.ta)
        : pickSiteName(lang, site).split('(')[0].trim();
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
  }, [
    sites,
    selectedSite,
    activeRoute,
    activeStopIndex,
    showDistricts,
    highlightSiteIds,
    precinctExpanded,
    lang,
    t,
    onSelectSite,
  ]);

  // Interactive coordinate pin-picker for Community Submissions
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (!isPickingCoord) {
      map.getCanvas().style.cursor = '';
      return;
    }
    map.getCanvas().style.cursor = 'crosshair';
    const onMapClick = (e: maplibregl.MapMouseEvent) => {
      onPickCoord?.(e.lngLat.lat, e.lngLat.lng);
    };
    map.on('click', onMapClick);
    return () => {
      map.off('click', onMapClick);
      map.getCanvas().style.cursor = '';
    };
  }, [isPickingCoord, mapReady, onPickCoord]);

  // Smooth flyTo when user selects a site
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedSite) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const minTargetZoom = ANURADHAPURA_PRECINCT_IDS.has(selectedSite.id) ? 13.2 : 9.6;
    const targetZoom = Math.max(map.getZoom(), minTargetZoom);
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

  // Fly to a geocoded Aranya coordinate when clicked in the directory
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusCoord) return;
    map.flyTo({
      center: [focusCoord.lng, focusCoord.lat],
      zoom: 12.2,
      duration: 850,
      essential: true,
    });
  }, [focusCoord]);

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
