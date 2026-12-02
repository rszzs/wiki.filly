import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  BookOpen,
  Compass,
  ExternalLink,
  Layers,
  Minus,
  Navigation,
  Plus,
  RotateCcw,
  Search,
  Settings,
  X
} from 'lucide-react';
import { Article } from '../types/encyclopedia';
import {
  FeyliMapLocation,
  SettlementCountry,
  SettlementKind,
  buildFeyliMapLocations
} from '../data/feyliPlacesMapData';
import { ATLAS_HISTORICAL_ZONES, AtlasZoneId } from '../utils/placeGeoClassifier';
import { getArticlePath, shouldHandleClientNavigation } from '../utils/routes';
import { useLanguage } from '../i18n/LanguageContext';
import { translateAdminDivision, translateHistoricalEra } from '../i18n/translations';

interface FeyliPlacesLeafletMapProps {
  articles: Article[];
  focusedArticleId?: string | null;
  eraFilter?: string;
  divisionFilter?: string;
  isAdminSession?: boolean;
  onSelectArticleId?: (articleId: string) => void;
  onOpenArticle: (articleId: string) => void;
  onOpenPageControl?: (articleId: string) => void;
}

type BasemapStyle = 'voyager' | 'osm' | 'topo';
type CountryFilter = 'all' | SettlementCountry;
type KindFilter = 'all' | SettlementKind;

const BASEMAPS: Record<
  BasemapStyle,
  { labelAr: string; labelEn: string; url: string; attribution: string; maxZoom: number }
> = {
  voyager: {
    labelAr: 'خريطة حديثة',
    labelEn: 'Modern',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    maxZoom: 18
  },
  osm: {
    labelAr: 'خريطة قياسية (OSM)',
    labelEn: 'Standard OSM',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 18
  },
  topo: {
    labelAr: 'تضاريس زاغروس',
    labelEn: 'Zagros Topo',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap &copy; OpenTopoMap',
    maxZoom: 16
  }
};

const KIND_STYLES: Record<
  SettlementKind,
  {
    color: string;
    labelAr: string;
    labelEn: string;
    shortAr: string;
    shortEn: string;
  }
> = {
  city: {
    color: '#1d4ed8',
    labelAr: 'مدينة وحاضرة',
    labelEn: 'Historic City',
    shortAr: 'مدن وحواضر',
    shortEn: 'Cities'
  },
  village_town: {
    color: '#0f766e',
    labelAr: 'بلدة وقرية فيلية',
    labelEn: 'Feyli Town / Village',
    shortAr: 'قرى وبلدات فيلية',
    shortEn: 'Towns & Villages'
  },
  quarter_landmark: {
    color: '#b45309',
    labelAr: 'سوق وحي ومعلم تاريخي',
    labelEn: 'Market & Quarter',
    shortAr: 'أسواق وأحياء',
    shortEn: 'Markets & Quarters'
  }
};

function normalizeQuery(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '')
    .trim();
}

function createSettlementPinIcon(kind: SettlementKind, isSelected: boolean): L.DivIcon {
  const color = KIND_STYLES[kind].color;
  const size = isSelected ? 36 : kind === 'city' ? 28 : 24;
  const cx = size / 2;

  // Distinct geometric silhouettes per settlement type (not color-only!)
  let shapeSvg = '';
  if (kind === 'city') {
    const r = isSelected ? 9 : 7.2;
    shapeSvg = `
      <circle cx="${cx}" cy="${cx}" r="${r}" fill="${color}" stroke="#ffffff" stroke-width="${isSelected ? 2.5 : 2}" />
      <circle cx="${cx}" cy="${cx}" r="${isSelected ? 3 : 2.2}" fill="#ffffff" />
    `;
  } else if (kind === 'village_town') {
    const half = isSelected ? 8.2 : 6.4;
    shapeSvg = `
      <polygon points="${cx},${cx - half} ${cx + half},${cx} ${cx},${cx + half} ${cx - half},${cx}" fill="${color}" stroke="#ffffff" stroke-width="${isSelected ? 2.3 : 1.8}" />
      <circle cx="${cx}" cy="${cx}" r="${isSelected ? 2.2 : 1.7}" fill="#ffffff" />
    `;
  } else {
    const w = isSelected ? 15 : 12;
    const offset = cx - w / 2;
    shapeSvg = `
      <rect x="${offset}" y="${offset}" width="${w}" height="${w}" rx="2.5" fill="${color}" stroke="#ffffff" stroke-width="${isSelected ? 2.3 : 1.8}" />
      <circle cx="${cx}" cy="${cx}" r="${isSelected ? 2.2 : 1.7}" fill="#ffffff" />
    `;
  }

  const halo = isSelected
    ? `<circle cx="${cx}" cy="${cx}" r="${cx - 2}" fill="${color}" fill-opacity="0.2" stroke="${color}" stroke-width="1.5" />`
    : '';

  return L.divIcon({
    className: 'wiki-leaflet-pin',
    iconSize: [size, size],
    iconAnchor: [cx, cx],
    popupAnchor: [0, -(size / 2) + 2],
    html: `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" style="display:block;overflow:visible;">${halo}${shapeSvg}</svg>`
  });
}

