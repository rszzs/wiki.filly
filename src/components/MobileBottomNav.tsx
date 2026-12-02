import { Compass, Home, Menu, Search } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { PublicPage } from './Header';

interface MobileBottomNavProps {
  activePage: PublicPage;
  isDrawerOpen: boolean;
  onNavigateHome: () => void;
  onOpenDirectory: () => void;
  onOpenSearch: () => void;
  onToggleDrawer: () => void;
}

export function MobileBottomNav({
  activePage,
  isDrawerOpen,
  onNavigateHome,
  onOpenDirectory,
  onOpenSearch,
  onToggleDrawer
}: MobileBottomNavProps) {
  const { isEn } = useLanguage();

  const items = [
    {
      id: 'home',
      label: isEn ? 'Home' : 'الرئيسية',
      icon: Home,
      active: !isDrawerOpen && activePage === 'home',
      onClick: onNavigateHome
    },
    {
      id: 'directory',
      label: isEn ? 'Portals' : 'البوابات',
      icon: Compass,
      active: !isDrawerOpen && (activePage === 'directory' || activePage === 'article'),
      onClick: onOpenDirectory
    },
    {
      id: 'search',
      label: isEn ? 'Search' : 'البحث',
      icon: Search,
      active: !isDrawerOpen && activePage === 'search',
      onClick: onOpenSearch
    },
    {
      id: 'menu',
      label: isEn ? 'Menu' : 'القائمة',
      icon: Menu,
      active: isDrawerOpen,
      onClick: onToggleDrawer
    }
  ];

  return (
    <nav
      aria-label={isEn ? 'Mobile navigation' : 'التنقل السريع للجوال'}
      className="wiki-mobile-nav wiki-no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#1c1f25]/95 backdrop-blur-md border-t border-[#eaecf0] dark:border-[#2e333d] pb-safe"
    >
      <div className="grid grid-cols-4 h-14 max-w-lg mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-current={item.active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors cursor-pointer ${
                item.active
                  ? 'text-[#3366cc] font-bold'
                  : 'text-[#54595d] hover:text-[#202122]'
              }`}
            >
              {item.active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-4 h-0.5 bg-[#3366cc] rounded-b-xs"
                />
              )}
              <Icon className="w-5 h-5" strokeWidth={item.active ? 2.2 : 1.75} aria-hidden="true" />
              <span className="text-[10.5px] leading-tight whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
