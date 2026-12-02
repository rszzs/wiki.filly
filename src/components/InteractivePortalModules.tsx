import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  Compass,
  ExternalLink,
  FileText,
  Film,
  Globe2,
  Image as ImageIcon,
  Landmark,
  Languages,
  Layers,
  LayoutGrid,
  MapPin,
  Music,
  Play,
  Plus,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  Table2,
  Trash2,
  Users,
  Video,
  X
} from 'lucide-react';
import {
  FEYLI_DICTIONARY_ENTRIES,
  FEYLI_DICTIONARY_METADATA
} from '../data/feyliDictionaryData';
import {
  FEYLI_CITIES_AND_LANDMARKS,
  FEYLI_CULTURAL_HERITAGE_ITEMS,
  FEYLI_GEOGRAPHY_DIASPORA,
  FEYLI_GEOGRAPHY_IRAN,
  FEYLI_GEOGRAPHY_IRAQ,
  FEYLI_HISTORICAL_DOCUMENTS,
  FEYLI_PERSONALITIES_DIRECTORY,
  FEYLI_TIMELINE_ERAS,
  FEYLI_TIMELINE_MILESTONES,
  FEYLI_TRIBAL_HIERARCHY,
  FEYLI_TRIBES_DIRECTORY,
  TimelineEraId
} from '../data/feyliPortalsDataset';
import {
  FEYLI_MARTYRS_RECORDS,
  FEYLI_TRIBES_HIERARCHY_TREE
} from '../services/wikiDataAdapter';
import {
  Article,
  MEDIA_SUBCATEGORIES,
  MediaGalleryItem,
  MediaSubcategory,
  MediaType,
  PORTAL_SUBCATEGORY_SUGGESTIONS,
  WikiPortal
} from '../types/encyclopedia';
import {
  getAllAvailableHistoricalDivisions,
  getAllAvailablePlaceEras,
  isPlacePortalArticle,
  resolvePlaceGeoProfile
} from '../utils/placeGeoClassifier';
import {
  getArticlePath,
  getPortalPath,
  shouldHandleClientNavigation
} from '../utils/routes';
import {
  extractYoutubeId,
  sanitizeImageUrl,
  validateMediaUrl
} from '../utils/storage';
import { FeyliPlacesLeafletMap } from './FeyliPlacesLeafletMap';
import { CURATED_FEYLI_SETTLEMENTS } from '../data/feyliPlacesMapData';
import { PortraitMedallion } from './PortraitMedallion';

function normalizeSearch(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');
}

/* ============================================================================
 * 1. بوابة العشائر والأنساب التفاعلية (الدول ← المحافظات ← أسماء العشائر)
 * ============================================================================ */

interface TribesPortalViewProps {
  initialSubcategory?: string;
  onOpenArticle: (id: string) => void;
}

const TRIBE_REGION_FILTERS = [
  'الكل',
  'بغداد',
  'ديالى',
  'واسط',
  'ميسان',
  'إيلام',
  'كرمانشاه',
  'كردستان'
] as const;