function buildSafePopupElement(
  loc: FeyliMapLocation,
  isEn: boolean,
  onOpenArticle: (articleId: string) => void
): HTMLElement {
  const kindInfo = KIND_STYLES[loc.kind];
  const root = document.createElement('div');
  root.className = 'min-w-[230px] max-w-[280px] space-y-2';
  root.dir = isEn ? 'ltr' : 'rtl';

  const kicker = document.createElement('div');
  kicker.style.cssText = `font-size:11px;font-weight:700;color:${kindInfo.color};`;
  kicker.textContent = `${isEn ? kindInfo.labelEn : kindInfo.labelAr} · ${isEn ? loc.regionEn : loc.regionAr}`;
  root.appendChild(kicker);

  const heading = document.createElement('div');
  heading.style.cssText =
    'font-family:var(--font-editorial);font-size:17px;font-weight:700;line-height:1.3;';
  heading.textContent = isEn ? loc.nameEn : loc.nameAr;
  root.appendChild(heading);

  const summary = document.createElement('p');
  summary.style.cssText = 'font-size:11.5px;line-height:1.55;margin:0;opacity:0.88;';
  const text = isEn ? loc.summaryEn : loc.summaryAr;
  summary.textContent = text.length > 145 ? `${text.slice(0, 142)}…` : text;
  root.appendChild(summary);

  const coordsRow = document.createElement('div');
  coordsRow.dir = 'ltr';
  coordsRow.style.cssText =
    'font-family:var(--font-mono-tabular);font-size:10.5px;padding-top:6px;border-top:1px solid #eaecf0;opacity:0.75;';
  coordsRow.textContent = loc.coordinatesText;
  root.appendChild(coordsRow);

  const articleHint = document.createElement('div');
  articleHint.style.cssText = 'font-size:10.5px;opacity:0.8;';
  articleHint.textContent = isEn
    ? `Article: ${loc.linkedArticleTitle}`
    : `المقالة المرتبطة: ${loc.linkedArticleTitle}`;
  root.appendChild(articleHint);

  const actionLink = document.createElement('a');
  actionLink.href = getArticlePath(loc.articleId);
  actionLink.textContent = isEn ? 'Open Documented Article' : 'اقرأ المقالة الموثقة';
  actionLink.style.cssText =
    'display:block;width:100%;text-align:center;padding:7px 12px;background:#3366cc;color:#ffffff;font-size:12px;font-weight:700;border-radius:2px;text-decoration:none;cursor:pointer;margin-top:6px;';
  actionLink.addEventListener('click', (ev) => {
    const isPlainLeftClick =
      ev.button === 0 && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && !ev.altKey;
    if (isPlainLeftClick) {
      ev.preventDefault();
      ev.stopPropagation();
      onOpenArticle(loc.articleId);
    }
  });
  root.appendChild(actionLink);

  return root;
}

