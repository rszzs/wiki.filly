import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { t3 } from '../i18n/translations';

interface BackToTopButtonProps {
  compactBottom?: boolean;
}

export function BackToTopButton({ compactBottom = false }: BackToTopButtonProps) {
  const { lang } = useLanguage();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible((window.scrollY || document.documentElement.scrollTop || 0) > 420);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  const label = t3(lang, 'العودة إلى الأعلى', 'گەڕیانەوە ئەڕا سەرەوە', 'Back to top');

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label={label}
      title={label}
      className={`fixed z-30 end-4 sm:end-6 ${
        compactBottom ? 'bottom-5' : 'bottom-20 lg:bottom-6'
      } w-10 h-10 rounded-xs bg-white/95 dark:bg-slate-800/95 hover:bg-[#eaf3ff] dark:hover:bg-slate-700 text-[#202122] dark:text-slate-100 hover:text-[#3366cc] border border-[#a2a9b1] dark:border-slate-600 shadow-md flex items-center justify-center transition cursor-pointer wiki-no-print`}
    >
      <ArrowUp className="w-4 h-4" aria-hidden="true" />
    </button>
  );
}
