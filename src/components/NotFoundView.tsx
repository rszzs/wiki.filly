import React, { useState } from 'react';
import { Search, Home, Compass, FileQuestion } from 'lucide-react';
import { WIKI_PORTALS, WikiPortal } from '../types/encyclopedia';
import { useLanguage } from '../i18n/LanguageContext';
import { translatePortalLabel } from '../i18n/translations';

interface NotFoundViewProps {
  requestedPath: string;
  onGoHome: () => void;
  onOpenSearch: (query?: string) => void;
  onOpenPortal: (portal: WikiPortal) => void;
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({
  requestedPath,
  onGoHome,
  onOpenSearch,
  onOpenPortal
}) => {
  const { lang, isEn, dir } = useLanguage();
  const [quickQuery, setQuickQuery] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onOpenSearch(quickQuery.trim());
  };

  return (
    <div dir={dir} className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      <div className="rounded border border-[#C8CCD1] dark:border-slate-700 bg-white dark:bg-slate-900 p-6 sm:p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-[#F8F9FA] dark:bg-slate-800 border border-[#EAECF0] dark:border-slate-700 text-[#54595D] dark:text-slate-300 flex items-center justify-center mx-auto">
          <FileQuestion className="w-6 h-6" />
        </div>
        <div className="text-[12px] font-semibold uppercase tracking-widest text-[#54595D] dark:text-slate-400">
          404 · {isEn ? 'Page Not Found' : 'الصفحة غير موجودة'}
        </div>
        <h1 className="text-[24px] sm:text-[28px] font-bold text-[#202122] dark:text-slate-100 font-serif">
          {isEn
            ? 'We could not find the requested encyclopedia page'
            : 'تعذّر العثور على الصفحة المطلوبة في الموسوعة'}
        </h1>
        <p className="text-[14px] text-[#54595D] dark:text-slate-400 max-w-lg mx-auto leading-6">
          {isEn
            ? 'The link may have moved or the article title may not exist yet. Try searching Wiki Feyli below or explore one of our nine specialized portals.'
            : 'ربما نُقل الرابط أو أن المقالة المطلوبة لم تُنشأ بعد. يمكنك البحث في محتويات «ويكي فيلي» أدناه أو تصفح إحدى البوابات التسع.'}
        </p>
        {requestedPath && (
          <div className="inline-block px-3 py-1 rounded bg-[#F8F9FA] dark:bg-slate-800 border border-[#EAECF0] dark:border-slate-700 text-[12px] font-mono text-[#54595D] dark:text-slate-400 break-all">
            {requestedPath}
          </div>
        )}

        <form onSubmit={handleSubmit} className="max-w-md mx-auto flex gap-2 pt-2">
          <input
            type="text"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder={
              isEn ? 'Search Wiki Feyli...' : 'ابحث في موسوعة ويكي فيلي...'
            }
            className="flex-1 rounded border border-[#A2A9B1] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[13.5px] text-[#202122] dark:text-slate-100 focus:outline-none focus:border-[#3366CC]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#3366CC] hover:bg-[#2A4B8D] text-white text-[13.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{isEn ? 'Search' : 'بحث'}</span>
          </button>
        </form>

        <div className="pt-2">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-[#C8CCD1] dark:border-slate-700 bg-[#F8F9FA] dark:bg-slate-800 hover:bg-[#EAECF0] dark:hover:bg-slate-700 text-[13.5px] font-medium text-[#202122] dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>{isEn ? 'Return to Home Page' : 'العودة إلى الصفحة الرئيسية'}</span>
          </button>
        </div>
      </div>

      {/* Portal Quick Links */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-[14px] font-bold text-[#202122] dark:text-slate-100">
          <Compass className="w-4 h-4 text-[#3366CC] dark:text-blue-400" />
          <span>{isEn ? 'Browse Encyclopedia Portals' : 'تصفح بوابات الموسوعة'}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {WIKI_PORTALS.map((portal) => (
            <button
              key={portal.id}
              type="button"
              onClick={() => onOpenPortal(portal.id)}
              className="rounded border border-[#EAECF0] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#3366CC] px-3.5 py-2.5 text-start text-[13.5px] font-medium text-[#3366CC] dark:text-blue-400 transition-colors cursor-pointer"
            >
              {translatePortalLabel(portal.id, lang)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