export function FeyliPlacesLeafletMap({
  articles,
  focusedArticleId = null,
  eraFilter = 'الكل',
  divisionFilter = 'الكل',
  isAdminSession = false,
  onSelectArticleId,
  onOpenArticle,
  onOpenPageControl
}: FeyliPlacesLeafletMapProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const [countryFilter, setCountryFilter] = useState<CountryFilter>('all');
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [localSearch, setLocalSearch] = useState('');
  const [basemap, setBasemap] = useState<BasemapStyle>('voyager');
  const [showHistoricalZones, setShowHistoricalZones] = useState<boolean>(true);
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const zonesLayerRef = useRef<L.LayerGroup | null>(null);
  const markerByPointIdRef = useRef<Map<string, L.Marker>>(new Map());
  const lastFitSignatureRef = useRef<string>('');

  const onOpenArticleRef = useRef(onOpenArticle);
  const onSelectArticleIdRef = useRef(onSelectArticleId);
  onOpenArticleRef.current = onOpenArticle;
  onSelectArticleIdRef.current = onSelectArticleId;

  const allLocations = useMemo(() => buildFeyliMapLocations(articles), [articles]);

  const counts = useMemo(() => {
    let iraq = 0;
    let iran = 0;
    let city = 0;
    let village_town = 0;
    let quarter_landmark = 0;
    for (const loc of allLocations) {
      if (loc.country === 'iraq') iraq += 1;
      else iran += 1;
      if (loc.kind === 'city') city += 1;
      else if (loc.kind === 'village_town') village_town += 1;
      else quarter_landmark += 1;
    }
    return { total: allLocations.length, iraq, iran, city, village_town, quarter_landmark };
  }, [allLocations]);

  const filteredLocations = useMemo(() => {
    const q = normalizeQuery(localSearch);
    return allLocations.filter((loc) => {
      if (countryFilter !== 'all' && loc.country !== countryFilter) return false;
      if (kindFilter !== 'all' && loc.kind !== kindFilter) return false;
      if (eraFilter !== 'الكل' && loc.historicalEra !== eraFilter) return false;
      if (divisionFilter !== 'الكل' && loc.historicalAdminDivision !== divisionFilter) return false;
      if (!q) return true;
      const haystack = normalizeQuery(
        [
          loc.nameAr,
          loc.nameEn,
          loc.regionAr,
          loc.regionEn,
          loc.summaryAr,
          loc.summaryEn,
          loc.linkedArticleTitle,
          loc.historicalAdminDivision,
          loc.historicalEra,
          ...loc.notableTribesAr,
          ...loc.notableTribesEn
        ].join(' ')
      );
      return haystack.includes(q);
    });
  }, [allLocations, countryFilter, kindFilter, eraFilter, divisionFilter, localSearch]);

  // Sync external focusedArticleId (e.g. from clicking "عرض على خريطة الموقع" on a card or article infobox)
  useEffect(() => {
    if (!focusedArticleId) return;
    const match = allLocations.find((loc) => loc.articleId === focusedArticleId);
    if (match) {
      setCountryFilter('all');
      setKindFilter('all');
      setLocalSearch('');
      setSelectedPointId(match.id);
    }
  }, [focusedArticleId, allLocations]);

  const activeLocation = useMemo(() => {
    if (filteredLocations.length === 0) return null;
    if (selectedPointId) {
      const found = filteredLocations.find((l) => l.id === selectedPointId);
      if (found) return found;
    }
    return filteredLocations[0];
  }, [filteredLocations, selectedPointId]);

  const activeZoneId: AtlasZoneId | null = useMemo(() => {
    if (divisionFilter && divisionFilter !== 'الكل') {
      const match = ATLAS_HISTORICAL_ZONES.find((z) => z.divisionName === divisionFilter);
      if (match) return match.id;
    }
    return activeLocation?.zoneId ?? null;
  }, [divisionFilter, activeLocation]);

  // 1) Mount Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [33.45, 45.85],
      zoom: 7,
      minZoom: 5,
      maxZoom: 17,
      zoomControl: false,
      scrollWheelZoom: true
    });

    const zonesGroup = L.layerGroup().addTo(map);
    const markersGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    zonesLayerRef.current = zonesGroup;
    markersLayerRef.current = markersGroup;
    lastFitSignatureRef.current = '';

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    const handleResize = () => map.invalidateSize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
      zonesLayerRef.current = null;
      markerByPointIdRef.current.clear();
    };
  }, []);

  // 2) Switch tile basemap cleanly
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const cfg = BASEMAPS[basemap];
    const layer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom
    });
    layer.addTo(map);
    tileLayerRef.current = layer;
  }, [basemap]);

  // 3) Render Historical Zones overlay circles
  useEffect(() => {
    const zonesGroup = zonesLayerRef.current;
    if (!zonesGroup) return;

    zonesGroup.clearLayers();
    if (!showHistoricalZones) return;

    ATLAS_HISTORICAL_ZONES.filter((z) => z.id !== 'diaspora').forEach((zone) => {
      const isHighlighted = activeZoneId === zone.id;
      const radiusMeters = Math.round(((zone.radiusX + zone.radiusY) / 2) * 1100);
      L.circle([zone.center.lat, zone.center.lng], {
        radius: radiusMeters,
        color: isHighlighted ? '#1d4ed8' : '#0f766e',
        weight: isHighlighted ? 2 : 1,
        opacity: isHighlighted ? 0.72 : 0.3,
        dashArray: isHighlighted ? '6 4' : '3 5',
        fillColor: isHighlighted ? '#1d4ed8' : '#0f766e',
        fillOpacity: isHighlighted ? 0.1 : 0.03,
        interactive: false
      }).addTo(zonesGroup);
    });
  }, [showHistoricalZones, activeZoneId]);

  // 4) Render Leaflet pins & popups for all filtered cities & villages
  useEffect(() => {
    const map = mapRef.current;
    const markersGroup = markersLayerRef.current;
    if (!map || !markersGroup) return;

    markersGroup.clearLayers();
    markerByPointIdRef.current.clear();

    if (filteredLocations.length === 0) return;

    const coordBuckets = new Map<string, number>();

    filteredLocations.forEach((loc) => {
      const bucketKey = `${loc.coords.lat.toFixed(3)}:${loc.coords.lng.toFixed(3)}`;
      const seen = coordBuckets.get(bucketKey) ?? 0;
      coordBuckets.set(bucketKey, seen + 1);

      let lat = loc.coords.lat;
      let lng = loc.coords.lng;
      if (seen > 0) {
        const angle = (seen * 2.15) % (Math.PI * 2);
        lat += Math.sin(angle) * 0.028;
        lng += Math.cos(angle) * 0.028;
      }

      const isSelected = activeLocation?.id === loc.id;
      const marker = L.marker([lat, lng], {
        icon: createSettlementPinIcon(loc.kind, isSelected),
        zIndexOffset: isSelected ? 700 : loc.kind === 'city' ? 200 : 100
      });

      const tooltipText = isEn ? loc.nameEn : loc.nameAr;
      marker.bindTooltip(tooltipText, {
        direction: 'top',
        offset: [0, isSelected ? -17 : -12],
        opacity: 0.96
      });

      const popupNode = buildSafePopupElement(loc, isEn, (articleId) => {
        onOpenArticleRef.current(articleId);
      });
      marker.bindPopup(popupNode, { maxWidth: 295 });

      marker.on('click', () => {
        setSelectedPointId(loc.id);
        onSelectArticleIdRef.current?.(loc.articleId);
      });

      marker.addTo(markersGroup);
      markerByPointIdRef.current.set(loc.id, marker);
    });

    // Fit map bounds automatically when filtered set changes
    const signature = filteredLocations.map((l) => l.id).join('|');
    if (signature !== lastFitSignatureRef.current) {
      lastFitSignatureRef.current = signature;
      if (filteredLocations.length === 1) {
        map.setView([filteredLocations[0].coords.lat, filteredLocations[0].coords.lng], 10, {
          animate: true
        });
      } else {
        const bounds = L.latLngBounds(
          filteredLocations.map((l) => [l.coords.lat, l.coords.lng] as [number, number])
        );
        map.fitBounds(bounds, { padding: [38, 38], maxZoom: 10, animate: true });
      }
    }
  }, [filteredLocations, activeLocation?.id, isEn]);

  const handleSelectFromList = (loc: FeyliMapLocation) => {
    setSelectedPointId(loc.id);
    onSelectArticleId?.(loc.articleId);
    const map = mapRef.current;
    if (map) {
      map.flyTo([loc.coords.lat, loc.coords.lng], Math.max(map.getZoom(), 9), {
        duration: 0.6
      });
      const marker = markerByPointIdRef.current.get(loc.id);
      if (marker) {
        window.setTimeout(() => {
          marker.openPopup();
        }, 220);
      }
    }
  };

  const handleResetView = () => {
    const map = mapRef.current;
    if (!map) return;
    if (filteredLocations.length > 1) {
      const bounds = L.latLngBounds(
        filteredLocations.map((l) => [l.coords.lat, l.coords.lng] as [number, number])
      );
      map.fitBounds(bounds, { padding: [38, 38], maxZoom: 10, animate: true });
    } else if (filteredLocations.length === 1) {
      map.setView([filteredLocations[0].coords.lat, filteredLocations[0].coords.lng], 10, {
        animate: true
      });
    } else {
      map.setView([33.45, 45.85], 7, { animate: true });
    }
  };

  const hasLocalFilters =
    countryFilter !== 'all' || kindFilter !== 'all' || Boolean(localSearch.trim());

  const resetLocalFilters = () => {
    setCountryFilter('all');
    setKindFilter('all');
    setLocalSearch('');
  };

  return (
    <section
      aria-label={
        isEn
          ? 'Interactive Leaflet Map of Feyli Cities and Villages'
          : 'الخريطة التفاعلية (Leaflet) لتوزيع المدن والقرى الفيلية'
      }
      className="bg-white border border-[#a2a9b1] rounded-xs overflow-hidden"
    >
      {/* Top Toolbar: Title, Summary Metrics & Basemap Controls */}
      <div className="bg-[#f8f9fa] border-b border-[#c8ccd1] px-4 py-3.5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#54595d]">
              <Compass className="w-4 h-4 text-[#0f766e] shrink-0" aria-hidden="true" />
              <h2 className="wiki-title text-lg sm:text-xl font-bold text-[#202122]">
                {isEn
                  ? 'Interactive Map of Feyli Cities & Villages'
                  : 'خريطة توزيع المدن والقرى الفيلية التفاعلية'}
              </h2>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#54595d]">
              <span className="font-mono-tabular font-semibold text-[#202122]">
                {isEn
                  ? `${filteredLocations.length} of ${counts.total} locations`
                  : `${filteredLocations.length} من أصل ${counts.total} موقعاً`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {isEn ? `${counts.city} cities` : `${counts.city} مدينة وحاضرة`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {isEn ? `${counts.village_town} towns & villages` : `${counts.village_town} قرية وبلدة`}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isEn
                  ? 'Click any point to open its encyclopedia article'
                  : 'انقر على أي نقطة لفتح مقالتها الموسوعية مباشرة'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label={isEn ? 'Basemap style' : 'نمط الخريطة الأساسية'}
              className="inline-flex items-center gap-0.5 p-0.5 bg-white border border-[#c8ccd1] rounded-xs"
            >
              {(['voyager', 'osm', 'topo'] as BasemapStyle[]).map((styleKey) => (
                <button
                  key={styleKey}
                  type="button"
                  onClick={() => setBasemap(styleKey)}
                  className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-xs transition cursor-pointer whitespace-nowrap shrink-0 ${
                    basemap === styleKey
                      ? 'bg-[#3366cc] text-white'
                      : 'text-[#202122] hover:bg-[#f8f9fa]'
                  }`}
                >
                  {isEn ? BASEMAPS[styleKey].labelEn : BASEMAPS[styleKey].labelAr}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowHistoricalZones((v) => !v)}
              aria-pressed={showHistoricalZones}
              className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-xs border inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                showHistoricalZones
                  ? 'bg-[#e8f5f1] border-[#0f766e] text-[#0f766e]'
                  : 'bg-white border-[#c8ccd1] text-[#54595d] hover:text-[#202122]'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{isEn ? 'Historical Regions' : 'الأقاليم التاريخية'}</span>
            </button>
          </div>
        </div>

        {/* Interactive Search & Filter Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center pt-1">
          <div className="lg:col-span-4 relative">
            <Search
              className={`w-3.5 h-3.5 text-[#54595d] absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                isEn ? 'left-3' : 'right-3'
              }`}
              aria-hidden="true"
            />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder={
                isEn
                  ? 'Search city, village, district, or clan...'
                  : 'ابحث عن مدينة، قرية، ناحية، أو عشيرة...'
              }
              aria-label={isEn ? 'Search map locations' : 'البحث في مواقع الخريطة'}
              className={`w-full py-1.5 bg-white border border-[#a2a9b1] rounded-xs text-xs text-[#202122] placeholder:text-[#72777d] focus:outline-none focus:border-[#3366cc] ${
                isEn ? 'pl-8 pr-7' : 'pr-8 pl-7'
              }`}
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => setLocalSearch('')}
                aria-label={isEn ? 'Clear search' : 'مسح البحث'}
                className={`absolute top-1/2 -translate-y-1/2 text-[#72777d] hover:text-[#202122] cursor-pointer ${
                  isEn ? 'right-2.5' : 'left-2.5'
                }`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="lg:col-span-8 flex flex-wrap items-center justify-between gap-2">
            {/* Country Filter */}
            <div
              role="group"
              aria-label={isEn ? 'Filter by geographic side' : 'التصفية حسب النطاق الجغرافي'}
              className="inline-flex items-center gap-0.5 p-0.5 bg-white border border-[#c8ccd1] rounded-xs overflow-x-auto no-scrollbar"
            >
              {(
                [
                  { id: 'all', ar: `الكل (${counts.total})`, en: `All (${counts.total})` },
                  { id: 'iraq', ar: `العراق (${counts.iraq})`, en: `Iraq (${counts.iraq})` },
                  {
                    id: 'iran',
                    ar: `إيران / زاغروس (${counts.iran})`,
                    en: `Iran / Zagros (${counts.iran})`
                  }
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCountryFilter(opt.id)}
                  className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-xs transition cursor-pointer whitespace-nowrap shrink-0 font-mono-tabular ${
                    countryFilter === opt.id
                      ? 'bg-[#202122] text-white'
                      : 'text-[#202122] hover:bg-[#f8f9fa]'
                  }`}
                >
                  {isEn ? opt.en : opt.ar}
                </button>
              ))}
            </div>

            {/* Settlement Type Filter */}
            <div
              role="group"
              aria-label={isEn ? 'Filter by settlement type' : 'التصفية حسب نوع الموقع'}
              className="inline-flex items-center gap-0.5 p-0.5 bg-white border border-[#c8ccd1] rounded-xs overflow-x-auto no-scrollbar"
            >
              <button
                type="button"
                onClick={() => setKindFilter('all')}
                className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-xs transition cursor-pointer whitespace-nowrap shrink-0 ${
                  kindFilter === 'all'
                    ? 'bg-[#3366cc] text-white'
                    : 'text-[#202122] hover:bg-[#f8f9fa]'
                }`}
              >
                {isEn ? 'All Types' : 'جميع الأنواع'}
              </button>
              {(['city', 'village_town', 'quarter_landmark'] as SettlementKind[]).map((k) => {
                const info = KIND_STYLES[k];
                const isActive = kindFilter === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKindFilter(isActive ? 'all' : k)}
                    className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-xs transition cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-[#eaf3ff] text-[#1d4ed8] font-bold'
                        : 'text-[#202122] hover:bg-[#f8f9fa]'
                    }`}
                  >
                    <span
                      className="w-2 h-2 inline-block shrink-0"
                      style={{
                        backgroundColor: info.color,
                        borderRadius: k === 'city' ? '9999px' : k === 'quarter_landmark' ? '2px' : '0',
                        transform: k === 'village_town' ? 'rotate(45deg)' : undefined
                      }}
                      aria-hidden="true"
                    />
                    <span>{isEn ? info.shortEn : info.shortAr}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Workspace: Leaflet Map Canvas + Synced Explorer Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Leaflet Map Column */}
        <div className="lg:col-span-8 flex flex-col border-b lg:border-b-0 lg:border-e border-[#c8ccd1]">
          <div className="relative isolate z-0 w-full h-[390px] sm:h-[470px] lg:h-[560px] bg-[#eef2f5]">
            <div
              ref={mapContainerRef}
              className="wiki-leaflet-container w-full h-full"
              role="region"
              aria-label={
                isEn
                  ? 'Leaflet geographic map of Feyli cities and villages'
                  : 'خريطة ليفلت الجغرافية للمدن والقرى الفيلية'
              }
            />

            {/* Floating Map Zoom & Reset Controls */}
            <div
              className={`absolute top-3 z-[400] flex flex-col bg-white/95 border border-[#a2a9b1] rounded-xs shadow-sm overflow-hidden ${
                isEn ? 'right-3' : 'left-3'
              }`}
            >
              <button
                type="button"
                onClick={() => mapRef.current?.zoomIn()}
                aria-label={isEn ? 'Zoom in' : 'تكبير الخريطة'}
                title={isEn ? 'Zoom in' : 'تكبير'}
                className="w-9 h-9 flex items-center justify-center text-[#202122] hover:bg-[#eaf3ff] hover:text-[#3366cc] border-b border-[#eaecf0] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => mapRef.current?.zoomOut()}
                aria-label={isEn ? 'Zoom out' : 'تصغير الخريطة'}
                title={isEn ? 'Zoom out' : 'تصغير'}
                className="w-9 h-9 flex items-center justify-center text-[#202122] hover:bg-[#eaf3ff] hover:text-[#3366cc] border-b border-[#eaecf0] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                aria-label={isEn ? 'Fit all visible points' : 'إعادة ضبط حدود الخريطة'}
                title={isEn ? 'Fit all points' : 'عرض جميع النقاط'}
                className="w-9 h-9 flex items-center justify-center text-[#202122] hover:bg-[#eaf3ff] hover:text-[#3366cc] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Explicit Accessible Map Legend Strip (Shape + Color + Text — Never Color-Only) */}
          <div className="bg-[#f8f9fa] border-t border-[#eaecf0] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#54595d]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[#202122] font-medium">
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                  style={{ backgroundColor: KIND_STYLES.city.color }}
                  aria-hidden="true"
                />
                <span>{isEn ? 'Circle: Historic City' : 'دائرة: مدينة وحاضرة'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#202122] font-medium">
                <span
                  className="w-2.5 h-2.5 inline-block shrink-0 rotate-45"
                  style={{ backgroundColor: KIND_STYLES.village_town.color }}
                  aria-hidden="true"
                />
                <span>{isEn ? 'Diamond: Feyli Village / Town' : 'مُعيّن: قرية وبلدة فيلية'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#202122] font-medium">
                <span
                  className="w-2.5 h-2.5 rounded-[2px] inline-block shrink-0"
                  style={{ backgroundColor: KIND_STYLES.quarter_landmark.color }}
                  aria-hidden="true"
                />
                <span>{isEn ? 'Square: Market / Quarter' : 'مربع: سوق وحي ومعلم'}</span>
              </span>
            </div>

            {hasLocalFilters && (
              <button
                type="button"
                onClick={resetLocalFilters}
                className="text-[#3366cc] hover:underline font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>{isEn ? 'Reset map filters' : 'إعادة ضبط فلاتر الخريطة'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Synchronized Explorer Sidebar: Active Point Details + Interactive Directory */}
        <aside className="lg:col-span-4 flex flex-col bg-white lg:h-[602px]">
          {/* Selected Settlement Spotlight */}
          <div className="p-4 border-b border-[#c8ccd1] bg-[#fcfcfc] space-y-3 shrink-0">
            {activeLocation ? (
              <>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className="font-bold"
                      style={{ color: KIND_STYLES[activeLocation.kind].color }}
                    >
                      {isEn
                        ? KIND_STYLES[activeLocation.kind].labelEn
                        : KIND_STYLES[activeLocation.kind].labelAr}
                    </span>
                    <span className="font-mono-tabular text-[#54595d]" dir="ltr">
                      {activeLocation.coordinatesText}
                    </span>
                  </div>

                  <h3 className="wiki-title text-lg font-bold text-[#202122] leading-snug">
                    {isEn ? activeLocation.nameEn : activeLocation.nameAr}
                  </h3>

                  <div className="text-[11px] text-[#54595d] flex flex-wrap items-center gap-1.5">
                    <span className="font-medium text-[#202122]">
                      {isEn ? activeLocation.regionEn : activeLocation.regionAr}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {translateAdminDivision(activeLocation.historicalAdminDivision, lang)}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-[#202122] leading-relaxed line-clamp-3">
                  {isEn ? activeLocation.summaryEn : activeLocation.summaryAr}
                </p>

                {(isEn ? activeLocation.notableTribesEn : activeLocation.notableTribesAr).length >
                  0 && (
                  <div className="text-[11px] text-[#54595d] leading-relaxed">
                    <span className="font-bold text-[#202122]">
                      {isEn ? 'Notable Tribes: ' : 'أبرز العشائر والتجمعات: '}
                    </span>
                    <span>
                      {(isEn ? activeLocation.notableTribesEn : activeLocation.notableTribesAr).join(
                        ' · '
                      )}
                    </span>
                  </div>
                )}

                <div className="text-[11px] text-[#54595d] pt-1 border-t border-[#eaecf0]">
                  <span className="font-semibold text-[#202122]">
                    {isEn ? 'Era: ' : 'الحقبة: '}
                  </span>
                  <span>{translateHistoricalEra(activeLocation.historicalEra, lang)}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={getArticlePath(activeLocation.articleId)}
                    onClick={(e) => {
                      if (shouldHandleClientNavigation(e)) {
                        e.preventDefault();
                        onOpenArticle(activeLocation.articleId);
                      }
                    }}
                    className="flex-1 px-3 py-2 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-bold rounded-xs inline-flex items-center justify-center gap-1.5 transition whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{isEn ? 'Read Article' : 'اقرأ المقالة الموثقة'}</span>
                  </a>

                  <a
                    href={activeLocation.openStreetMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-2 bg-white hover:bg-[#eaf3ff] text-[#202122] border border-[#a2a9b1] text-xs font-semibold rounded-xs inline-flex items-center gap-1 transition whitespace-nowrap shrink-0"
                    title="OpenStreetMap"
                  >
                    <span>OSM</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>

                  {isAdminSession && onOpenPageControl && activeLocation.hasDedicatedArticle && (
                    <button
                      type="button"
                      onClick={() => onOpenPageControl(activeLocation.articleId)}
                      title={
                        isEn ? 'Edit coordinates & era in control panel' : 'تعديل الإحداثيات والحقبة'
                      }
                      aria-label={
                        isEn ? 'Edit coordinates & era in control panel' : 'تعديل الإحداثيات والحقبة'
                      }
                      className="px-2.5 py-2 bg-white hover:bg-[#e8f5f1] text-[#0f766e] border border-[#0f766e]/50 rounded-xs inline-flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="py-6 text-center space-y-2">
                <p className="text-xs font-semibold text-[#202122]">
                  {isEn
                    ? 'No cities or villages match the current filters.'
                    : 'لا توجد مدن أو قرى مطابقة للتصفية الحالية.'}
                </p>
                {hasLocalFilters && (
                  <button
                    type="button"
                    onClick={resetLocalFilters}
                    className="px-3 py-1.5 bg-white hover:bg-[#eaf3ff] text-[#3366cc] border border-[#a2a9b1] rounded-xs text-xs font-semibold cursor-pointer"
                  >
                    {isEn ? 'Show all locations' : 'عرض جميع المواقع'}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Scrollable Quick-Jump List of Cities & Villages */}
          <div className="px-3.5 py-2 bg-[#f8f9fa] border-b border-[#eaecf0] flex items-center justify-between text-[11px] text-[#54595d] shrink-0">
            <span className="font-bold text-[#202122]">
              {isEn ? 'Cities & Villages Index' : 'دليل المدن والقرى على الخريطة'}
            </span>
            <span className="font-mono-tabular">({filteredLocations.length})</span>
          </div>

          <ul
            aria-label={isEn ? 'Map settlements index' : 'فهرس المدن والقرى الفيلية'}
            className="flex-1 overflow-y-auto divide-y divide-[#eaecf0] max-h-[300px] lg:max-h-none"
          >
            {filteredLocations.map((loc) => {
              const isSelected = activeLocation?.id === loc.id;
              const kindStyle = KIND_STYLES[loc.kind];
              return (
                <li
                  key={loc.id}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 transition-colors ${
                    isSelected ? 'bg-[#eaf3ff]' : 'hover:bg-[#f8f9fa]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectFromList(loc)}
                    className="flex-1 min-w-0 text-start cursor-pointer group"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 shrink-0"
                        style={{
                          backgroundColor: kindStyle.color,
                          borderRadius:
                            loc.kind === 'city'
                              ? '9999px'
                              : loc.kind === 'quarter_landmark'
                                ? '2px'
                                : '0',
                          transform: loc.kind === 'village_town' ? 'rotate(45deg)' : undefined
                        }}
                        aria-hidden="true"
                      />
                      <span
                        className={`text-xs truncate ${
                          isSelected
                            ? 'font-bold text-[#1d4ed8]'
                            : 'font-semibold text-[#202122] group-hover:text-[#3366cc]'
                        }`}
                      >
                        {isEn ? loc.nameEn : loc.nameAr}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#54595d] truncate ps-4">
                      {isEn ? loc.regionEn : loc.regionAr}
                      <span aria-hidden="true"> · </span>
                      <span>{isEn ? kindStyle.labelEn : kindStyle.labelAr}</span>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSelectFromList(loc)}
                      title={isEn ? 'Locate on map' : 'التركيز على الخريطة'}
                      aria-label={
                        isEn
                          ? `Locate ${loc.nameEn} on map`
                          : `التركيز على ${loc.nameAr} في الخريطة`
                      }
                      className="w-7 h-7 flex items-center justify-center rounded-xs text-[#54595d] hover:text-[#0f766e] hover:bg-white cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <a
                      href={getArticlePath(loc.articleId)}
                      onClick={(e) => {
                        if (shouldHandleClientNavigation(e)) {
                          e.preventDefault();
                          onOpenArticle(loc.articleId);
                        }
                      }}
                      title={
                        isEn
                          ? `Read article: ${loc.linkedArticleTitle}`
                          : `فتح المقالة: ${loc.linkedArticleTitle}`
                      }
                      aria-label={
                        isEn
                          ? `Read article for ${loc.nameEn}`
                          : `فتح مقالة ${loc.nameAr}`
                      }
                      className="w-7 h-7 flex items-center justify-center rounded-xs text-[#3366cc] hover:bg-white"
                    >
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </section>
  );
}
