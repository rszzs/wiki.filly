import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  BookOpen,
  Compass,
  Database,
  ExternalLink,
  Globe2,
  Layers,
  Map as MapIcon,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Settings
} from 'lucide-react';
import {
  ATLAS_HISTORICAL_ZONES,
  ATLAS_VIEWBOX,
  AtlasZoneId,
  ResolvedPlaceGeoProfile,
  getEraColorToken,
  projectLatLngToSvg
} from '../utils/placeGeoClassifier';
import { getArticlePath, shouldHandleClientNavigation } from '../utils/routes';

interface SitePlacesMapProps {
  places: ResolvedPlaceGeoProfile[];
  selectedArticleId?: string | null;
  highlightedDivision?: string;
  activeEraFilter?: string;
  compact?: boolean;
  isAdminSession?: boolean;
  title?: string;
  subtitle?: string;
  onSelectPlace?: (articleId: string) => void;
  onSelectEraFilter?: (era: string) => void;
  onOpenArticle?: (articleId: string) => void;
  onOpenPageControl?: (articleId: string) => void;
  onOpenFullAtlas?: (articleId: string) => void;
}

type MapBasemapStyle = 'voyager' | 'osm' | 'topo';

const BASEMAP_TILES: Record<
  MapBasemapStyle,
  { label: string; url: string; attribution: string; maxZoom: number }
> = {
  voyager: {
    label: 'خريطة حديثة',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    maxZoom: 18
  },
  osm: {
    label: 'خريطة قياسية (OSM)',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 18
  },
  topo: {
    label: 'التضاريس وزاغروس',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap &copy; OpenTopoMap',
    maxZoom: 16
  }
};

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildSvgPolyline(coords: Array<[number, number]>): string {
  return coords
    .map(([lat, lng]) => {
      const pt = projectLatLngToSvg(lat, lng);
      return `${pt.x},${pt.y}`;
    })
    .join(' ');
}

const TIGRIS_RIVER_POINTS = buildSvgPolyline([
  [36.7, 42.9],
  [36.34, 43.13],
  [35.46, 43.28],
  [34.61, 43.68],
  [34.2, 43.88],
  [33.34, 44.39],
  [32.92, 44.95],
  [32.51, 45.82],
  [32.46, 46.69],
  [31.84, 47.15],
  [31.0, 47.44],
  [30.51, 47.82],
  [29.95, 48.46]
]);

const EUPHRATES_RIVER_POINTS = buildSvgPolyline([
  [34.4, 42.65],
  [33.85, 42.85],
  [33.43, 43.3],
  [33.35, 43.78],
  [32.48, 44.42],
  [31.99, 44.32],
  [31.32, 45.29],
  [31.04, 46.26],
  [31.0, 47.44]
]);

const DIYALA_RIVER_POINTS = buildSvgPolyline([
  [35.12, 45.92],
  [34.65, 45.6],
  [34.35, 45.39],
  [34.18, 45.12],
  [33.75, 44.62],
  [33.24, 44.51]
]);

const IRAQ_IRAN_BORDER_POINTS = buildSvgPolyline([
  [36.68, 44.92],
  [36.05, 45.38],
  [35.48, 46.08],
  [34.95, 45.92],
  [34.42, 45.48],
  [34.12, 45.54],
  [33.76, 45.62],
  [33.38, 45.88],
  [33.12, 46.05],
  [32.72, 46.48],
  [32.35, 47.02],
  [31.88, 47.62],
  [31.25, 47.74],
  [30.52, 47.88],
  [29.95, 48.46]
]);

const ZAGROS_RIDGE_POINTS = buildSvgPolyline([
  [36.4, 45.75],
  [35.5, 46.45],
  [34.65, 46.92],
  [33.85, 47.25],
  [33.2, 47.95],
  [32.6, 48.62],
  [31.95, 49.2]
]);

const ZAGROS_PUSHTIKUH_RIDGE = buildSvgPolyline([
  [34.25, 46.05],
  [33.72, 46.45],
  [33.18, 46.95],
  [32.72, 47.42]
]);

const LAT_GRID = [31, 32, 33, 34, 35, 36];
const LNG_GRID = [43, 44, 45, 46, 47, 48, 49];

function createEraPinIcon(color: string, isSelected: boolean): L.DivIcon {
  const size = isSelected ? 34 : 26;
  const ring = isSelected
    ? `<circle cx="17" cy="17" r="15" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="1.5" />`
    : '';
  const cx = size / 2;
  const r = isSelected ? 8.5 : 6.8;

  return L.divIcon({
    className: 'wiki-leaflet-pin',
    iconSize: [size, size],
    iconAnchor: [cx, cx],
    popupAnchor: [0, -r - 4],
    html: `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" style="display:block;overflow:visible;">
      ${ring}
      <circle cx="${cx}" cy="${cx}" r="${r}" fill="${color}" stroke="#ffffff" stroke-width="${isSelected ? 2.6 : 2}" />
      <circle cx="${cx}" cy="${cx}" r="${isSelected ? 2.8 : 2}" fill="#ffffff" />
    </svg>`
  });
}