export function TribesPortalView({
  initialSubcategory,
  onOpenArticle
}: TribesPortalViewProps) {
  const [activeTab, setActiveTab] = useState<'tree' | 'tribes' | 'hierarchy'>(() => {
    if (initialSubcategory === 'البنية الاجتماعية') return 'hierarchy';
    if (
      initialSubcategory === 'العراق' ||
      initialSubcategory === 'إيران' ||
      initialSubcategory === 'الشتات والمهجر'
    ) {
      return 'tree';
    }
    return 'tree';
  });
  const [selectedCountryId, setSelectedCountryId] = useState<'iraq' | 'iran' | 'diaspora'>(
    () => {
      if (initialSubcategory === 'إيران') return 'iran';
      if (initialSubcategory === 'الشتات والمهجر') return 'diaspora';
      return 'iraq';
    }
  );
  const [selectedGovId, setSelectedGovId] = useState<string>(
    FEYLI_TRIBES_HIERARCHY_TREE[0]?.governorates[0]?.id ?? ''
  );
  const [regionFilter, setRegionFilter] = useState<string>('الكل');
  const [searchQuery, setSearchQuery] = useState('');
  const [layoutMode, setLayoutMode] = useState<'cards' | 'table'>('cards');

  useEffect(() => {
    if (!initialSubcategory || initialSubcategory === 'الكل') return;
    if (initialSubcategory === 'البنية الاجتماعية') {
      setActiveTab('hierarchy');
    } else if (initialSubcategory === 'العراق') {
      setActiveTab('tree');
      setSelectedCountryId('iraq');
    } else if (initialSubcategory === 'إيران') {
      setActiveTab('tree');
      setSelectedCountryId('iran');
    } else if (initialSubcategory === 'الشتات والمهجر') {
      setActiveTab('tree');
      setSelectedCountryId('diaspora');
    }
  }, [initialSubcategory]);

  const activeCountryNode = useMemo(
    () =>
      FEYLI_TRIBES_HIERARCHY_TREE.find((c) => c.id === selectedCountryId) ??
      FEYLI_TRIBES_HIERARCHY_TREE[0],
    [selectedCountryId]
  );

  useEffect(() => {
    if (!activeCountryNode) return;
    const stillValid = activeCountryNode.governorates.some((g) => g.id === selectedGovId);
    if (!stillValid) {
      setSelectedGovId(activeCountryNode.governorates[0]?.id ?? '');
    }
  }, [activeCountryNode, selectedGovId]);

  const activeGovNode = useMemo(
    () =>
      activeCountryNode?.governorates.find((g) => g.id === selectedGovId) ??
      activeCountryNode?.governorates[0],
    [activeCountryNode, selectedGovId]
  );

  const normalizedQuery = useMemo(() => normalizeSearch(searchQuery), [searchQuery]);

  const filteredTribes = useMemo(() => {
    return FEYLI_TRIBES_DIRECTORY.filter((tribe) => {
      if (regionFilter !== 'الكل') {
        const regionHaystack = normalizeSearch(
          [...tribe.iraqRegions, ...tribe.iranRegions].join(' ')
        );
        if (!regionHaystack.includes(normalizeSearch(regionFilter))) {
          return false;
        }
      }
      if (!normalizedQuery) return true;
      const haystack = normalizeSearch(
        [
          tribe.name,
          tribe.type,
          ...tribe.subClans,
          ...tribe.iraqRegions,
          ...tribe.iranRegions,
          tribe.notes
        ].join(' ')
      );
      return haystack.includes(normalizedQuery);
    });
  }, [regionFilter, normalizedQuery]);

  return (
    <div className="space-y-5">
      <section className="bg-[#f8f9fa] border border-[#c8ccd1] rounded p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#eaecf0] pb-3.5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#54595d]">
              <Compass className="w-4 h-4 text-[#3366cc] shrink-0" aria-hidden="true" />
              <span className="font-semibold text-[#202122]">
                دليل العشائر والتراتب القبلي الفيلي
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {FEYLI_TRIBES_DIRECTORY.length} قبيلة وتجمعاً
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {FEYLI_TRIBAL_HIERARCHY.length} مستويات هرمية تقليدية
              </span>
            </div>
            <p className="text-xs text-[#54595d] leading-relaxed">
              تصفح خريطة القبائل والعشائر الفيلية وتفرعاتها وتوزعها بين العراق وإيران، أو استعرض سلم التراتب الاجتماعي التقليدي من القبيلة الكبرى (إيل) حتى أصغر وحدة سكنية (كرنگ).
            </p>
          </div>

          <div
            role="tablist"
            aria-label="أقسام دليل العشائر"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#c8ccd1] rounded-xs self-start lg:self-auto shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'tree'}
              onClick={() => setActiveTab('tree')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xs transition cursor-pointer whitespace-nowrap ${
                activeTab === 'tree'
                  ? 'bg-[#3366cc] text-white'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              الدول ← المحافظات ← العشائر
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'tribes'}
              onClick={() => setActiveTab('tribes')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xs transition cursor-pointer whitespace-nowrap ${
                activeTab === 'tribes'
                  ? 'bg-[#3366cc] text-white'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              القبائل والعشائر ({FEYLI_TRIBES_DIRECTORY.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'hierarchy'}
              onClick={() => setActiveTab('hierarchy')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xs transition cursor-pointer whitespace-nowrap ${
                activeTab === 'hierarchy'
                  ? 'bg-[#3366cc] text-white'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              التراتب القبلي ({FEYLI_TRIBAL_HIERARCHY.length})
            </button>
          </div>
        </div>

        {activeTab === 'tree' && activeCountryNode && (
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-[#54595d] ml-1">
                المستوى الأول (الدولة):
              </span>
              {FEYLI_TRIBES_HIERARCHY_TREE.map((country) => {
                const isSelected = country.id === activeCountryNode.id;
                return (
                  <button
                    key={country.id}
                    type="button"
                    onClick={() => setSelectedCountryId(country.id)}
                    className={`px-3 py-1.5 text-xs rounded-xs border transition cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#3366cc] border-[#3366cc] text-white font-bold'
                        : 'bg-white border-[#c8ccd1] text-[#202122] hover:border-[#3366cc] hover:text-[#3366cc]'
                    }`}
                  >
                    {country.name} ({country.governorates.length})
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[#54595d] leading-relaxed">
              {activeCountryNode.summary}
            </p>
          </div>
        )}

        {activeTab === 'tribes' && (
          <>
            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-[#54595d] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث باسم القبيلة، فخذ فرعي، أو مدينة (مثال: الملكشاهية، القره لوس، مندلي، بدرة)..."
                  aria-label="البحث في دليل العشائر الفيلية"
                  className="w-full pr-9 pl-8 py-2 bg-white border border-[#a2a9b1] rounded text-xs sm:text-sm text-[#202122] placeholder:text-[#72777d] focus:outline-none focus:border-[#3366cc]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="مسح البحث"
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#72777d] hover:text-[#202122] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#c8ccd1] rounded shrink-0 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setLayoutMode('cards')}
                  className={`px-2.5 py-1 text-xs rounded transition cursor-pointer inline-flex items-center gap-1 ${
                    layoutMode === 'cards'
                      ? 'bg-[#eaf3ff] text-[#3366cc] font-bold'
                      : 'text-[#54595d] hover:text-[#202122]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>بطاقات</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutMode('table')}
                  className={`px-2.5 py-1 text-xs rounded transition cursor-pointer inline-flex items-center gap-1 ${
                    layoutMode === 'table'
                      ? 'bg-[#eaf3ff] text-[#3366cc] font-bold'
                      : 'text-[#54595d] hover:text-[#202122]'
                  }`}
                >
                  <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>جدول</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-bold text-[#54595d] ml-1">
                التوزع الجغرافي:
              </span>
              {TRIBE_REGION_FILTERS.map((region) => {
                const isActive = regionFilter === region;
                return (
                  <button
                    key={region}
                    type="button"
                    onClick={() => setRegionFilter(region)}
                    className={`px-2.5 py-1 text-xs rounded border transition cursor-pointer ${
                      isActive
                        ? 'bg-[#3366cc] border-[#3366cc] text-white font-bold'
                        : 'bg-white border-[#c8ccd1] text-[#202122] hover:border-[#3366cc] hover:text-[#3366cc]'
                    }`}
                  >
                    {region}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>

      {activeTab === 'tree' && activeCountryNode ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* المستوى الثاني: المحافظات والأقاليم */}
          <aside className="lg:col-span-4 bg-white border border-[#a2a9b1] rounded-xs overflow-hidden">
            <div className="bg-[#f8f9fa] border-b border-[#eaecf0] px-3.5 py-2.5 flex items-center justify-between">
              <h2 className="text-xs font-bold text-[#202122]">
                المستوى الثاني: المحافظات في {activeCountryNode.name}
              </h2>
              <span className="font-mono-tabular text-[11px] text-[#54595d]">
                {activeCountryNode.governorates.length}
              </span>
            </div>
            <div className="divide-y divide-[#eaecf0]">
              {activeCountryNode.governorates.map((gov) => {
                const isSelected = activeGovNode?.id === gov.id;
                return (
                  <button
                    key={gov.id}
                    type="button"
                    onClick={() => setSelectedGovId(gov.id)}
                    className={`w-full text-right px-3.5 py-2.5 text-xs transition cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-[#eaf3ff] text-[#202122] font-bold'
                        : 'hover:bg-[#f8f9fa] text-[#202122]'
                    }`}
                  >
                    <span className="truncate">{gov.name}</span>
                    <span className="font-mono-tabular text-[11px] text-[#54595d] shrink-0">
                      {gov.tribes.length} عشيرة
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* المستوى الثالث: أسماء العشائر داخل المحافظة المختارة */}
          <section className="lg:col-span-8 bg-white border border-[#a2a9b1] rounded-xs p-4 sm:p-5 space-y-4">
            {activeGovNode && (
              <>
                <div className="border-b border-[#eaecf0] pb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold text-[#14866d]">
                      {activeCountryNode.name} · المستوى الثالث: أسماء العشائر
                    </div>
                    <h2 className="wiki-title text-xl font-bold text-[#202122] mt-0.5">
                      {activeGovNode.name}
                    </h2>
                  </div>
                  {activeGovNode.articleId && (
                    <a
                      href={getArticlePath(activeGovNode.articleId)}
                      onClick={(e) => {
                        if (shouldHandleClientNavigation(e)) {
                          e.preventDefault();
                          onOpenArticle(activeGovNode.articleId!);
                        }
                      }}
                      className="text-xs font-bold text-[#3366cc] hover:underline"
                    >
                      مقالة التوزيع الجغرافي للمنطقة
                    </a>
                  )}
                </div>

                {activeGovNode.character && (
                  <p className="text-xs text-[#202122] leading-relaxed bg-[#f8f9fa] border border-[#eaecf0] rounded-xs p-3">
                    {activeGovNode.character}
                  </p>
                )}

                {activeGovNode.areas.length > 0 && (
                  <div className="text-xs leading-relaxed">
                    <span className="font-bold text-[#202122]">المناطق والمدن والأحياء: </span>
                    <span className="text-[#54595d]">{activeGovNode.areas.join(' · ')}</span>
                  </div>
                )}

                <div className="space-y-2.5 pt-2 border-t border-[#eaecf0]">
                  <div className="text-xs font-bold text-[#202122]">
                    العشائر والقبائل الموثقة في {activeGovNode.name} ({activeGovNode.tribes.length}):
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeGovNode.tribes.map((leaf) => {
                      const targetId = leaf.articleId || leaf.tribeRecord?.articleId;
                      return (
                        <article
                          key={`${activeGovNode.id}-${leaf.name}`}
                          className="border border-[#c8ccd1] rounded-xs p-3 bg-[#fcfcfc] hover:border-[#3366cc] transition space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            {targetId ? (
                              <a
                                href={getArticlePath(targetId)}
                                onClick={(e) => {
                                  if (shouldHandleClientNavigation(e)) {
                                    e.preventDefault();
                                    onOpenArticle(targetId);
                                  }
                                }}
                                className="font-bold text-sm text-[#3366cc] hover:underline"
                              >
                                {leaf.name}
                              </a>
                            ) : (
                              <span className="font-bold text-sm text-[#202122]">
                                {leaf.name}
                              </span>
                            )}
                            {leaf.tribeRecord && (
                              <span className="text-[10.5px] text-[#14866d] font-medium shrink-0">
                                {leaf.tribeRecord.type}
                              </span>
                            )}
                          </div>
                          {leaf.tribeRecord?.subClans &&
                            leaf.tribeRecord.subClans.length > 0 && (
                              <div className="text-[11px] text-[#54595d] leading-relaxed">
                                <strong>الأفخاذ: </strong>
                                {leaf.tribeRecord.subClans.slice(0, 6).join(' · ')}
                              </div>
                            )}
                          {leaf.tribeRecord?.notes && (
                            <p className="text-[11px] text-[#54595d] line-clamp-2 leading-relaxed">
                              {leaf.tribeRecord.notes}
                            </p>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      ) : activeTab === 'hierarchy' ? (
        <section className="bg-white border border-[#a2a9b1] rounded overflow-hidden">
          <div className="bg-[#f8f9fa] border-b border-[#eaecf0] px-4 py-2.5 flex items-center justify-between">
            <h2 className="wiki-title text-base font-bold text-[#202122]">
              التراتب الاجتماعي والقبلي التقليدي في بشتكوه والشريط الحدودي
            </h2>
            <a
              href={getArticlePath('feyli-tribes-structure')}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  onOpenArticle('feyli-tribes-structure');
                }
              }}
              className="text-xs font-semibold text-[#3366cc] hover:underline"
            >
              اقرأ دراسة البنية القبلية كاملة
            </a>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm border-collapse">
              <thead className="bg-[#f8f9fa] border-b border-[#eaecf0] text-[#54595d] text-xs">
                <tr>
                  <th className="py-2.5 px-4 text-right font-bold w-24">المستوى</th>
                  <th className="py-2.5 px-4 text-right font-bold w-44">المصطلح التراثي</th>
                  <th className="py-2.5 px-4 text-right font-bold">الدلالة والتنظيم الاجتماعي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaecf0]">
                {FEYLI_TRIBAL_HIERARCHY.map((item) => (
                  <tr key={item.level} className="hover:bg-[#f8f9fa]">
                    <td className="py-3 px-4 font-mono-tabular font-bold text-[#3366cc]">
                      المستوى {item.level}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#202122] text-sm sm:text-base">
                      {item.term}
                    </td>
                    <td className="py-3 px-4 text-[#202122] leading-relaxed">
                      {item.meaning}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : filteredTribes.length === 0 ? (
        <div className="p-8 text-center border border-[#eaecf0] rounded bg-[#f8f9fa] text-xs text-[#54595d]">
          لا توجد قبائل أو عشائر مطابقة لمعايير البحث الحالية.
        </div>
      ) : layoutMode === 'table' ? (
        <section className="bg-white border border-[#a2a9b1] rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-[#f8f9fa] border-b border-[#eaecf0] text-[#54595d]">
                <tr>
                  <th className="py-2.5 px-3 text-right font-bold">القبيلة / العشيرة</th>
                  <th className="py-2.5 px-3 text-right font-bold">الفروع والعشائر الفرعية</th>
                  <th className="py-2.5 px-3 text-right font-bold">مناطق العراق</th>
                  <th className="py-2.5 px-3 text-right font-bold">مناطق إيران</th>
                  <th className="py-2.5 px-3 text-left font-bold w-28">المقالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaecf0]">
                {filteredTribes.map((tribe) => (
                  <tr key={tribe.id} className="hover:bg-[#f8f9fa] align-top">
                    <td className="py-3 px-3">
                      <div className="font-bold text-[#202122] text-sm">{tribe.name}</div>
                      <div className="text-[11px] text-[#14866d] mt-0.5">{tribe.type}</div>
                    </td>
                    <td className="py-3 px-3 text-[#202122] leading-relaxed max-w-xs">
                      {tribe.subClans.length > 0 ? tribe.subClans.join(' · ') : '—'}
                    </td>
                    <td className="py-3 px-3 text-[#202122] leading-relaxed max-w-xs">
                      {tribe.iraqRegions.length > 0 ? tribe.iraqRegions.join(' · ') : '—'}
                    </td>
                    <td className="py-3 px-3 text-[#54595d] leading-relaxed max-w-xs">
                      {tribe.iranRegions.length > 0 ? tribe.iranRegions.join(' · ') : '—'}
                    </td>
                    <td className="py-3 px-3 text-left">
                      <a
                        href={getArticlePath(tribe.articleId)}
                        onClick={(e) => {
                          if (shouldHandleClientNavigation(e)) {
                            e.preventDefault();
                            onOpenArticle(tribe.articleId);
                          }
                        }}
                        className="text-[#3366cc] font-bold hover:underline whitespace-nowrap"
                      >
                        اقرأ المقالة
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTribes.map((tribe) => (
            <article
              key={tribe.id}
              className="bg-white border border-[#a2a9b1] rounded-xs p-4 flex flex-col justify-between gap-3 hover:border-[#3366cc] transition"
            >
              <div className="space-y-2.5">
                <div className="border-b border-[#eaecf0] pb-2">
                  <div className="text-[11px] font-semibold text-[#14866d]">
                    {tribe.type}
                  </div>
                  <h3 className="wiki-title text-lg font-bold text-[#202122] mt-0.5">
                    <a
                      href={getArticlePath(tribe.articleId)}
                      onClick={(e) => {
                        if (shouldHandleClientNavigation(e)) {
                          e.preventDefault();
                          onOpenArticle(tribe.articleId);
                        }
                      }}
                      className="text-[#3366cc] hover:underline"
                    >
                      {tribe.name}
                    </a>
                  </h3>
                </div>

                <p className="text-xs text-[#202122] leading-relaxed">{tribe.notes}</p>

                {tribe.subClans.length > 0 && (
                  <div className="text-xs leading-relaxed">
                    <span className="font-bold text-[#202122]">الفروع والعشائر: </span>
                    <span className="text-[#54595d]">{tribe.subClans.join(' · ')}</span>
                  </div>
                )}

                <div className="space-y-1 pt-1 border-t border-[#eaecf0] text-xs">
                  {tribe.iraqRegions.length > 0 && (
                    <div>
                      <span className="font-bold text-[#202122]">في العراق: </span>
                      <span className="text-[#54595d]">{tribe.iraqRegions.join(' · ')}</span>
                    </div>
                  )}
                  {tribe.iranRegions.length > 0 && (
                    <div>
                      <span className="font-bold text-[#202122]">في إيران: </span>
                      <span className="text-[#54595d]">{tribe.iranRegions.join(' · ')}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-[#eaecf0] flex justify-end">
                <a
                  href={getArticlePath(tribe.articleId)}
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      onOpenArticle(tribe.articleId);
                    }
                  }}
                  className="text-xs font-bold text-[#3366cc] hover:underline inline-flex items-center gap-1"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>اقرأ المقالة الموثقة</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. بوابة الأماكن والمدن — أطلس التوزيع الجغرافي (wiki_feyli_geography.json)
 * ============================================================================ */

interface GeographyPortalViewProps {
  articles?: Article[];
  focusedMapArticleId?: string | null;
  externalEraFilter?: string;
  onChangeEraFilter?: (era: string) => void;
  isAdminSession?: boolean;
  onOpenArticle: (id: string) => void;
  onOpenPageControl?: (id: string) => void;
}

export function GeographyPortalView({
  articles = [],
  focusedMapArticleId = null,
  externalEraFilter,
  onChangeEraFilter,
  isAdminSession = false,
  onOpenArticle,
  onOpenPageControl
}: GeographyPortalViewProps) {
  const [regionTab, setRegionTab] = useState<'map' | 'cities' | 'iraq' | 'iran' | 'diaspora'>(
    'map'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [internalEraFilter, setInternalEraFilter] = useState<string>(
    externalEraFilter ?? 'الكل'
  );
  const [divisionFilter, setDivisionFilter] = useState<string>('الكل');
  const [onlyStoredCoords, setOnlyStoredCoords] = useState<boolean>(false);
  const [selectedMapArticleId, setSelectedMapArticleId] = useState<string | null>(
    focusedMapArticleId
  );

  const eraFilter = externalEraFilter !== undefined ? externalEraFilter : internalEraFilter;
  const setEraFilter = (nextEra: string) => {
    setInternalEraFilter(nextEra);
    onChangeEraFilter?.(nextEra);
  };

  useEffect(() => {
    if (externalEraFilter !== undefined) {
      setInternalEraFilter(externalEraFilter);
    }
  }, [externalEraFilter]);

  useEffect(() => {
    if (!focusedMapArticleId) return;
    setRegionTab('map');
    setInternalEraFilter('الكل');
    onChangeEraFilter?.('الكل');
    setDivisionFilter('الكل');
    setOnlyStoredCoords(false);
    setSearchQuery('');
    setSelectedMapArticleId(focusedMapArticleId);
  }, [focusedMapArticleId]);

  const normalizedQuery = useMemo(() => normalizeSearch(searchQuery), [searchQuery]);

  const placeArticles = useMemo(
    () => articles.filter((art) => isPlacePortalArticle(art)),
    [articles]
  );

  const allPlaceProfiles = useMemo(
    () => placeArticles.map((art) => resolvePlaceGeoProfile(art)),
    [placeArticles]
  );

  const articleById = useMemo(() => {
    const map = new Map<string, Article>();
    for (const art of placeArticles) {
      map.set(art.id, art);
    }
    return map;
  }, [placeArticles]);

  const profileByArticleId = useMemo(() => {
    const map = new Map<string, ReturnType<typeof resolvePlaceGeoProfile>>();
    for (const profile of allPlaceProfiles) {
      map.set(profile.articleId, profile);
    }
    return map;
  }, [allPlaceProfiles]);

  const availableEras = useMemo(
    () => getAllAvailablePlaceEras(placeArticles),
    [placeArticles]
  );

  const availableDivisions = useMemo(
    () => getAllAvailableHistoricalDivisions(placeArticles),
    [placeArticles]
  );

  const storedCoordsCount = useMemo(
    () => allPlaceProfiles.filter((p) => p.hasExplicitCoordinates).length,
    [allPlaceProfiles]
  );

  const filteredPlaceProfiles = useMemo(() => {
    return allPlaceProfiles.filter((profile) => {
      if (onlyStoredCoords && !profile.hasExplicitCoordinates) {
        return false;
      }
      if (eraFilter !== 'الكل' && profile.historicalEra !== eraFilter) {
        return false;
      }
      if (divisionFilter !== 'الكل' && profile.historicalAdminDivision !== divisionFilter) {
        return false;
      }
      if (!normalizedQuery) return true;
      const art = articleById.get(profile.articleId);
      return normalizeSearch(
        [
          profile.name,
          profile.subtitle,
          profile.coordinatesText,
          art?.geographicLocation ?? '',
          art?.administrativeRegion ?? '',
          profile.historicalEra,
          profile.historicalAdminDivision,
          art?.notableWorks ?? '',
          art?.relatedClans ?? '',
          art?.summary ?? ''
        ].join(' ')
      ).includes(normalizedQuery);
    });
  }, [allPlaceProfiles, articleById, onlyStoredCoords, eraFilter, divisionFilter, normalizedQuery]);

  const filteredCities = useMemo(() => {
    if (!normalizedQuery) return FEYLI_CITIES_AND_LANDMARKS;
    return FEYLI_CITIES_AND_LANDMARKS.filter((item) =>
      normalizeSearch(
        [
          item.name,
          item.governorate,
          item.location,
          item.historicalSignificance,
          item.demographicImpact,
          ...item.notableTribes,
          ...item.landmarks
        ].join(' ')
      ).includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredIraq = useMemo(() => {
    if (!normalizedQuery) return FEYLI_GEOGRAPHY_IRAQ;
    return FEYLI_GEOGRAPHY_IRAQ.filter((item) =>
      normalizeSearch(
        [
          item.governorate,
          ...item.areas,
          ...item.notableTribesAndGroups,
          item.character
        ].join(' ')
      ).includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredIran = useMemo(() => {
    if (!normalizedQuery) return FEYLI_GEOGRAPHY_IRAN;
    return FEYLI_GEOGRAPHY_IRAN.filter((item) =>
      normalizeSearch([item.province, ...item.areas, item.notes].join(' ')).includes(
        normalizedQuery
      )
    );
  }, [normalizedQuery]);

  const focusPlaceOnMap = (articleId: string) => {
    setRegionTab('map');
    setEraFilter('الكل');
    setDivisionFilter('الكل');
    setSearchQuery('');
    setSelectedMapArticleId(articleId);
    const mapAnchor = document.getElementById('site-places-atlas-section');
    if (mapAnchor) {
      mapAnchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const hasMapFilters =
    eraFilter !== 'الكل' ||
    divisionFilter !== 'الكل' ||
    onlyStoredCoords ||
    Boolean(searchQuery.trim());

  return (
    <div className="space-y-5">
      <section className="bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#eaecf0] pb-3.5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#54595d]">
              <MapPin className="w-4 h-4 text-[#14866d] shrink-0" aria-hidden="true" />
              <span className="font-semibold text-[#202122]">
                خريطة بوابة الأماكن وأطلس التوزيع الجغرافي والتاريخي
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {Math.max(allPlaceProfiles.length, CURATED_FEYLI_SETTLEMENTS.length)} مدينة وقرية على خريطة Leaflet
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {FEYLI_CITIES_AND_LANDMARKS.length} حواضر وأسواق تاريخية
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {FEYLI_GEOGRAPHY_IRAQ.length} محافظات في العراق
              </span>
            </div>
            <p className="text-xs text-[#54595d] leading-relaxed">
              تصفح توزيع المدن والقرى والأحياء الفيلية في العراق وغرب إيران (زاغروس) عبر الخريطة التفاعلية، مع ربط كل نقطة بمقالتها الموثقة وتصنيفها حسب الحقبة والتقسيم الإداري التاريخي.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="نطاقات التوزيع الجغرافي"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#c8ccd1] rounded-xs self-start lg:self-auto shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={regionTab === 'map'}
              onClick={() => setRegionTab('map')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xs transition cursor-pointer whitespace-nowrap shrink-0 ${
                regionTab === 'map'
                  ? 'bg-[#3366cc] text-white'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              خريطة المدن والقرى ({Math.max(allPlaceProfiles.length, CURATED_FEYLI_SETTLEMENTS.length)})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={regionTab === 'cities'}
              onClick={() => setRegionTab('cities')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xs transition cursor-pointer whitespace-nowrap shrink-0 ${
                regionTab === 'cities'
                  ? 'bg-[#3366cc] text-white'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              المدن والأسواق ({FEYLI_CITIES_AND_LANDMARKS.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={regionTab === 'iraq'}
              onClick={() => setRegionTab('iraq')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xs transition cursor-pointer whitespace-nowrap shrink-0 ${
                regionTab === 'iraq'
                  ? 'bg-[#3366cc] text-white'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              العراق ({FEYLI_GEOGRAPHY_IRAQ.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={regionTab === 'iran'}
              onClick={() => setRegionTab('iran')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xs transition cursor-pointer whitespace-nowrap shrink-0 ${
                regionTab === 'iran'
                  ? 'bg-[#3366cc] text-white'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              إيران ({FEYLI_GEOGRAPHY_IRAN.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={regionTab === 'diaspora'}
              onClick={() => setRegionTab('diaspora')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xs transition cursor-pointer whitespace-nowrap shrink-0 ${
                regionTab === 'diaspora'
                  ? 'bg-[#3366cc] text-white'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              الشتات والمهجر
            </button>
          </div>
        </div>

        {regionTab !== 'diaspora' && regionTab !== 'map' && (
          <div className="space-y-3">
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#54595d] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم مدينة، قرية، معلم، أو محافظة (مثال: مندلي، قزانية، بدرة، الشورجة، خانقين، إيلام)..."
                aria-label="البحث في المدن والأسواق وأطلس التوزيع الجغرافي"
                className="w-full pr-9 pl-8 py-2 bg-white border border-[#a2a9b1] rounded-xs text-xs sm:text-sm text-[#202122] placeholder:text-[#72777d] focus:outline-none focus:border-[#3366cc]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="مسح البحث"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#72777d] hover:text-[#202122] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {regionTab === 'map' && (
          <div className="space-y-3">
                {/* شريط التصفية السريعة حسب الحقبة التاريخية */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#202122] flex items-center gap-1.5">
                      <CalendarClock className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
                      <span>التصفية السريعة حسب الحقبة التاريخية</span>
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-[#54595d] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={onlyStoredCoords}
                        onChange={(e) => setOnlyStoredCoords(e.target.checked)}
                        className="rounded-xs border-[#a2a9b1] accent-[#3366cc]"
                      />
                      <span>
                        إحداثيات مخزنة فقط (
                        <span className="font-mono-tabular">{storedCoordsCount}</span>)
                      </span>
                    </label>
                  </div>
                  <div
                    role="group"
                    aria-label="تصفية سريعة حسب الحقبة التاريخية"
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => setEraFilter('الكل')}
                      className={`px-2.5 py-1 text-[11px] font-bold rounded-xs border transition cursor-pointer whitespace-nowrap shrink-0 ${
                        eraFilter === 'الكل'
                          ? 'bg-[#3366cc] border-[#3366cc] text-white'
                          : 'bg-white border-[#c8ccd1] text-[#202122] hover:border-[#3366cc]'
                      }`}
                    >
                      جميع الحقب ({allPlaceProfiles.length})
                    </button>
                    {availableEras.map((era) => {
                      const count = allPlaceProfiles.filter((p) => p.historicalEra === era).length;
                      if (count === 0) return null;
                      const isActive = eraFilter === era;
                      const shortLabel = era.split('(')[0].trim();
                      return (
                        <button
                          key={era}
                          type="button"
                          onClick={() => setEraFilter(isActive ? 'الكل' : era)}
                          title={era}
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded-xs border transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                            isActive
                              ? 'bg-[#eaf3ff] border-[#3366cc] text-[#2a4b8d] font-bold'
                              : 'bg-white border-[#c8ccd1] text-[#202122] hover:border-[#3366cc]'
                          }`}
                        >
                          <span>{shortLabel}</span>
                          <span className="font-mono-tabular text-[#54595d]">({count})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="geo-era-filter"
                      className="text-[11px] font-bold text-[#202122] flex items-center gap-1.5"
                    >
                      <CalendarClock className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
                      <span>قائمة الحقب الزمنية التاريخية</span>
                    </label>
                    <select
                      id="geo-era-filter"
                      value={eraFilter}
                      onChange={(e) => setEraFilter(e.target.value)}
                      className="w-full p-2 bg-white border border-[#a2a9b1] rounded-xs text-xs text-[#202122] focus:outline-none focus:border-[#3366cc]"
                    >
                      <option value="الكل">جميع الحقب الزمنية ({allPlaceProfiles.length})</option>
                      {availableEras.map((era) => {
                        const count = allPlaceProfiles.filter((p) => p.historicalEra === era).length;
                        return (
                          <option key={era} value={era}>
                            {era} ({count})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="geo-division-filter"
                      className="text-[11px] font-bold text-[#202122] flex items-center gap-1.5"
                    >
                      <Layers className="w-3.5 h-3.5 text-[#14866d]" aria-hidden="true" />
                      <span>التصفية حسب التقسيم الإداري التاريخي</span>
                    </label>
                    <select
                      id="geo-division-filter"
                      value={divisionFilter}
                      onChange={(e) => setDivisionFilter(e.target.value)}
                      className="w-full p-2 bg-white border border-[#a2a9b1] rounded-xs text-xs text-[#202122] focus:outline-none focus:border-[#14866d]"
                    >
                      <option value="الكل">
                        جميع التقسيمات الإدارية التاريخية ({allPlaceProfiles.length})
                      </option>
                      {availableDivisions.map((div) => {
                        const count = allPlaceProfiles.filter(
                          (p) => p.historicalAdminDivision === div
                        ).length;
                        return (
                          <option key={div} value={div}>
                            {div} ({count})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>
              </div>
        )}
      </section>

      {regionTab === 'map' && (
        <div id="site-places-atlas-section" className="space-y-5 scroll-mt-16">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#54595d]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#202122] font-mono-tabular">
                عرض {filteredPlaceProfiles.length} من أصل {allPlaceProfiles.length} موقع جغرافي
              </span>
              {onlyStoredCoords && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#14866d] font-semibold">إحداثيات مخزنة في قاعدة البيانات</span>
                </>
              )}
              {eraFilter !== 'الكل' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#3366cc] font-semibold">الحقبة: {eraFilter}</span>
                </>
              )}
              {divisionFilter !== 'الكل' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#14866d] font-semibold">
                    التقسيم الإداري: {divisionFilter}
                  </span>
                </>
              )}
            </div>
            {hasMapFilters && (
              <button
                type="button"
                onClick={() => {
                  setEraFilter('الكل');
                  setDivisionFilter('الكل');
                  setOnlyStoredCoords(false);
                  setSearchQuery('');
                }}
                className="px-2.5 py-1 bg-white hover:bg-[#f8f9fa] text-[#3366cc] border border-[#a2a9b1] rounded-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>إعادة ضبط التصفية</span>
              </button>
            )}
          </div>

          <FeyliPlacesLeafletMap
            articles={articles}
            focusedArticleId={selectedMapArticleId}
            eraFilter={eraFilter}
            divisionFilter={divisionFilter}
            isAdminSession={isAdminSession}
            onSelectArticleId={setSelectedMapArticleId}
            onOpenArticle={onOpenArticle}
            onOpenPageControl={onOpenPageControl}
          />

          {filteredPlaceProfiles.length === 0 ? (
            <div className="p-6 text-center bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs space-y-2.5">
              <div className="text-sm font-bold text-[#202122]">
                لا توجد مدن أو معالم مطابقة للحقبة أو التصفية المحددة
              </div>
              <p className="text-xs text-[#54595d]">
                يمكنك اختيار حقبة تاريخية أخرى أو إعادة ضبط التصفية لعرض جميع المواقع على الخريطة.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEraFilter('الكل');
                  setDivisionFilter('الكل');
                  setOnlyStoredCoords(false);
                  setSearchQuery('');
                }}
                className="px-3 py-1.5 bg-white hover:bg-[#eaf3ff] text-[#3366cc] border border-[#a2a9b1] rounded-xs text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>عرض جميع الحقب والمواقع</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#eaecf0] pb-2">
                <h3 className="wiki-title text-lg font-bold text-[#202122]">
                  دليل المواقع المصنّفة والمربوطة بالخريطة
                </h3>
                <span className="text-xs text-[#54595d] font-mono-tabular">
                  {filteredPlaceProfiles.length} موقع
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredPlaceProfiles.map((profile) => {
                  const isFocused = selectedMapArticleId === profile.articleId;
                  const art = articleById.get(profile.articleId);
                  return (
                    <article
                      key={profile.articleId}
                      className={`bg-white border rounded-xs p-4 flex flex-col justify-between gap-3 transition ${
                        isFocused
                          ? 'border-[#3366cc] bg-[#fafcff]'
                          : 'border-[#a2a9b1] hover:border-[#3366cc]'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2 border-b border-[#eaecf0] pb-2">
                          <div className="min-w-0">
                            <div className="text-[11px] text-[#54595d] flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-[#14866d]">
                                {profile.historicalAdminDivision}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#3366cc] font-medium">
                                {profile.historicalEra}
                              </span>
                            </div>
                            <h4 className="wiki-title text-lg font-bold text-[#3366cc] mt-0.5">
                              <a
                                href={getArticlePath(profile.articleId)}
                                onClick={(e) => {
                                  if (shouldHandleClientNavigation(e)) {
                                    e.preventDefault();
                                    onOpenArticle(profile.articleId);
                                  }
                                }}
                                className="hover:underline"
                              >
                                {profile.name}
                              </a>
                            </h4>
                          </div>
                          <span
                            dir="ltr"
                            className="font-mono-tabular text-[11px] text-[#54595d] shrink-0 pt-0.5"
                          >
                            {profile.coordinatesText}
                          </span>
                        </div>

                        {(art?.geographicLocation || art?.administrativeRegion) && (
                          <div className="text-xs text-[#54595d]">
                            <strong className="text-[#202122]">الموقع الجغرافي: </strong>
                            {[art?.geographicLocation, art?.administrativeRegion]
                              .filter(Boolean)
                              .join(' — ')}
                          </div>
                        )}

                        {art?.summary && (
                          <p className="text-xs text-[#202122] leading-relaxed line-clamp-2">
                            {art.summary}
                          </p>
                        )}
                      </div>

                      <div className="pt-2 border-t border-[#eaecf0] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => focusPlaceOnMap(profile.articleId)}
                            className="px-2.5 py-1 bg-[#f8f9fa] hover:bg-[#eaf3ff] text-[#202122] hover:text-[#3366cc] border border-[#c8ccd1] rounded-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <MapPin className="w-3 h-3 text-[#14866d]" aria-hidden="true" />
                            <span>تحديد على الخريطة</span>
                          </button>
                          {isAdminSession && onOpenPageControl && (
                            <button
                              type="button"
                              onClick={() => onOpenPageControl(profile.articleId)}
                              className="px-2.5 py-1 bg-white hover:bg-[#e8f5f1] text-[#14866d] border border-[#14866d]/40 rounded-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Settings className="w-3 h-3" aria-hidden="true" />
                              <span>تصنيف الصفحة</span>
                            </button>
                          )}
                        </div>
                        <a
                          href={getArticlePath(profile.articleId)}
                          onClick={(e) => {
                            if (shouldHandleClientNavigation(e)) {
                              e.preventDefault();
                              onOpenArticle(profile.articleId);
                            }
                          }}
                          className="font-bold text-[#3366cc] hover:underline inline-flex items-center gap-1"
                        >
                          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>اقرأ المقالة</span>
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {regionTab === 'cities' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCities.map((city) => {
            const linkedProfile = profileByArticleId.get(city.articleId);
            return (
              <article
                key={city.id}
                className="bg-white border border-[#a2a9b1] rounded-xs p-4 sm:p-5 flex flex-col justify-between gap-3.5 hover:border-[#3366cc] transition"
              >
                <div className="space-y-3">
                  <div className="border-b border-[#eaecf0] pb-2 flex items-baseline justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-semibold text-[#14866d] flex flex-wrap items-center gap-1.5">
                        <span>محافظة {city.governorate}</span>
                        {linkedProfile && (
                          <>
                            <span aria-hidden="true" className="text-[#a2a9b1]">
                              ·
                            </span>
                            <span className="text-[#3366cc]">
                              {linkedProfile.historicalAdminDivision}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="wiki-title text-xl font-bold text-[#3366cc] mt-0.5">
                        <a
                          href={getArticlePath(city.articleId)}
                          onClick={(e) => {
                            if (shouldHandleClientNavigation(e)) {
                              e.preventDefault();
                              onOpenArticle(city.articleId);
                            }
                          }}
                          className="hover:underline"
                        >
                          {city.name}
                        </a>
                      </h3>
                      {linkedProfile && (
                        <div className="text-[11px] text-[#54595d] mt-0.5">
                          الحقبة الزمنية: {linkedProfile.historicalEra}
                        </div>
                      )}
                    </div>
                    <Landmark className="w-4 h-4 text-[#54595d] shrink-0" aria-hidden="true" />
                  </div>

                  <div className="text-xs text-[#54595d] leading-relaxed">
                    <strong className="text-[#202122]">الموقع الجغرافي: </strong>
                    {city.location}
                  </div>

                  <p className="text-xs text-[#202122] leading-relaxed">
                    {city.historicalSignificance}
                  </p>

                  <div className="text-xs text-[#202122] leading-relaxed bg-[#f8f9fa] border border-[#eaecf0] rounded-xs px-3 py-2">
                    <strong className="text-[#202122]">الأثر الديموغرافي والتاريخي: </strong>
                    {city.demographicImpact}
                  </div>

                  <div className="space-y-1.5 pt-1 border-t border-[#eaecf0] text-xs">
                    <div>
                      <span className="font-bold text-[#14866d]">أبرز المعالم: </span>
                      <span className="text-[#202122]">{city.landmarks.join(' · ')}</span>
                    </div>
                    <div>
                      <span className="font-bold text-[#202122]">أبرز العشائر والتجمعات: </span>
                      <span className="text-[#54595d]">{city.notableTribes.join(' · ')}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#eaecf0] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {linkedProfile && (
                      <button
                        type="button"
                        onClick={() => focusPlaceOnMap(city.articleId)}
                        className="text-xs font-semibold text-[#14866d] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>عرض على خريطة الموقع</span>
                      </button>
                    )}
                    {isAdminSession && onOpenPageControl && linkedProfile && (
                      <button
                        type="button"
                        onClick={() => onOpenPageControl(city.articleId)}
                        className="text-xs font-semibold text-[#54595d] hover:text-[#3366cc] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>تحكم الصفحة</span>
                      </button>
                    )}
                  </div>
                  <a
                    href={getArticlePath(city.articleId)}
                    onClick={(e) => {
                      if (shouldHandleClientNavigation(e)) {
                        e.preventDefault();
                        onOpenArticle(city.articleId);
                      }
                    }}
                    className="text-xs font-bold text-[#3366cc] hover:underline inline-flex items-center gap-1"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>اقرأ المقالة الموثقة</span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {regionTab === 'iraq' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredIraq.map((item) => (
            <article
              key={item.governorate}
              className="bg-white border border-[#a2a9b1] rounded-xs p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="border-b border-[#eaecf0] pb-2 flex items-baseline justify-between gap-2">
                  <h3 className="wiki-title text-lg font-bold text-[#202122]">
                    {item.governorate}
                  </h3>
                  <span className="font-mono-tabular text-[11px] text-[#54595d]">
                    {item.areas.length} منطقة وموقعاً
                  </span>
                </div>
                <p className="text-xs text-[#202122] leading-relaxed">{item.character}</p>
                <div className="text-xs leading-relaxed">
                  <span className="font-bold text-[#202122]">المدن والأحياء والمناطق: </span>
                  <span className="text-[#54595d]">{item.areas.join(' · ')}</span>
                </div>
                <div className="text-xs leading-relaxed pt-1 border-t border-[#eaecf0]">
                  <span className="font-bold text-[#14866d]">أبرز العشائر والتجمعات: </span>
                  <span className="text-[#202122]">
                    {item.notableTribesAndGroups.join(' · ')}
                  </span>
                </div>
              </div>
              <div className="pt-2 border-t border-[#eaecf0] flex justify-end">
                <a
                  href={getArticlePath(item.articleId)}
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      onOpenArticle(item.articleId);
                    }
                  }}
                  className="text-xs font-bold text-[#3366cc] hover:underline"
                >
                  اقرأ التوثيق الكامل للمنطقة
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      {regionTab === 'iran' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredIran.map((item) => (
            <article
              key={item.province}
              className="bg-white border border-[#a2a9b1] rounded-xs p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="border-b border-[#eaecf0] pb-2 flex items-baseline justify-between gap-2">
                  <h3 className="wiki-title text-lg font-bold text-[#202122]">
                    {item.province}
                  </h3>
                  <span className="font-mono-tabular text-[11px] text-[#54595d]">
                    {item.areas.length} مدن ومناطق
                  </span>
                </div>
                <p className="text-xs text-[#202122] leading-relaxed">{item.notes}</p>
                <div className="text-xs leading-relaxed pt-1 border-t border-[#eaecf0]">
                  <span className="font-bold text-[#202122]">أبرز المدن والمناطق: </span>
                  <span className="text-[#54595d]">{item.areas.join(' · ')}</span>
                </div>
              </div>
              <div className="pt-2 border-t border-[#eaecf0] flex justify-end">
                <a
                  href={getArticlePath(item.articleId)}
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      onOpenArticle(item.articleId);
                    }
                  }}
                  className="text-xs font-bold text-[#3366cc] hover:underline"
                >
                  اقرأ المقالة الموثقة
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      {regionTab === 'diaspora' && (
        <section className="bg-white border border-[#a2a9b1] rounded-xs p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#eaecf0] pb-2.5">
            <Globe2 className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
            <h3 className="wiki-title text-lg font-bold text-[#202122]">
              الجاليات الفيلية في المهجر والشتات
            </h3>
          </div>
          <p className="text-sm text-[#202122] leading-relaxed">
            {FEYLI_GEOGRAPHY_DIASPORA.summary}
          </p>
          <ul className="space-y-2 text-xs sm:text-sm text-[#202122] list-disc pr-5">
            {FEYLI_GEOGRAPHY_DIASPORA.documentedLocations.map((loc) => (
              <li key={loc} className="leading-relaxed">
                {loc}
              </li>
            ))}
          </ul>
          <div className="pt-2 border-t border-[#eaecf0] flex flex-wrap gap-4 text-xs">
            <a
              href={getArticlePath('feyli-geography-distribution')}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  onOpenArticle('feyli-geography-distribution');
                }
              }}
              className="font-bold text-[#3366cc] hover:underline"
            >
              مقالة التوزيع الجغرافي الكاملة
            </a>
            <span className="text-[#a2a9b1]">·</span>
            <a
              href={getArticlePath('feyli-historical-displacement')}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  onOpenArticle('feyli-historical-displacement');
                }
              }}
              className="font-bold text-[#3366cc] hover:underline"
            >
              توثيق التهجير وإسقاط الجنسية
            </a>
          </div>
        </section>
      )}
    </div>
  );
}

/* ============================================================================
 * 3. بوابة الأحداث التاريخية — الخط الزمني التفاعلي (wiki_feyli_timeline.json)
 * ============================================================================ */

interface TimelinePortalViewProps {
  onOpenArticle: (id: string) => void;
}

export function TimelinePortalView({ onOpenArticle }: TimelinePortalViewProps) {
  const [activeTab, setActiveTab] = useState<'timeline' | 'documents'>('timeline');
  const [selectedEra, setSelectedEra] = useState<TimelineEraId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const normalizedQuery = useMemo(() => normalizeSearch(searchQuery), [searchQuery]);

  const filteredMilestones = useMemo(() => {
    return FEYLI_TIMELINE_MILESTONES.filter((item) => {
      if (selectedEra !== 'all' && item.era !== selectedEra) return false;
      if (!normalizedQuery) return true;
      return normalizeSearch(
        `${item.year} ${item.date ?? ''} ${item.title} ${item.description}`
      ).includes(normalizedQuery);
    });
  }, [selectedEra, normalizedQuery]);

  const filteredDocs = useMemo(() => {
    if (!normalizedQuery) return FEYLI_HISTORICAL_DOCUMENTS;
    return FEYLI_HISTORICAL_DOCUMENTS.filter((doc) =>
      normalizeSearch(
        [
          doc.year,
          doc.date ?? '',
          doc.title,
          doc.issuer,
          doc.summary,
          doc.publicationDetails ?? '',
          doc.verdictDetails ?? '',
          ...(doc.keyProvisions ?? []),
          ...(doc.relatedMeasures ?? [])
        ].join(' ')
      ).includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  return (
    <div className="space-y-5">
      <section className="bg-[#f8f9fa] border border-[#c8ccd1] rounded p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#eaecf0] pb-3.5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#54595d]">
              <CalendarClock className="w-4 h-4 text-[#3366cc] shrink-0" aria-hidden="true" />
              <span className="font-semibold text-[#202122]">
                الخط الزمني وأرشيف الوثائق والقرارات الرسمية
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">1184م – 2011م</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {FEYLI_TIMELINE_MILESTONES.length} محطة تاريخية
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {FEYLI_HISTORICAL_DOCUMENTS.length} وثائق رسمية
              </span>
            </div>
            <p className="text-xs text-[#54595d] leading-relaxed">
              تتبّع المحطات المفصلية في التاريخ الكردي الفيلي واستعرض النصوص والتفاصيل الرسمية للقرارات والوثائق القانونية من بروتوكول القسطنطينية (1913) وقرار 666 (1980) حتى حكم المحكمة الجنائية (2010) وقرار البرلمان (2011).
            </p>
          </div>

          <div
            role="tablist"
            aria-label="أقسام بوابة الأحداث التاريخية"
            className="inline-flex items-center gap-1 p-1 bg-white border border-[#c8ccd1] rounded self-start lg:self-auto shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'timeline'}
              onClick={() => setActiveTab('timeline')}
              className={`px-3.5 py-1.5 text-xs font-bold rounded transition cursor-pointer ${
                activeTab === 'timeline'
                  ? 'bg-[#3366cc] text-white'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              الخط الزمني ({FEYLI_TIMELINE_MILESTONES.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'documents'}
              onClick={() => setActiveTab('documents')}
              className={`px-3.5 py-1.5 text-xs font-bold rounded transition cursor-pointer inline-flex items-center gap-1.5 ${
                activeTab === 'documents'
                  ? 'bg-[#3366cc] text-white'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>الوثائق والقرارات ({FEYLI_HISTORICAL_DOCUMENTS.length})</span>
            </button>
          </div>
        </div>

        <div className="relative">
          <Search
            className="w-4 h-4 text-[#54595d] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث بسنة أو قرار أو وثيقة (مثال: قرار 666، الوقائع العراقية، 2010، طارق عزيز، 1184، بشتكوه)..."
            aria-label="البحث في الخط الزمني والوثائق التاريخية"
            className="w-full pr-9 pl-8 py-2 bg-white border border-[#a2a9b1] rounded text-xs sm:text-sm text-[#202122] placeholder:text-[#72777d] focus:outline-none focus:border-[#3366cc]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="مسح البحث"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#72777d] hover:text-[#202122] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {activeTab === 'timeline' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedEra('all')}
              className={`px-2.5 py-1 text-xs rounded border transition cursor-pointer ${
                selectedEra === 'all'
                  ? 'bg-[#3366cc] border-[#3366cc] text-white font-bold'
                  : 'bg-white border-[#c8ccd1] text-[#202122] hover:border-[#3366cc] hover:text-[#3366cc]'
              }`}
            >
              جميع المحطات ({FEYLI_TIMELINE_MILESTONES.length})
            </button>
            {FEYLI_TIMELINE_ERAS.map((era) => {
              const count = FEYLI_TIMELINE_MILESTONES.filter((m) => m.era === era.id).length;
              const isActive = selectedEra === era.id;
              return (
                <button
                  key={era.id}
                  type="button"
                  onClick={() => setSelectedEra(era.id)}
                  className={`px-2.5 py-1 text-xs rounded border transition cursor-pointer ${
                    isActive
                      ? 'bg-[#3366cc] border-[#3366cc] text-white font-bold'
                      : 'bg-white border-[#c8ccd1] text-[#202122] hover:border-[#3366cc] hover:text-[#3366cc]'
                  }`}
                >
                  {era.label} ({count})
                </button>
              );
            })}
          </div>
        )}
      </section>

      {activeTab === 'documents' ? (
        <div className="space-y-4">
          {filteredDocs.map((doc) => (
            <article
              key={doc.id}
              className="bg-white border border-[#a2a9b1] rounded-xs p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[#eaecf0] pb-2.5">
                <div>
                  <div className="text-[11px] font-semibold text-[#14866d]">
                    {doc.issuer}
                  </div>
                  <h3 className="wiki-title text-lg font-bold text-[#202122] mt-0.5">
                    {doc.title}
                  </h3>
                </div>
                <div className="font-mono-tabular text-xs font-bold text-[#3366cc] shrink-0">
                  {doc.date ? `${doc.year} (${doc.date})` : doc.year}
                </div>
              </div>

              <p className="text-xs sm:text-sm text-[#202122] leading-relaxed">
                {doc.summary}
              </p>

              {(doc.publicationDetails || doc.legalBasisClaimed) && (
                <div className="bg-[#f8f9fa] border border-[#eaecf0] rounded-xs p-3 text-xs space-y-1">
                  {doc.publicationDetails && (
                    <div>
                      <strong className="text-[#202122]">تفاصيل النشر الرسمي: </strong>
                      <span className="text-[#54595d]">{doc.publicationDetails}</span>
                    </div>
                  )}
                  {doc.legalBasisClaimed && (
                    <div>
                      <strong className="text-[#202122]">السند القانوني المزعوم: </strong>
                      <span className="text-[#54595d]">{doc.legalBasisClaimed}</span>
                    </div>
                  )}
                </div>
              )}

              {doc.keyProvisions && doc.keyProvisions.length > 0 && (
                <div className="space-y-1.5 text-xs">
                  <div className="font-bold text-[#202122]">أبرز فقرات النص الرسمي:</div>
                  <ul className="space-y-1.5 pr-4 list-disc text-[#202122]">
                    {doc.keyProvisions.map((prov) => (
                      <li key={prov} className="leading-relaxed">
                        {prov}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {doc.relatedMeasures && doc.relatedMeasures.length > 0 && (
                <div className="space-y-1.5 text-xs border-t border-[#eaecf0] pt-2.5">
                  <div className="font-bold text-[#9b1c1c]">إجراءات تنفيذية مصاحبة موثقة:</div>
                  <ul className="space-y-1 pr-4 list-disc text-[#54595d]">
                    {doc.relatedMeasures.map((m) => (
                      <li key={m} className="leading-relaxed">
                        {m}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {doc.verdictDetails && (
                <div className="bg-[#f8f9fa] border border-[#b7cff5] rounded-xs px-3 py-2 text-xs text-[#202122] leading-relaxed">
                  <strong>تفاصيل الحكم القضائي: </strong>
                  {doc.verdictDetails}
                </div>
              )}

              <div className="pt-2 border-t border-[#eaecf0] flex justify-end">
                <a
                  href={getArticlePath(doc.articleId)}
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      onOpenArticle(doc.articleId);
                    }
                  }}
                  className="text-xs font-bold text-[#3366cc] hover:underline"
                >
                  اقرأ أرشيف الوثائق والقرارات كاملاً
                </a>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <section className="bg-white border border-[#a2a9b1] rounded-xs divide-y divide-[#eaecf0]">
          {filteredMilestones.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#54595d]">
              لا توجد محطات تاريخية مطابقة للبحث الحالي.
            </div>
          ) : (
            filteredMilestones.map((item) => (
              <div
                key={`${item.year}-${item.title}`}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-5 hover:bg-[#f8f9fa] transition-colors"
              >
                <div className="sm:w-32 shrink-0">
                  <div className="font-mono-tabular text-base sm:text-lg font-bold text-[#3366cc]">
                    {item.year}
                  </div>
                  {item.date && (
                    <div className="font-mono-tabular text-[11px] text-[#54595d] mt-0.5">
                      {item.date}
                    </div>
                  )}
                </div>
                <div className="flex-1 space-y-1.5">
                  <h3 className="wiki-title text-base sm:text-lg font-bold text-[#202122]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#202122] leading-relaxed">
                    {item.description}
                  </p>
                  <div className="pt-1">
                    <a
                      href={getArticlePath(item.articleId)}
                      onClick={(e) => {
                        if (shouldHandleClientNavigation(e)) {
                          e.preventDefault();
                          onOpenArticle(item.articleId);
                        }
                      }}
                      className="text-xs font-bold text-[#3366cc] hover:underline"
                    >
                      اقرأ المقالة التوثيقية المرتبطة
                    </a>
                  </div>
                </div>
              </div>
            ))
          )}
        </section>
      )}
    </div>
  );
}

/* ============================================================================
 * 4. بوابة الشخصيات والأعلام — البطاقات المرجعية (wiki_feyli_personalities.json)
 * ============================================================================ */

interface PersonalitiesPortalViewProps {
  articles: Article[];
  onOpenArticle: (id: string) => void;
}

export function PersonalitiesPortalView({
  articles,
  onOpenArticle
}: PersonalitiesPortalViewProps) {
  const [selectedCat, setSelectedCat] = useState<string>('الكل');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of FEYLI_PERSONALITIES_DIRECTORY) {
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    }
    return Array.from(counts.entries());
  }, []);

  const articleById = useMemo(() => {
    const map = new Map<string, Article>();
    for (const art of articles) {
      map.set(art.id, art);
    }
    return map;
  }, [articles]);

  const normalizedQuery = useMemo(() => normalizeSearch(searchQuery), [searchQuery]);

  const filteredPersonalities = useMemo(() => {
    return FEYLI_PERSONALITIES_DIRECTORY.filter((p) => {
      if (selectedCat !== 'الكل' && p.category !== selectedCat) return false;
      if (!normalizedQuery) return true;
      return normalizeSearch(
        [p.name, p.category, p.shortBio, ...p.positions, ...p.highlights, ...p.tags].join(
          ' '
        )
      ).includes(normalizedQuery);
    });
  }, [selectedCat, normalizedQuery]);

  return (
    <div className="space-y-5">
      <section className="bg-[#f8f9fa] border border-[#c8ccd1] rounded p-4 sm:p-5 space-y-4">
        <div className="space-y-1 border-b border-[#eaecf0] pb-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#54595d]">
            <Users className="w-4 h-4 text-[#3366cc] shrink-0" aria-hidden="true" />
            <span className="font-semibold text-[#202122]">
              البطاقات المرجعية لأبرز الأعلام والشخصيات الفيلية
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {FEYLI_PERSONALITIES_DIRECTORY.length} شخصية مرجعية
            </span>
          </div>
          <p className="text-xs text-[#54595d] leading-relaxed">
            استعرض السير المختصرة والمناصب وأبرز المحطات للشخصيات الفيلية في السياسة والفكر والإعلام والفن والمجتمع، مع انتقال مباشر إلى المقالة الموسوعية الكاملة لكل شخصية.
          </p>
        </div>

        <div className="relative">
          <Search
            className="w-4 h-4 text-[#54595d] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث باسم شخصية، منصب، أو مجال (مثال: مصطفى جواد، فؤاد علي أكبر، نصير شمه)..."
            aria-label="البحث في البطاقات المرجعية للشخصيات"
            className="w-full pr-9 pl-8 py-2 bg-white border border-[#a2a9b1] rounded text-xs sm:text-sm text-[#202122] placeholder:text-[#72777d] focus:outline-none focus:border-[#3366cc]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="مسح البحث"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#72777d] hover:text-[#202122] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCat('الكل')}
            className={`px-2.5 py-1 text-xs rounded border transition cursor-pointer ${
              selectedCat === 'الكل'
                ? 'bg-[#3366cc] border-[#3366cc] text-white font-bold'
                : 'bg-white border-[#c8ccd1] text-[#202122] hover:border-[#3366cc] hover:text-[#3366cc]'
            }`}
          >
            الكل ({FEYLI_PERSONALITIES_DIRECTORY.length})
          </button>
          {categories.map(([cat, count]) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`px-2.5 py-1 text-xs rounded border transition cursor-pointer ${
                selectedCat === cat
                  ? 'bg-[#3366cc] border-[#3366cc] text-white font-bold'
                  : 'bg-white border-[#c8ccd1] text-[#202122] hover:border-[#3366cc] hover:text-[#3366cc]'
              }`}
            >
              {cat} ({count})
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredPersonalities.map((person) => {
          const linkedArticle = articleById.get(person.articleId);
          return (
            <article
              key={person.id}
              className="bg-white border border-[#a2a9b1] rounded-xs p-4 flex flex-col justify-between gap-3 hover:border-[#3366cc] transition"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  {linkedArticle && (
                    <PortraitMedallion
                      articleId={linkedArticle.id}
                      initials={linkedArticle.initials}
                      name={linkedArticle.name}
                      tone={linkedArticle.accentTone}
                      imageUrl={linkedArticle.imageUrl}
                      size="sm"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold text-[#14866d]">
                      {person.category}
                    </div>
                    <h3 className="wiki-title text-lg font-bold text-[#3366cc]">
                      <a
                        href={getArticlePath(person.articleId)}
                        onClick={(e) => {
                          if (shouldHandleClientNavigation(e)) {
                            e.preventDefault();
                            onOpenArticle(person.articleId);
                          }
                        }}
                        className="hover:underline"
                      >
                        {person.name}
                      </a>
                    </h3>
                  </div>
                </div>

                <p className="text-xs text-[#202122] leading-relaxed">
                  {person.shortBio}
                </p>

                {person.positions.length > 0 && (
                  <div className="text-xs space-y-1 border-t border-[#eaecf0] pt-2">
                    <div className="font-bold text-[#202122]">المناصب والمسؤوليات:</div>
                    <ul className="list-disc pr-4 space-y-0.5 text-[#54595d]">
                      {person.positions.map((pos) => (
                        <li key={pos}>{pos}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {person.highlights.length > 0 && (
                  <div className="text-xs space-y-1 border-t border-[#eaecf0] pt-2">
                    <div className="font-bold text-[#202122]">أبرز المحطات:</div>
                    <ul className="list-disc pr-4 space-y-0.5 text-[#54595d]">
                      {person.highlights.map((hl) => (
                        <li key={hl} className="leading-relaxed">
                          {hl}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-[#eaecf0] flex items-center justify-between gap-2 text-xs">
                <span className="text-[11px] text-[#54595d] truncate">
                  {person.tags.join(' · ')}
                </span>
                <a
                  href={getArticlePath(person.articleId)}
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      onOpenArticle(person.articleId);
                    }
                  }}
                  className="font-bold text-[#3366cc] hover:underline shrink-0"
                >
                  اقرأ السيرة الكاملة
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. بوابة التراث والثقافة والفنون — معرض الموروث (wiki_feyli_articles + dictionary)
 * ============================================================================ */

interface HeritageCulturePortalViewProps {
  onOpenArticle: (id: string) => void;
  onSelectPortal: (portal: WikiPortal) => void;
}

export function HeritageCulturePortalView({
  onOpenArticle,
  onSelectPortal
}: HeritageCulturePortalViewProps) {
  const [showcaseTab, setShowcaseTab] = useState<
    'heritage_clothing' | 'food' | 'market_shopping'
  >('heritage_clothing');

  const heritageEntries = useMemo(
    () => FEYLI_DICTIONARY_ENTRIES.filter((entry) => entry.category === showcaseTab),
    [showcaseTab]
  );

  return (
    <div className="space-y-5">
      {/* ركائز التراث الفني والأزياء والمطبخ من wiki_feyli_heritage_docs.json */}
      <section className="space-y-3">
        <div className="border-b border-[#eaecf0] pb-2 flex items-baseline justify-between gap-2">
          <h2 className="wiki-title text-lg font-bold text-[#202122]">
            التراث الفني والأزياء والمطبخ الفيلي الموثق
          </h2>
          <span className="font-mono-tabular text-xs text-[#54595d]">
            {FEYLI_CULTURAL_HERITAGE_ITEMS.length} محاور تراثية
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEYLI_CULTURAL_HERITAGE_ITEMS.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-[#a2a9b1] rounded-xs p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[#14866d]">{item.type}</div>
                <h3 className="wiki-title text-lg font-bold text-[#3366cc]">
                  <a
                    href={getArticlePath(item.articleId)}
                    onClick={(e) => {
                      if (shouldHandleClientNavigation(e)) {
                        e.preventDefault();
                        onOpenArticle(item.articleId);
                      }
                    }}
                    className="hover:underline"
                  >
                    {item.title}
                  </a>
                </h3>
                <p className="text-xs text-[#202122] leading-relaxed">{item.description}</p>
              </div>
              <div className="pt-2 border-t border-[#eaecf0] flex justify-end">
                <a
                  href={getArticlePath(item.articleId)}
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      onOpenArticle(item.articleId);
                    }
                  }}
                  className="text-xs font-bold text-[#3366cc] hover:underline"
                >
                  اقرأ التوثيق الكامل
                </a>
              </div>
            </article>
          ))}

          <article className="bg-[#f8f9fa] border border-[#a2a9b1] rounded-xs p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#3366cc]">
                الاقتصاد والتجارة والتاريخ الاجتماعي
              </div>
              <h3 className="wiki-title text-lg font-bold text-[#3366cc]">
                <a
                  href={getArticlePath('feyli-economy-and-trade')}
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      onOpenArticle('feyli-economy-and-trade');
                    }
                  }}
                  className="hover:underline"
                >
                  الدور الاقتصادي والتجاري (الشورجة وغرفة تجارة بغداد)
                </a>
              </h3>
              <p className="text-xs text-[#202122] leading-relaxed">
                إسهام التجار الكرد الفيليين كأحد أعمدة الاقتصاد العراقي في القرن العشرين ودورهم في سوق الشورجة بعد عام 1948.
              </p>
            </div>
            <div className="pt-2 border-t border-[#eaecf0] flex justify-end">
              <a
                href={getArticlePath('feyli-economy-and-trade')}
                onClick={(e) => {
                  if (shouldHandleClientNavigation(e)) {
                    e.preventDefault();
                    onOpenArticle('feyli-economy-and-trade');
                  }
                }}
                className="text-xs font-bold text-[#3366cc] hover:underline"
              >
                اقرأ المقالة
              </a>
            </div>
          </article>
        </div>
      </section>

      <section className="bg-white border border-[#a2a9b1] rounded-xs overflow-hidden">
        <div className="bg-[#f8f9fa] border-b border-[#eaecf0] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="wiki-title text-base font-bold text-[#202122] flex items-center gap-2">
              <Music className="w-4 h-4 text-[#14866d]" aria-hidden="true" />
              <span>
                مفردات الأزياء والتراث والمطبخ والسوق (قاموس الإصدار{' '}
                {FEYLI_DICTIONARY_METADATA.version})
              </span>
            </h3>
            <p className="text-[11px] text-[#54595d]">
              مقتطفات تفاعلية من بوابة القاموس والأمثال المرتبطة بالتراث الشعبي والمطبخ والأسواق.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#c8ccd1] rounded-xs">
              <button
                type="button"
                onClick={() => setShowcaseTab('heritage_clothing')}
                className={`px-2.5 py-1 text-xs rounded-xs transition cursor-pointer ${
                  showcaseTab === 'heritage_clothing'
                    ? 'bg-[#3366cc] text-white font-bold'
                    : 'text-[#202122] hover:bg-[#f8f9fa]'
                }`}
              >
                الأزياء والتراث (10)
              </button>
              <button
                type="button"
                onClick={() => setShowcaseTab('food')}
                className={`px-2.5 py-1 text-xs rounded-xs transition cursor-pointer ${
                  showcaseTab === 'food'
                    ? 'bg-[#3366cc] text-white font-bold'
                    : 'text-[#202122] hover:bg-[#f8f9fa]'
                }`}
              >
                المطبخ التراثي (19)
              </button>
              <button
                type="button"
                onClick={() => setShowcaseTab('market_shopping')}
                className={`px-2.5 py-1 text-xs rounded-xs transition cursor-pointer ${
                  showcaseTab === 'market_shopping'
                    ? 'bg-[#3366cc] text-white font-bold'
                    : 'text-[#202122] hover:bg-[#f8f9fa]'
                }`}
              >
                السوق والتسوق (5)
              </button>
            </div>
            <a
              href={getPortalPath('القاموس والأمثال')}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  onSelectPortal('القاموس والأمثال');
                }
              }}
              className="text-xs font-bold text-[#3366cc] hover:underline inline-flex items-center gap-1"
            >
              <Languages className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تصفح القاموس الكامل ({FEYLI_DICTIONARY_METADATA.totalWords})</span>
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 sm:gap-px bg-[#eaecf0]">
          {heritageEntries.map((item) => (
            <div key={`${item.category}-${item.feyli}`} className="bg-white p-3.5 space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-bold text-sm text-[#202122]">{item.feyli}</span>
                <span className="text-xs font-semibold text-[#14866d]">{item.arabic}</span>
              </div>
              {item.note && (
                <p className="text-[11px] text-[#54595d] leading-relaxed">{item.note}</p>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ============================================================================
 * 6. بوابة الوثائق والقرارات الرسمية
 * ============================================================================ */

interface DocumentsPortalViewProps {
  articles: Article[];
  initialSubcategory?: string;
  onOpenArticle: (id: string) => void;
}

function resolveDocSubcategory(docId: string): string {
  if (docId === 'constantinople-protocol-1913') return 'معاهدات ومراسلات';
  if (docId === 'rcc-decree-666' || docId === 'parliament-resolution-2011') {
    return 'قرارات وقوانين';
  }
  return 'وثائق رسمية';
}

export function DocumentsPortalView({
  articles,
  initialSubcategory,
  onOpenArticle
}: DocumentsPortalViewProps) {
  const [selectedSub, setSelectedSub] = useState<string>(
    initialSubcategory && initialSubcategory !== 'الكل' ? initialSubcategory : 'الكل'
  );
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setSelectedSub(
      initialSubcategory && initialSubcategory !== 'الكل' ? initialSubcategory : 'الكل'
    );
  }, [initialSubcategory]);

  const normalizedQuery = useMemo(() => normalizeSearch(searchQuery), [searchQuery]);

  const filteredDocs = useMemo(() => {
    return FEYLI_HISTORICAL_DOCUMENTS.filter((doc) => {
      if (selectedSub !== 'الكل' && resolveDocSubcategory(doc.id) !== selectedSub) {
        return false;
      }
      if (!normalizedQuery) return true;
      return normalizeSearch(
        [
          doc.year,
          doc.date ?? '',
          doc.title,
          doc.issuer,
          doc.summary,
          doc.publicationDetails ?? '',
          doc.verdictDetails ?? '',
          ...(doc.keyProvisions ?? [])
        ].join(' ')
      ).includes(normalizedQuery);
    });
  }, [selectedSub, normalizedQuery]);

  const portalArticles = useMemo(() => {
    return articles.filter((art) => {
      if (art.portal !== 'الوثائق والقرارات') return false;
      if (selectedSub !== 'الكل' && !(art.subcategories ?? []).includes(selectedSub)) {
        return false;
      }
      if (!normalizedQuery) return true;
      return normalizeSearch(`${art.name} ${art.subtitle} ${art.summary}`).includes(
        normalizedQuery
      );
    });
  }, [articles, selectedSub, normalizedQuery]);

  return (
    <div className="space-y-5">
      <section className="bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs p-4 sm:p-5 space-y-4">
        <div className="space-y-1 border-b border-[#eaecf0] pb-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#54595d]">
            <FileText className="w-4 h-4 text-[#3366cc] shrink-0" aria-hidden="true" />
            <span className="font-semibold text-[#202122]">
              أرشيف الوثائق الرسمية والقرارات والمعاهدات
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {FEYLI_HISTORICAL_DOCUMENTS.length} وثائق موثقة
            </span>
          </div>
          <p className="text-xs text-[#54595d] leading-relaxed">
            نصوص ومقررات قانونية وتاريخية تؤرخ لوضعية الكرد الفيليين من بروتوكول القسطنطينية (1913) وقرار 666 (1980) إلى أحكام المحكمة الجنائية العليا (2010) وقرار مجلس النواب (2011).
          </p>
        </div>

        <div className="relative">
          <Search
            className="w-4 h-4 text-[#54595d] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث باسم القرار، الوثيقة، رقم المادة، أو السنة..."
            className="w-full pr-9 pl-8 py-2 bg-white border border-[#a2a9b1] rounded-xs text-xs sm:text-sm text-[#202122] focus:outline-none focus:border-[#3366cc]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="مسح البحث"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#72777d] hover:text-[#202122] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(['الكل', ...(PORTAL_SUBCATEGORY_SUGGESTIONS['الوثائق والقرارات'] ?? [])] as const).map(
            (sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSub(sub)}
                className={`px-2.5 py-1 rounded-xs border transition cursor-pointer whitespace-nowrap ${
                  selectedSub === sub
                    ? 'bg-[#3366cc] border-[#3366cc] text-white font-bold'
                    : 'bg-white border-[#c8ccd1] text-[#202122] hover:border-[#3366cc]'
                }`}
              >
                {sub}
              </button>
            )
          )}
        </div>
      </section>

      <div className="space-y-4">
        {filteredDocs.map((doc) => (
          <article
            key={doc.id}
            className="bg-white border border-[#a2a9b1] rounded-xs p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[#eaecf0] pb-2.5">
              <div>
                <div className="text-[11px] font-semibold text-[#14866d]">
                  {resolveDocSubcategory(doc.id)} · {doc.issuer}
                </div>
                <h3 className="wiki-title text-lg font-bold text-[#202122] mt-0.5">
                  {doc.title}
                </h3>
              </div>
              <div className="font-mono-tabular text-xs font-bold text-[#3366cc] shrink-0">
                {doc.date ? `${doc.year} (${doc.date})` : doc.year}
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#202122] leading-relaxed">{doc.summary}</p>

            {doc.keyProvisions && doc.keyProvisions.length > 0 && (
              <ul className="space-y-1 pr-4 list-disc text-xs text-[#202122]">
                {doc.keyProvisions.map((prov) => (
                  <li key={prov} className="leading-relaxed">
                    {prov}
                  </li>
                ))}
              </ul>
            )}

            <div className="pt-2 border-t border-[#eaecf0] flex justify-end">
              <a
                href={getArticlePath(doc.articleId)}
                onClick={(e) => {
                  if (shouldHandleClientNavigation(e)) {
                    e.preventDefault();
                    onOpenArticle(doc.articleId);
                  }
                }}
                className="text-xs font-bold text-[#3366cc] hover:underline"
              >
                اقرأ التوثيق الكامل
              </a>
            </div>
          </article>
        ))}

        {portalArticles.length > 0 && (
          <section className="space-y-2.5 pt-2">
            <h3 className="wiki-title text-base font-bold text-[#202122]">
              المقالات والملفات الوثائقية المرتبطة ({portalArticles.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {portalArticles.map((art) => (
                <a
                  key={art.id}
                  href={getArticlePath(art.id)}
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      onOpenArticle(art.id);
                    }
                  }}
                  className="bg-white border border-[#c8ccd1] hover:border-[#3366cc] rounded-xs p-3.5 transition block"
                >
                  <div className="font-bold text-sm text-[#3366cc] hover:underline">
                    {art.name}
                  </div>
                  <p className="text-xs text-[#54595d] mt-1 line-clamp-2">{art.subtitle}</p>
                </a>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 7. بوابة الشهداء والتضحيات الفيلية
 * ============================================================================ */

interface MartyrsPortalViewProps {
  articles: Article[];
  initialSubcategory?: string;
  isAdminSession?: boolean;
  onOpenArticle: (id: string) => void;
  onOpenNewArticle?: (opts?: { initialPortal?: WikiPortal }) => void;
}

export function MartyrsPortalView({
  articles,
  initialSubcategory,
  onOpenArticle,
  onOpenNewArticle
}: MartyrsPortalViewProps) {
  const [selectedSub, setSelectedSub] = useState<string>(
    initialSubcategory && initialSubcategory !== 'الكل' ? initialSubcategory : 'الكل'
  );
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setSelectedSub(
      initialSubcategory && initialSubcategory !== 'الكل' ? initialSubcategory : 'الكل'
    );
  }, [initialSubcategory]);

  const normalizedQuery = useMemo(() => normalizeSearch(searchQuery), [searchQuery]);

  const martyrSubcategories = PORTAL_SUBCATEGORY_SUGGESTIONS['بوابة الشهداء'] ?? [];

  const filteredRecords = useMemo(() => {
    return FEYLI_MARTYRS_RECORDS.filter((rec) => {
      if (selectedSub !== 'الكل' && rec.subcategory !== selectedSub) return false;
      if (!normalizedQuery) return true;
      return normalizeSearch(
        `${rec.name} ${rec.subcategory} ${rec.yearOrEra} ${rec.location} ${rec.summary}`
      ).includes(normalizedQuery);
    });
  }, [selectedSub, normalizedQuery]);

  const extraMartyrArticles = useMemo(() => {
    const representedIds = new Set(FEYLI_MARTYRS_RECORDS.map((r) => r.articleId));
    return articles.filter((art) => {
      if (art.portal !== 'بوابة الشهداء') return false;
      if (representedIds.has(art.id) && art.id !== 'feyli-martyrs-memorial') return false;
      if (selectedSub !== 'الكل' && !(art.subcategories ?? []).includes(selectedSub)) {
        return false;
      }
      if (!normalizedQuery) return true;
      return normalizeSearch(`${art.name} ${art.subtitle} ${art.summary}`).includes(
        normalizedQuery
      );
    });
  }, [articles, selectedSub, normalizedQuery]);

  return (
    <div className="space-y-5">
      <section className="bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#eaecf0] pb-3.5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#54595d]">
              <ShieldAlert className="w-4 h-4 text-[#9b1c1c] shrink-0" aria-hidden="true" />
              <span className="font-semibold text-[#202122]">
                بوابة الشهداء وسجل التضحيات الفيلية
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {FEYLI_MARTYRS_RECORDS.length} ملفاً تذكارياً موثقاً
              </span>
            </div>
            <p className="text-xs text-[#54595d] leading-relaxed">
              توثيق سير رموز الشهادة والمغيّبين قسراً وشهداء الحركة الوطنية وملفات المقابر الجماعية منذ عام 1948 وحملات التهجير في ثمانينيات القرن العشرين.
            </p>
          </div>
          {onOpenNewArticle && (
            <button
              type="button"
              onClick={() => onOpenNewArticle({ initialPortal: 'بوابة الشهداء' })}
              className="px-3.5 py-2 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-bold rounded-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>توثيق سيرة شهيد</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-white border border-[#eaecf0] rounded-xs p-3">
            <div className="text-[11px] text-[#54595d]">الملفات التذكارية</div>
            <div className="font-mono-tabular text-lg font-bold text-[#202122] mt-0.5">
              {FEYLI_MARTYRS_RECORDS.length}
            </div>
          </div>
          <div className="bg-white border border-[#eaecf0] rounded-xs p-3">
            <div className="text-[11px] text-[#54595d]">محاور التوثيق</div>
            <div className="font-mono-tabular text-lg font-bold text-[#3366cc] mt-0.5">
              {martyrSubcategories.length}
            </div>
          </div>
          <div className="bg-white border border-[#eaecf0] rounded-xs p-3">
            <div className="text-[11px] text-[#54595d]">تقدير المغيّبين (1980–1988)</div>
            <div className="font-mono-tabular text-lg font-bold text-[#9b1c1c] mt-0.5">
              15–22 ألف
            </div>
          </div>
          <div className="bg-white border border-[#eaecf0] rounded-xs p-3">
            <div className="text-[11px] text-[#54595d]">مقالات البوابة</div>
            <div className="font-mono-tabular text-lg font-bold text-[#14866d] mt-0.5">
              {articles.filter((a) => a.portal === 'بوابة الشهداء').length}
            </div>
          </div>
        </div>

        <div className="relative">
          <Search
            className="w-4 h-4 text-[#54595d] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث باسم شهيد، معتقل، مقبرة جماعية، أو منطقة (مثال: ليلى قاسم، أبو غريب، نقرة السلمان)..."
            className="w-full pr-9 pl-8 py-2 bg-white border border-[#a2a9b1] rounded-xs text-xs sm:text-sm text-[#202122] focus:outline-none focus:border-[#3366cc]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="مسح البحث"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#72777d] hover:text-[#202122] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(['الكل', ...martyrSubcategories] as const).map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSelectedSub(sub)}
              className={`px-2.5 py-1 rounded-xs border transition cursor-pointer whitespace-nowrap ${
                selectedSub === sub
                  ? 'bg-[#3366cc] border-[#3366cc] text-white font-bold'
                  : 'bg-white border-[#c8ccd1] text-[#202122] hover:border-[#3366cc]'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredRecords.map((rec) => (
          <article
            key={rec.id}
            className="bg-white border border-[#a2a9b1] rounded-xs p-4 sm:p-5 flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#9b1c1c]">{rec.subcategory}</span>
                <span className="font-mono-tabular text-[#54595d]">{rec.yearOrEra}</span>
              </div>
              <h3 className="wiki-title text-lg font-bold text-[#202122]">{rec.name}</h3>
              <div className="text-xs text-[#54595d]">
                <strong className="text-[#202122]">الموقع / السياق: </strong>
                {rec.location}
              </div>
              <p className="text-xs text-[#202122] leading-relaxed">{rec.summary}</p>
            </div>
            {rec.articleId && (
              <div className="pt-2 border-t border-[#eaecf0] flex justify-end">
                <a
                  href={getArticlePath(rec.articleId)}
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      onOpenArticle(rec.articleId!);
                    }
                  }}
                  className="text-xs font-bold text-[#3366cc] hover:underline"
                >
                  اقرأ التوثيق الكامل
                </a>
              </div>
            )}
          </article>
        ))}

        {extraMartyrArticles.map((art) => (
          <article
            key={art.id}
            className="bg-white border border-[#a2a9b1] rounded-xs p-4 sm:p-5 flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-[#9b1c1c]">
                {(art.subcategories ?? [])[0] ?? 'بوابة الشهداء'}
              </div>
              <h3 className="wiki-title text-lg font-bold text-[#3366cc]">
                <a
                  href={getArticlePath(art.id)}
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      onOpenArticle(art.id);
                    }
                  }}
                  className="hover:underline"
                >
                  {art.name}
                </a>
              </h3>
              <p className="text-xs text-[#202122] leading-relaxed line-clamp-3">
                {art.summary}
              </p>
            </div>
            <div className="pt-2 border-t border-[#eaecf0] flex justify-end">
              <a
                href={getArticlePath(art.id)}
                onClick={(e) => {
                  if (shouldHandleClientNavigation(e)) {
                    e.preventDefault();
                    onOpenArticle(art.id);
                  }
                }}
                className="text-xs font-bold text-[#3366cc] hover:underline"
              >
                اقرأ الصفحة الموثقة
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 8. بوابة الفيديو والصور (معرض الوسائط التوثيقية)
 * ============================================================================ */

interface MediaGalleryPortalViewProps {
  mediaItems: MediaGalleryItem[];
  articles: Article[];
  initialSubcategory?: string;
  isAdminSession?: boolean;
  activeMemberName?: string;
  onSaveMediaItem?: (
    item: Omit<MediaGalleryItem, 'id'> & { id?: string }
  ) => Promise<void> | void;
  onDeleteMediaItem?: (mediaId: string) => Promise<void> | void;
  onOpenArticle: (id: string) => void;
}

interface GalleryDisplayItem extends MediaGalleryItem {
  isArticleDerived?: boolean;
}

export function MediaGalleryPortalView({
  mediaItems,
  articles,
  initialSubcategory,
  isAdminSession = false,
  activeMemberName = 'هيئة التحرير',
  onSaveMediaItem,
  onDeleteMediaItem,
  onOpenArticle
}: MediaGalleryPortalViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | MediaType>('all');
  const [subFilter, setSubFilter] = useState<string>(
    initialSubcategory && initialSubcategory !== 'الكل' ? initialSubcategory : 'الكل'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [lightboxItem, setLightboxItem] = useState<GalleryDisplayItem | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Admin inline form states
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newType, setNewType] = useState<MediaType>('image');
  const [newUrl, setNewUrl] = useState('');
  const [newSubcategory, setNewSubcategory] = useState<MediaSubcategory>('صور تاريخية ووثائقية');
  const [newArticleId, setNewArticleId] = useState('');
  const [newSourceLabel, setNewSourceLabel] = useState('أرشيف ويكي فيلي');
  const [newDisplayDate, setNewDisplayDate] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSubFilter(
      initialSubcategory && initialSubcategory !== 'الكل' ? initialSubcategory : 'الكل'
    );
  }, [initialSubcategory]);

  const combinedItems = useMemo<GalleryDisplayItem[]>(() => {
    const linkedArticleIds = new Set(mediaItems.map((m) => m.articleId).filter(Boolean));
    const derivedFromArticles: GalleryDisplayItem[] = [];

    for (const art of articles) {
      const safeImg = sanitizeImageUrl(art.imageUrl);
      if (!safeImg || linkedArticleIds.has(art.id)) continue;
      let inferredSub: MediaSubcategory = 'التراث والفنون الشعبية';
      if (art.portal === 'المدن والمعالم والأسواق') inferredSub = 'معرض المدن والمعالم';
      else if (art.portal === 'الوثائق والقرارات' || art.portal === 'بوابة الشهداء') {
        inferredSub = 'صور تاريخية ووثائقية';
      }
      derivedFromArticles.push({
        id: `art-media-${art.id}`,
        title: art.name,
        description: art.imageCaption || art.subtitle,
        mediaType: 'image',
        url: safeImg,
        thumbnailUrl: safeImg,
        subcategory: inferredSub,
        articleId: art.id,
        sourceLabel: `من مقالة: ${art.portal}`,
        displayDate: art.updatedAt,
        createdBy: 'أرشيف المقالات',
        isArticleDerived: true
      });
    }

    return [...mediaItems, ...derivedFromArticles];
  }, [mediaItems, articles]);

  const normalizedQuery = useMemo(() => normalizeSearch(searchQuery), [searchQuery]);

  const filteredItems = useMemo(() => {
    return combinedItems.filter((item) => {
      if (typeFilter !== 'all' && item.mediaType !== typeFilter) return false;
      if (subFilter !== 'الكل' && item.subcategory !== subFilter) return false;
      if (!normalizedQuery) return true;
      return normalizeSearch(
        `${item.title} ${item.description} ${item.subcategory} ${item.sourceLabel} ${item.displayDate}`
      ).includes(normalizedQuery);
    });
  }, [combinedItems, typeFilter, subFilter, normalizedQuery]);

  const handleAddMediaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveMediaItem) return;
    if (newTitle.trim().length < 2) {
      setFormError('يرجى إدخال عنوان واضح للمادة.');
      return;
    }
    const urlValidation = validateMediaUrl(newUrl, newType);
    if (!urlValidation.valid || !urlValidation.sanitized) {
      setFormError(urlValidation.error ?? 'رابط الصورة أو الفيديو غير صالح.');
      return;
    }
    setFormError('');
    setSaving(true);
    try {
      const youtubeId = newType === 'video' ? extractYoutubeId(urlValidation.sanitized) : null;
      await onSaveMediaItem({
        title: newTitle.trim(),
        description: newDescription.trim(),
        mediaType: newType,
        url: urlValidation.sanitized,
        thumbnailUrl:
          newType === 'image'
            ? urlValidation.sanitized
            : youtubeId
              ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`
              : '/assets/media/heritage-arts-plate.svg',
        subcategory: newSubcategory,
        ...(newArticleId ? { articleId: newArticleId } : {}),
        sourceLabel: newSourceLabel.trim() || 'أرشيف ويكي فيلي',
        displayDate: newDisplayDate.trim() || new Date().toISOString().slice(0, 10),
        createdBy: activeMemberName
      });
      setNewTitle('');
      setNewDescription('');
      setNewUrl('');
      setNewArticleId('');
      setNewDisplayDate('');
      setShowAddForm(false);
    } finally {
      setSaving(false);
    }
  };

  const lightboxYoutubeId =
    lightboxItem?.mediaType === 'video' ? extractYoutubeId(lightboxItem.url) : null;

  return (
    <div className="space-y-5">
      <section className="bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#eaecf0] pb-3.5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#54595d]">
              <Film className="w-4 h-4 text-[#3366cc] shrink-0" aria-hidden="true" />
              <span className="font-semibold text-[#202122]">
                معرض الصور التاريخية ومقاطع الفيديو الوثائقية
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{combinedItems.length} مادة مرئية</span>
            </div>
            <p className="text-xs text-[#54595d] leading-relaxed">
              توثيق بصري بالصور التاريخية واللوحات الأرشيفية والتقارير المرئية عن المدن والأسواق والتراث الشعبي الكردي الفيلي.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#c8ccd1] rounded-xs">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'image', label: 'الصور' },
                  { id: 'video', label: 'الفيديو' }
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTypeFilter(opt.id)}
                  className={`px-3 py-1 text-xs font-bold rounded-xs transition cursor-pointer whitespace-nowrap ${
                    typeFilter === opt.id
                      ? 'bg-[#3366cc] text-white'
                      : 'text-[#202122] hover:bg-[#f8f9fa]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {isAdminSession && onSaveMediaItem && (
              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="px-3 py-1.5 bg-[#14866d] hover:bg-[#0e6b57] text-white text-xs font-bold rounded-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showAddForm ? 'إغلاق النموذج' : 'إضافة صورة أو فيديو'}</span>
              </button>
            )}
          </div>
        </div>

        {showAddForm && isAdminSession && onSaveMediaItem && (
          <form
            onSubmit={handleAddMediaSubmit}
            className="bg-white border border-[#3366cc] rounded-xs p-4 space-y-3 text-xs"
          >
            <div className="font-bold text-sm text-[#202122]">
              إضافة مادة مرئية جديدة عبر الرابط المباشر
            </div>
            {formError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-[#d33] rounded-xs">
                {formError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold mb-1">عنوان المادة *</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full p-2 border border-[#a2a9b1] rounded-xs"
                  placeholder="مثال: سوق الشورجة في ستينيات القرن العشرين"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">النوع</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as MediaType)}
                  className="w-full p-2 border border-[#a2a9b1] rounded-xs bg-white"
                >
                  <option value="image">صورة / لوحة توثيقية</option>
                  <option value="video">مقطع فيديو (YouTube أو رابط MP4)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">القسم الفرعي</label>
                <select
                  value={newSubcategory}
                  onChange={(e) => setNewSubcategory(e.target.value as MediaSubcategory)}
                  className="w-full p-2 border border-[#a2a9b1] rounded-xs bg-white"
                >
                  {MEDIA_SUBCATEGORIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">الرابط المباشر (URL) *</label>
                <input
                  type="text"
                  dir="ltr"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://... أو رابط YouTube أو /assets/media/..."
                  className="w-full p-2 border border-[#a2a9b1] rounded-xs"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">ربط بمقالة (اختياري)</label>
                <select
                  value={newArticleId}
                  onChange={(e) => setNewArticleId(e.target.value)}
                  className="w-full p-2 border border-[#a2a9b1] rounded-xs bg-white"
                >
                  <option value="">بدون ربط بمقالة محددة</option>
                  {articles.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">المصدر</label>
                <input
                  type="text"
                  value={newSourceLabel}
                  onChange={(e) => setNewSourceLabel(e.target.value)}
                  className="w-full p-2 border border-[#a2a9b1] rounded-xs"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">التاريخ / الحقبة</label>
                <input
                  type="text"
                  value={newDisplayDate}
                  onChange={(e) => setNewDisplayDate(e.target.value)}
                  placeholder="مثال: 1974 أو 2026-11-23"
                  className="w-full p-2 border border-[#a2a9b1] rounded-xs"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">الوصف</label>
                <input
                  type="text"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="تعليق توضيحي موجز"
                  className="w-full p-2 border border-[#a2a9b1] rounded-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3 py-1.5 border border-[#c8ccd1] rounded-xs text-[#54595d] cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 bg-[#3366cc] hover:bg-[#2a4b8d] text-white font-bold rounded-xs cursor-pointer disabled:opacity-60"
              >
                {saving ? 'جارٍ الحفظ...' : 'نشر في البوابة'}
              </button>
            </div>
          </form>
        )}

        <div className="relative">
          <Search
            className="w-4 h-4 text-[#54595d] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث في الصور ومقاطع الفيديو والمصادر..."
            className="w-full pr-9 pl-8 py-2 bg-white border border-[#a2a9b1] rounded-xs text-xs sm:text-sm text-[#202122] focus:outline-none focus:border-[#3366cc]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="مسح البحث"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#72777d] hover:text-[#202122] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(['الكل', ...MEDIA_SUBCATEGORIES] as const).map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSubFilter(sub)}
              className={`px-2.5 py-1 rounded-xs border transition cursor-pointer whitespace-nowrap ${
                subFilter === sub
                  ? 'bg-[#3366cc] border-[#3366cc] text-white font-bold'
                  : 'bg-white border-[#c8ccd1] text-[#202122] hover:border-[#3366cc]'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
      </section>

      {filteredItems.length === 0 ? (
        <div className="p-8 text-center border border-[#eaecf0] rounded-xs bg-[#f8f9fa] text-xs text-[#54595d]">
          لا توجد مواد مرئية مطابقة للتصفية الحالية.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const thumb = sanitizeImageUrl(item.thumbnailUrl || item.url);
            return (
              <article
                key={item.id}
                className="bg-white border border-[#a2a9b1] rounded-xs overflow-hidden flex flex-col justify-between hover:border-[#3366cc] transition"
              >
                <button
                  type="button"
                  onClick={() => setLightboxItem(item)}
                  className="relative w-full aspect-[16/10] bg-[#f8f9fa] border-b border-[#eaecf0] overflow-hidden cursor-pointer group block"
                >
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#54595d]">
                      {item.mediaType === 'video' ? (
                        <Video className="w-10 h-10" aria-hidden="true" />
                      ) : (
                        <ImageIcon className="w-10 h-10" aria-hidden="true" />
                      )}
                    </div>
                  )}
                  <span className="absolute top-2 right-2 bg-black/70 text-white px-2 py-0.5 rounded-xs text-[10.5px] font-bold inline-flex items-center gap-1">
                    {item.mediaType === 'video' ? (
                      <>
                        <Play className="w-3 h-3" aria-hidden="true" />
                        <span>فيديو</span>
                      </>
                    ) : (
                      <>
                        <ImageIcon className="w-3 h-3" aria-hidden="true" />
                        <span>صورة</span>
                      </>
                    )}
                  </span>
                </button>

                <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#14866d] truncate">
                        {item.subcategory}
                      </span>
                      {item.displayDate && (
                        <span className="font-mono-tabular text-[#54595d] shrink-0">
                          {item.displayDate}
                        </span>
                      )}
                    </div>
                    <h3 className="wiki-title text-base font-bold text-[#202122] leading-snug">
                      <button
                        type="button"
                        onClick={() => setLightboxItem(item)}
                        className="text-right hover:text-[#3366cc] hover:underline cursor-pointer"
                      >
                        {item.title}
                      </button>
                    </h3>
                    {item.description && (
                      <p className="text-xs text-[#54595d] line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-[#eaecf0] flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#54595d] truncate">{item.sourceLabel}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.articleId && (
                        <a
                          href={getArticlePath(item.articleId)}
                          onClick={(e) => {
                            if (shouldHandleClientNavigation(e)) {
                              e.preventDefault();
                              onOpenArticle(item.articleId!);
                            }
                          }}
                          className="font-bold text-[#3366cc] hover:underline"
                        >
                          المقالة المرتبطة
                        </a>
                      )}
                      {isAdminSession && !item.isArticleDerived && onDeleteMediaItem && (
                        <button
                          type="button"
                          onClick={() => onDeleteMediaItem(item.id)}
                          className="text-[#d33] hover:text-[#9b1c1c] p-1 cursor-pointer"
                          title="حذف من بوابة الفيديو والصور"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="bg-white border border-[#a2a9b1] rounded-xs max-w-3xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#f8f9fa] border-b border-[#eaecf0] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#14866d]">
                  {lightboxItem.subcategory}
                </div>
                <h3 className="wiki-title text-lg font-bold text-[#202122] truncate">
                  {lightboxItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="إغلاق المعاينة"
                className="p-1.5 text-[#54595d] hover:text-[#202122] cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-black flex items-center justify-center max-h-[65vh] overflow-hidden">
              {lightboxItem.mediaType === 'video' ? (
                lightboxYoutubeId ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${lightboxYoutubeId}`}
                    title={lightboxItem.title}
                    className="w-full aspect-video"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video
                    controls
                    src={lightboxItem.url}
                    className="w-full max-h-[65vh]"
                  />
                )
              ) : (
                <img
                  src={sanitizeImageUrl(lightboxItem.url)}
                  alt={lightboxItem.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[65vh] w-auto object-contain"
                />
              )}
            </div>

            <div className="p-4 space-y-2 text-xs">
              {lightboxItem.description && (
                <p className="text-[#202122] leading-relaxed">{lightboxItem.description}</p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[#54595d] pt-1 border-t border-[#eaecf0]">
                <span>
                  المصدر: <strong className="text-[#202122]">{lightboxItem.sourceLabel}</strong>
                  {lightboxItem.displayDate ? ` · ${lightboxItem.displayDate}` : ''}
                </span>
                <div className="flex items-center gap-3">
                  {lightboxItem.articleId && (
                    <a
                      href={getArticlePath(lightboxItem.articleId)}
                      onClick={(e) => {
                        if (shouldHandleClientNavigation(e)) {
                          e.preventDefault();
                          setLightboxItem(null);
                          onOpenArticle(lightboxItem.articleId!);
                        }
                      }}
                      className="font-bold text-[#3366cc] hover:underline"
                    >
                      افتح المقالة المرتبطة
                    </a>
                  )}
                  <a
                    href={lightboxItem.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#3366cc] hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>فتح المصدر الأصلي</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