export function SitePlacesMap({
  places,
  selectedArticleId,
  highlightedDivision,
  activeEraFilter,
  compact = false,
  isAdminSession = false,
  title,
  subtitle,
  onSelectPlace,
  onSelectEraFilter,
  onOpenArticle,
  onOpenPageControl,
  onOpenFullAtlas
}: SitePlacesMapProps) {
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(
    selectedArticleId ?? places[0]?.articleId ?? null
  );
  const [mapEngine, setMapEngine] = useState<'leaflet' | 'atlas'>(
    compact ? 'atlas' : 'leaflet'
  );
  const [basemapStyle, setBasemapStyle] = useState<MapBasemapStyle>('voyager');
  const [svgZoom, setSvgZoom] = useState<number>(1);
  const [showHistoricalZones, setShowHistoricalZones] = useState<boolean>(!compact);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const zonesLayerRef = useRef<L.LayerGroup | null>(null);
  const lastFitKeyRef = useRef<string>('');

  const activeId = selectedArticleId !== undefined ? selectedArticleId : internalSelectedId;

  const activePlace = useMemo(() => {
    if (places.length === 0) return null;
    return places.find((p) => p.articleId === activeId) ?? places[0];
  }, [places, activeId]);

  const activeZoneId: AtlasZoneId | null = useMemo(() => {
    if (highlightedDivision && highlightedDivision !== 'الكل') {
      const match = ATLAS_HISTORICAL_ZONES.find(
        (z) => z.divisionName === highlightedDivision
      );
      if (match) return match.id;
    }
    return activePlace?.zoneId ?? null;
  }, [highlightedDivision, activePlace]);

  // Keep latest callbacks in refs so Leaflet event listeners never go stale
  const onSelectPlaceRef = useRef(onSelectPlace);
  const onOpenArticleRef = useRef(onOpenArticle);
  onSelectPlaceRef.current = onSelectPlace;
  onOpenArticleRef.current = onOpenArticle;

  // 1) Initialize Leaflet map instance when in 'leaflet' mode
  useEffect(() => {
    if (mapEngine !== 'leaflet' || !mapContainerRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [33.55, 45.65],
      zoom: compact ? 8 : 7,
      minZoom: 4,
      maxZoom: 17,
      zoomControl: false,
      scrollWheelZoom: !compact
    });

    const markersGroup = L.layerGroup().addTo(map);
    const zonesGroup = L.layerGroup().addTo(map);

    leafletMapRef.current = map;
    markersLayerRef.current = markersGroup;
    zonesLayerRef.current = zonesGroup;
    lastFitKeyRef.current = '';

    // Ensure tiles size correctly after mount
    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 80);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      leafletMapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
      zonesLayerRef.current = null;
    };
  }, [mapEngine, compact]);

  // 2) Update tile basemap layer when style changes
  useEffect(() => {
    const map = leafletMapRef.current;
    if (!map || mapEngine !== 'leaflet') return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const cfg = BASEMAP_TILES[basemapStyle];
    const layer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom
    });
    layer.addTo(map);
    tileLayerRef.current = layer;
  }, [basemapStyle, mapEngine]);

  // 3) Render Historical Administrative Division circles on Leaflet map
  useEffect(() => {
    const zonesGroup = zonesLayerRef.current;
    if (!zonesGroup || mapEngine !== 'leaflet') return;

    zonesGroup.clearLayers();
    if (!showHistoricalZones || compact) return;

    ATLAS_HISTORICAL_ZONES.filter((z) => z.id !== 'diaspora').forEach((zone) => {
      const isHighlighted = activeZoneId === zone.id;
      const radiusMeters = Math.round(((zone.radiusX + zone.radiusY) / 2) * 1150);
      const circle = L.circle([zone.center.lat, zone.center.lng], {
        radius: radiusMeters,
        color: isHighlighted ? '#3366cc' : '#14866d',
        weight: isHighlighted ? 2 : 1,
        opacity: isHighlighted ? 0.78 : 0.35,
        dashArray: isHighlighted ? '6 4' : '3 5',
        fillColor: isHighlighted ? '#3366cc' : '#14866d',
        fillOpacity: isHighlighted ? 0.12 : 0.03,
        interactive: false
      });
      circle.addTo(zonesGroup);
    });
  }, [showHistoricalZones, activeZoneId, mapEngine, compact]);

  // 4) Render coordinate-driven interactive pins & popups on Leaflet map
  useEffect(() => {
    const map = leafletMapRef.current;
    const markersGroup = markersLayerRef.current;
    if (!map || !markersGroup || mapEngine !== 'leaflet') return;

    markersGroup.clearLayers();

    if (places.length === 0) return;

    const coordBuckets = new Map<string, number>();

    places.forEach((place) => {
      const key = `${place.coords.lat.toFixed(3)}:${place.coords.lng.toFixed(3)}`;
      const seen = coordBuckets.get(key) ?? 0;
      coordBuckets.set(key, seen + 1);

      let lat = place.coords.lat;
      let lng = place.coords.lng;
      if (seen > 0) {
        const angle = (seen * 2.1) % (Math.PI * 2);
        lat += Math.sin(angle) * 0.035;
        lng += Math.cos(angle) * 0.035;
      }

      const isSelected = activePlace?.articleId === place.articleId;
      const eraTone = getEraColorToken(place.historicalEra);

      const marker = L.marker([lat, lng], {
        icon: createEraPinIcon(eraTone.pinFill, isSelected),
        zIndexOffset: isSelected ? 600 : 100
      });

      marker.bindTooltip(
        `<div dir="rtl"><span>${escapeHtml(place.name)}</span></div>`,
        {
          direction: 'top',
          offset: [0, isSelected ? -16 : -12],
          opacity: 0.96
        }
      );

      if (!compact) {
        const sourceLabel =
          place.coordinateSource === 'database'
            ? 'إحداثيات مخزنة في قاعدة البيانات'
            : place.coordinateSource === 'infobox'
              ? 'إحداثيات مستخلصة من بطاقة المقالة'
              : 'إحداثيات مرجعية تلقائية';

        const popupEl = document.createElement('div');
        popupEl.className = 'min-w-[215px] max-w-[260px] space-y-1.5';
        popupEl.innerHTML = `
          <div style="font-size:10.5px;font-weight:700;color:${eraTone.pinFill};">${escapeHtml(place.historicalEra)}</div>
          <div style="font-family:var(--font-editorial);font-size:16px;font-weight:700;line-height:1.3;">${escapeHtml(place.name)}</div>
          <div style="font-size:11px;color:#54595d;">${escapeHtml(place.historicalAdminDivision)}</div>
          <div dir="ltr" style="font-family:var(--font-mono-tabular);font-size:11px;padding-top:4px;border-top:1px solid #eaecf0;display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <span>${escapeHtml(place.coordinatesText)}</span>
          </div>
          <div style="font-size:10px;color:#14866d;">${escapeHtml(sourceLabel)}</div>
        `;

        if (onOpenArticleRef.current) {
          const btnWrap = document.createElement('div');
          btnWrap.style.paddingTop = '6px';
          const openBtn = document.createElement('button');
          openBtn.type = 'button';
          openBtn.textContent = 'قراءة المقالة الموثقة';
          openBtn.style.cssText =
            'width:100%;padding:5px 10px;background:#3366cc;color:#ffffff;font-size:11.5px;font-weight:700;border:none;border-radius:2px;cursor:pointer;';
          openBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            onOpenArticleRef.current?.(place.articleId);
          });
          btnWrap.appendChild(openBtn);
          popupEl.appendChild(btnWrap);
        }

        marker.bindPopup(popupEl, { maxWidth: 280 });
      }

      marker.on('click', () => {
        setInternalSelectedId(place.articleId);
        onSelectPlaceRef.current?.(place.articleId);
      });

      marker.addTo(markersGroup);
    });

    // Auto-fit bounds when the filtered set of places changes
    const fitKey = places.map((p) => `${p.articleId}:${p.coords.lat.toFixed(3)},${p.coords.lng.toFixed(3)}`).join('|');
    if (fitKey !== lastFitKeyRef.current) {
      lastFitKeyRef.current = fitKey;
      if (places.length === 1) {
        map.setView([places[0].coords.lat, places[0].coords.lng], compact ? 10 : 10, {
          animate: true
        });
      } else {
        const bounds = L.latLngBounds(
          places.map((p) => [p.coords.lat, p.coords.lng] as [number, number])
        );
        map.fitBounds(bounds, {
          padding: [42, 42],
          maxZoom: 11,
          animate: true
        });
      }
    }
  }, [places, activePlace?.articleId, mapEngine, compact]);

  // 5) Fly smoothly to newly selected place when user clicks a card or "عرض على الخريطة"
  useEffect(() => {
    const map = leafletMapRef.current;
    if (!map || mapEngine !== 'leaflet' || !selectedArticleId) return;
    const match = places.find((p) => p.articleId === selectedArticleId);
    if (!match) return;
    map.flyTo([match.coords.lat, match.coords.lng], Math.max(map.getZoom(), 9), {
      duration: 0.65
    });
  }, [selectedArticleId, places, mapEngine]);

  // Compute SVG viewBox centered on active place when zoomed in (Atlas mode)
  const viewBoxStr = useMemo(() => {
    if (svgZoom <= 1) {
      return `0 0 ${ATLAS_VIEWBOX.width} ${ATLAS_VIEWBOX.height}`;
    }
    const w = ATLAS_VIEWBOX.width / svgZoom;
    const h = ATLAS_VIEWBOX.height / svgZoom;
    const centerX = activePlace ? activePlace.svgPoint.x : ATLAS_VIEWBOX.width / 2;
    const centerY = activePlace ? activePlace.svgPoint.y : ATLAS_VIEWBOX.height / 2;
    const minX = Math.max(0, Math.min(ATLAS_VIEWBOX.width - w, centerX - w / 2));
    const minY = Math.max(0, Math.min(ATLAS_VIEWBOX.height - h, centerY - h / 2));
    return `${minX.toFixed(1)} ${minY.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
  }, [svgZoom, activePlace]);

  // Slight deterministic jitter for SVG Atlas pins
  const renderedSvgPlaces = useMemo(() => {
    const bucketCount = new Map<string, number>();
    return places.map((place) => {
      const key = `${Math.round(place.svgPoint.x / 6)}-${Math.round(place.svgPoint.y / 6)}`;
      const seen = bucketCount.get(key) ?? 0;
      bucketCount.set(key, seen + 1);
      if (seen === 0) {
        return { ...place, drawX: place.svgPoint.x, drawY: place.svgPoint.y };
      }
      const angle = (seen * 1.9) % (Math.PI * 2);
      const offset = 11 + Math.floor(seen / 3) * 6;
      return {
        ...place,
        drawX: Number((place.svgPoint.x + Math.cos(angle) * offset).toFixed(1)),
        drawY: Number((place.svgPoint.y + Math.sin(angle) * offset).toFixed(1))
      };
    });
  }, [places]);

  const uniqueErasInView = useMemo(() => {
    const map = new Map<string, number>();
    places.forEach((p) => {
      map.set(p.historicalEra, (map.get(p.historicalEra) ?? 0) + 1);
    });
    return Array.from(map.entries());
  }, [places]);

  const handlePinClick = (articleId: string) => {
    setInternalSelectedId(articleId);
    onSelectPlace?.(articleId);
  };

  const handleZoomIn = () => {
    if (mapEngine === 'leaflet' && leafletMapRef.current) {
      leafletMapRef.current.zoomIn();
    } else {
      setSvgZoom((z) => Math.min(2.4, Number((z + 0.35).toFixed(2))));
    }
  };

  const handleZoomOut = () => {
    if (mapEngine === 'leaflet' && leafletMapRef.current) {
      leafletMapRef.current.zoomOut();
    } else {
      setSvgZoom((z) => Math.max(1, Number((z - 0.35).toFixed(2))));
    }
  };

  const handleResetView = () => {
    if (mapEngine === 'leaflet' && leafletMapRef.current) {
      if (places.length > 1) {
        const bounds = L.latLngBounds(
          places.map((p) => [p.coords.lat, p.coords.lng] as [number, number])
        );
        leafletMapRef.current.fitBounds(bounds, { padding: [42, 42], maxZoom: 11 });
      } else if (places.length === 1) {
        leafletMapRef.current.setView([places[0].coords.lat, places[0].coords.lng], 10);
      } else {
        leafletMapRef.current.setView([33.55, 45.65], 7);
      }
    } else {
      setSvgZoom(1);
    }
  };

  return (
    <div
      className={`border border-[#a2a9b1] rounded-xs bg-white overflow-hidden ${
        compact ? 'text-[11px]' : 'text-xs'
      }`}
    >
      {/* Header toolbar */}
      <div className="bg-[#f8f9fa] border-b border-[#eaecf0] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="font-bold text-[#202122] flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#14866d] shrink-0" aria-hidden="true" />
            <span className="truncate">
              {title ??
                'خريطة بوابة المدن والمعالم التفاعلية — مواقع المقالات حسب الإحداثيات والحقبة التاريخية'}
            </span>
          </div>
          {subtitle && (
            <div className="text-[11px] text-[#54595d] mt-0.5 truncate">{subtitle}</div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {/* Engine switcher: Interactive Geographic Map vs Historical SVG Atlas */}
          {!compact && (
            <div
              role="group"
              aria-label="نمط عرض الخريطة"
              className="inline-flex items-center border border-[#c8ccd1] rounded-xs bg-white p-0.5"
            >
              <button
                type="button"
                onClick={() => setMapEngine('leaflet')}
                className={`px-2 py-1 rounded-xs text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition ${
                  mapEngine === 'leaflet'
                    ? 'bg-[#3366cc] text-white'
                    : 'text-[#54595d] hover:text-[#202122]'
                }`}
              >
                <Globe2 className="w-3 h-3" aria-hidden="true" />
                <span>خريطة جغرافية</span>
              </button>
              <button
                type="button"
                onClick={() => setMapEngine('atlas')}
                className={`px-2 py-1 rounded-xs text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition ${
                  mapEngine === 'atlas'
                    ? 'bg-[#3366cc] text-white'
                    : 'text-[#54595d] hover:text-[#202122]'
                }`}
              >
                <MapIcon className="w-3 h-3" aria-hidden="true" />
                <span>أطلس تاريخي</span>
              </button>
            </div>
          )}

          {/* Basemap selector when in Leaflet mode */}
          {!compact && mapEngine === 'leaflet' && (
            <select
              aria-label="طبقة الخريطة الجغرافية"
              value={basemapStyle}
              onChange={(e) => setBasemapStyle(e.target.value as MapBasemapStyle)}
              className="px-2 py-1 bg-white border border-[#c8ccd1] rounded-xs text-[11px] text-[#202122] font-semibold focus:outline-none focus:border-[#3366cc] cursor-pointer"
            >
              {(Object.keys(BASEMAP_TILES) as MapBasemapStyle[]).map((styleKey) => (
                <option key={styleKey} value={styleKey}>
                  {BASEMAP_TILES[styleKey].label}
                </option>
              ))}
            </select>
          )}

          {!compact && (
            <button
              type="button"
              onClick={() => setShowHistoricalZones((v) => !v)}
              className={`px-2 py-1 rounded-xs border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                showHistoricalZones
                  ? 'bg-[#eaf3ff] border-[#3366cc] text-[#3366cc]'
                  : 'bg-white border-[#c8ccd1] text-[#54595d] hover:text-[#202122]'
              }`}
              title="إظهار أو إخفاء نطاقات التقسيمات الإدارية التاريخية"
            >
              <Layers className="w-3 h-3" aria-hidden="true" />
              <span>التقسيمات التاريخية</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="تكبير الخريطة"
            className="p-1 bg-white hover:bg-[#eaf3ff] border border-[#c8ccd1] rounded-xs text-[#202122] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="تصغير الخريطة"
            disabled={mapEngine === 'atlas' && svgZoom <= 1}
            className="p-1 bg-white hover:bg-[#eaf3ff] disabled:opacity-45 border border-[#c8ccd1] rounded-xs text-[#202122] cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            aria-label="إعادة ضبط نطاق الخريطة"
            title="احتواء جميع المواقع الظاهرة"
            className="p-1 bg-white hover:bg-[#eaf3ff] border border-[#c8ccd1] rounded-xs text-[#54595d] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main map + optional detail pane */}
      <div className={compact ? 'block' : 'grid grid-cols-1 lg:grid-cols-12'}>
        <div
          className={`${
            compact
              ? 'w-full'
              : 'lg:col-span-8 border-b lg:border-b-0 lg:border-l border-[#eaecf0]'
          } relative bg-[#eef3f7]`}
        >
          {mapEngine === 'leaflet' ? (
            <div className="relative">
              <div
                ref={mapContainerRef}
                aria-label="خريطة جغرافية تفاعلية لمواقع مقالات بوابة المدن والمعالم"
                className={`wiki-leaflet-container w-full ${
                  compact ? 'h-[210px]' : 'h-[430px]'
                }`}
              />
              {places.length === 0 && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/80 text-xs text-[#54595d] px-4 text-center">
                  لا توجد مواقع مطابقة للتصفية التاريخية أو الإدارية الحالية لعرضها على الخريطة.
                </div>
              )}
            </div>
          ) : (
            <svg
              viewBox={viewBoxStr}
              role="img"
              aria-label="أطلس تفاعلي للمواقع والأماكن الجغرافية الفيلية في العراق وإيران"
              className={`w-full block select-none ${
                compact ? 'aspect-[16/10] max-h-[210px]' : 'aspect-[16/10] max-h-[430px]'
              }`}
            >
              <defs>
                <linearGradient id="atlasZagrosFill" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#e6e1d5" stopOpacity="0.82" />
                  <stop offset="100%" stopColor="#d9d1c0" stopOpacity="0.92" />
                </linearGradient>
                <linearGradient id="atlasMesopotamiaFill" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#f6f4ee" />
                  <stop offset="100%" stopColor="#f0ece2" />
                </linearGradient>
              </defs>

              <rect
                x={0}
                y={0}
                width={ATLAS_VIEWBOX.width}
                height={ATLAS_VIEWBOX.height}
                fill="url(#atlasMesopotamiaFill)"
              />

              <polygon
                points={`${IRAQ_IRAN_BORDER_POINTS} 800,520 800,0 260,0`}
                fill="url(#atlasZagrosFill)"
              />

              <path
                d="M 598 520 Q 650 478 725 492 L 800 520 Z"
                fill="#cfe3f4"
                stroke="#8bb8db"
                strokeWidth="1"
              />

              <g stroke="#d5dce3" strokeWidth="0.7" strokeDasharray="3 3">
                {LAT_GRID.map((lat) => {
                  const pt = projectLatLngToSvg(lat, 43);
                  return (
                    <g key={`lat-${lat}`}>
                      <line x1={0} y1={pt.y} x2={ATLAS_VIEWBOX.width} y2={pt.y} />
                      {!compact && (
                        <text
                          x={8}
                          y={pt.y - 4}
                          fill="#72777d"
                          fontSize="9"
                          fontFamily="ui-monospace, monospace"
                        >
                          {lat}°N
                        </text>
                      )}
                    </g>
                  );
                })}
                {LNG_GRID.map((lng) => {
                  const pt = projectLatLngToSvg(36, lng);
                  return (
                    <g key={`lng-${lng}`}>
                      <line x1={pt.x} y1={0} x2={pt.x} y2={ATLAS_VIEWBOX.height} />
                      {!compact && (
                        <text
                          x={pt.x + 4}
                          y={ATLAS_VIEWBOX.height - 6}
                          fill="#72777d"
                          fontSize="9"
                          fontFamily="ui-monospace, monospace"
                        >
                          {lng}°E
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>

              {showHistoricalZones &&
                ATLAS_HISTORICAL_ZONES.filter((z) => z.id !== 'diaspora').map((zone) => {
                  const center = projectLatLngToSvg(zone.center.lat, zone.center.lng);
                  const isHighlighted = activeZoneId === zone.id;
                  return (
                    <g key={zone.id}>
                      <ellipse
                        cx={center.x}
                        cy={center.y}
                        rx={zone.radiusX}
                        ry={zone.radiusY}
                        fill={isHighlighted ? '#3366cc' : '#14866d'}
                        fillOpacity={isHighlighted ? 0.14 : 0.04}
                        stroke={isHighlighted ? '#3366cc' : '#8d99a6'}
                        strokeOpacity={isHighlighted ? 0.72 : 0.35}
                        strokeWidth={isHighlighted ? 1.5 : 0.8}
                        strokeDasharray={isHighlighted ? '4 2' : '2 3'}
                      />
                      <text
                        x={center.x}
                        y={center.y + zone.radiusY - 8}
                        textAnchor="middle"
                        fill={isHighlighted ? '#1e40af' : '#64748b'}
                        fontSize={isHighlighted ? '10.5' : '9.5'}
                        fontWeight={isHighlighted ? '700' : '500'}
                      >
                        {zone.shortLabel}
                      </text>
                    </g>
                  );
                })}

              <polyline
                points={ZAGROS_RIDGE_POINTS}
                fill="none"
                stroke="#b8ab92"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray="6 4"
              />
              <polyline
                points={ZAGROS_PUSHTIKUH_RIDGE}
                fill="none"
                stroke="#b8ab92"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeDasharray="4 4"
              />

              <polyline
                points={TIGRIS_RIVER_POINTS}
                fill="none"
                stroke="#5b9bd5"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={EUPHRATES_RIVER_POINTS}
                fill="none"
                stroke="#6ea8dd"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={DIYALA_RIVER_POINTS}
                fill="none"
                stroke="#6ea8dd"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <polyline
                points={IRAQ_IRAN_BORDER_POINTS}
                fill="none"
                stroke="#8b3a3a"
                strokeWidth="1.5"
                strokeDasharray="7 4"
                strokeOpacity="0.72"
              />

              {!compact && (
                <>
                  <text
                    x={120}
                    y={215}
                    fill="#6e7680"
                    fontSize="12"
                    fontWeight="700"
                    opacity="0.7"
                  >
                    سهل وادي الرافدين (العراق)
                  </text>
                  <text
                    x={615}
                    y={140}
                    fill="#6e6556"
                    fontSize="12"
                    fontWeight="700"
                    opacity="0.75"
                  >
                    سلسلة جبال زاغروس
                  </text>
                  <text
                    x={198}
                    y={312}
                    fill="#3b7bb8"
                    fontSize="9.5"
                    fontWeight="600"
                    opacity="0.8"
                  >
                    نهر دجلة
                  </text>
                  <text
                    x={108}
                    y={360}
                    fill="#3b7bb8"
                    fontSize="9.5"
                    fontWeight="600"
                    opacity="0.8"
                  >
                    نهر الفرات
                  </text>
                </>
              )}

              {renderedSvgPlaces.map((place) => {
                const isSelected = activePlace?.articleId === place.articleId;
                const eraTone = getEraColorToken(place.historicalEra);
                const pinR = compact ? (isSelected ? 7.5 : 5.5) : isSelected ? 8.5 : 6.5;

                return (
                  <g
                    key={place.articleId}
                    transform={`translate(${place.drawX}, ${place.drawY})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${place.name} — ${place.historicalEra} — ${place.historicalAdminDivision}`}
                    onClick={() => handlePinClick(place.articleId)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handlePinClick(place.articleId);
                      }
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    {isSelected && (
                      <circle
                        r={pinR + 6}
                        fill={eraTone.pinFill}
                        fillOpacity="0.2"
                        stroke={eraTone.pinFill}
                        strokeWidth="1.2"
                      />
                    )}
                    <circle
                      r={pinR}
                      fill={eraTone.pinFill}
                      stroke="#ffffff"
                      strokeWidth={isSelected ? '2.4' : '1.8'}
                    />
                    <circle r={isSelected ? 2.5 : 1.8} fill="#ffffff" />

                    {(!compact || isSelected) && (
                      <g transform={`translate(0, ${-pinR - 7})`}>
                        <rect
                          x={-Math.min(78, Math.max(36, place.name.length * 3.6))}
                          y={-13}
                          width={Math.min(156, Math.max(72, place.name.length * 7.2))}
                          height={16}
                          rx={2}
                          fill={isSelected ? '#202122' : '#ffffff'}
                          fillOpacity={isSelected ? '0.92' : '0.9'}
                          stroke={isSelected ? eraTone.pinFill : '#a2a9b1'}
                          strokeWidth={isSelected ? '1.1' : '0.7'}
                        />
                        <text
                          x={0}
                          y={-2}
                          textAnchor="middle"
                          fill={isSelected ? '#ffffff' : '#202122'}
                          fontSize={compact ? '9.5' : '10'}
                          fontWeight={isSelected ? '700' : '600'}
                        >
                          {place.name.length > 22
                            ? `${place.name.slice(0, 21)}…`
                            : place.name}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          )}

          {/* Compact footer strip (article infobox widget) */}
          {compact && activePlace && (
            <div className="bg-[#f8f9fa] border-t border-[#eaecf0] px-3 py-2 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-mono-tabular text-[#202122]" dir="ltr">
                  {activePlace.coordinatesText}
                </span>
                <span className="text-[#14866d] font-semibold truncate">
                  {activePlace.historicalAdminDivision}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                {onOpenFullAtlas && (
                  <button
                    type="button"
                    onClick={() => onOpenFullAtlas(activePlace.articleId)}
                    className="text-[#3366cc] hover:underline font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <MapPin className="w-3 h-3" aria-hidden="true" />
                    <span>عرض في خريطة بوابة المدن والمعالم</span>
                  </button>
                )}
                <a
                  href={activePlace.openStreetMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#54595d] hover:text-[#3366cc] hover:underline inline-flex items-center gap-1"
                >
                  <span>خريطة عالمية</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}

          {/* Interactive Era Legend Bar in Full Mode */}
          {!compact && uniqueErasInView.length > 0 && (
            <div className="bg-white border-t border-[#eaecf0] px-3.5 py-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[#54595d]">
              <span className="font-bold text-[#202122]">دليل الحقب (اضغط للتصفية):</span>
              {uniqueErasInView.map(([era, count]) => {
                const tone = getEraColorToken(era);
                const isEraActive = activeEraFilter === era;
                return onSelectEraFilter ? (
                  <button
                    key={era}
                    type="button"
                    onClick={() => onSelectEraFilter(isEraActive ? 'الكل' : era)}
                    className={`inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-xs border transition cursor-pointer ${
                      isEraActive
                        ? 'bg-[#eaf3ff] border-[#3366cc] text-[#202122] font-bold'
                        : 'border-transparent hover:border-[#c8ccd1] text-[#202122]'
                    }`}
                  >
                    <span
                      className={`inline-block w-2.5 h-2.5 rounded-xs shrink-0 ${tone.dotBg}`}
                      aria-hidden="true"
                    />
                    <span>{era}</span>
                    <span className="font-mono-tabular text-[#72777d]">({count})</span>
                  </button>
                ) : (
                  <span key={era} className="inline-flex items-center gap-1.5">
                    <span
                      className={`inline-block w-2.5 h-2.5 rounded-xs shrink-0 ${tone.dotBg}`}
                      aria-hidden="true"
                    />
                    <span className="text-[#202122]">{era}</span>
                    <span className="font-mono-tabular text-[#72777d]">({count})</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Place Detail Panel (Full Mode) */}
        {!compact && (
          <aside className="lg:col-span-4 bg-white p-4 flex flex-col justify-between gap-4">
            {activePlace ? (
              <>
                <div className="space-y-3">
                  <div className="border-b border-[#eaecf0] pb-2.5">
                    <div className="text-[11px] font-semibold text-[#14866d] flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {activePlace.coordinateSource === 'database'
                          ? 'إحداثيات مخزنة مباشرة في قاعدة البيانات'
                          : activePlace.coordinateSource === 'infobox'
                            ? 'إحداثيات مستخلصة من بطاقة المقالة'
                            : 'موقع مربوط تلقائياً بخريطة الموسوعة'}
                      </span>
                    </div>
                    <h3 className="wiki-title text-xl font-bold text-[#202122] mt-1">
                      {activePlace.name}
                    </h3>
                    {activePlace.subtitle && (
                      <p className="text-xs text-[#54595d] mt-0.5 leading-relaxed">
                        {activePlace.subtitle}
                      </p>
                    )}
                  </div>

                  <dl className="space-y-2 text-xs">
                    <div className="border-b border-[#eaecf0] pb-2">
                      <dt className="text-[11px] text-[#54595d] font-semibold">
                        الحقبة الزمنية التاريخية
                      </dt>
                      <dd className="font-bold text-[#202122] mt-0.5 flex items-center gap-1.5">
                        <span
                          className={`inline-block w-2.5 h-2.5 rounded-xs shrink-0 ${
                            getEraColorToken(activePlace.historicalEra).dotBg
                          }`}
                          aria-hidden="true"
                        />
                        <span>{activePlace.historicalEra}</span>
                      </dd>
                    </div>
                    <div className="border-b border-[#eaecf0] pb-2">
                      <dt className="text-[11px] text-[#54595d] font-semibold">
                        التقسيم الإداري التاريخي
                      </dt>
                      <dd className="font-bold text-[#14866d] mt-0.5">
                        {activePlace.historicalAdminDivision}
                      </dd>
                    </div>
                    <div className="border-b border-[#eaecf0] pb-2">
                      <dt className="text-[11px] text-[#54595d] font-semibold">
                        الإحداثيات الجغرافية (coordinates)
                      </dt>
                      <dd className="font-mono-tabular text-[#202122] mt-0.5" dir="ltr">
                        {activePlace.coordinatesText}
                        <span className="text-[10.5px] text-[#72777d] ml-2">
                          ({activePlace.coords.lat.toFixed(4)}, {activePlace.coords.lng.toFixed(4)})
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[#54595d] font-semibold">
                        حالة الربط والتصنيف
                      </dt>
                      <dd className="text-[#54595d] mt-0.5">
                        {activePlace.hasExplicitEra || activePlace.hasExplicitAdminDivision
                          ? 'مُصنّف ومعتمد من لوحة تحكم الصفحة'
                          : 'تصنيف جغرافي تلقائي قابل للتخصيص من لوحة تحكم الصفحة'}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="space-y-2 pt-3 border-t border-[#eaecf0]">
                  <div className="flex flex-wrap items-center gap-2">
                    {onOpenArticle && (
                      <a
                        href={getArticlePath(activePlace.articleId)}
                        onClick={(e) => {
                          if (shouldHandleClientNavigation(e)) {
                            e.preventDefault();
                            onOpenArticle(activePlace.articleId);
                          }
                        }}
                        className="flex-1 px-3 py-2 bg-[#3366cc] hover:bg-[#2a4b8d] text-white font-bold text-xs rounded-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>اقرأ المقالة الموثقة</span>
                      </a>
                    )}
                    <a
                      href={activePlace.openStreetMapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 bg-[#f8f9fa] hover:bg-[#eaf3ff] text-[#202122] border border-[#a2a9b1] font-semibold text-xs rounded-xs inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>OpenStreetMap</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>

                  {isAdminSession && onOpenPageControl && (
                    <button
                      type="button"
                      onClick={() => onOpenPageControl(activePlace.articleId)}
                      className="w-full px-3 py-1.5 bg-white hover:bg-[#eaf3ff] text-[#3366cc] border border-[#3366cc] font-bold text-xs rounded-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>تعديل الإحداثيات والحقبة في لوحة التحكم</span>
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="py-10 text-center text-xs text-[#54595d]">
                لا توجد مواقع مطابقة للتصفية الزمنية أو الإدارية الحالية على الخريطة.
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
