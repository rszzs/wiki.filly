import React, { useState, useEffect, useCallback } from 'react';
import { Download, Share, PlusSquare, WifiOff, X, Smartphone } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent;
    const iOS = /iPad|iPhone|iPod/.test(ua) && !(window as unknown as { MSStream?: unknown }).MSStream;
    setIsIOS(iOS);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'accepted') setIsInstalled(true);
    return outcome;
  }, [deferredPrompt]);

  return {
    canPrompt: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    promptInstall
  };
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return isOnline;
}

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'footer' | 'compact';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'sidebar',
  className = ''
}) => {
  const { isEn, dir } = useLanguage();
  const { canPrompt, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (canPrompt) {
      await promptInstall();
      return;
    }
    setShowGuideModal(true);
  };

  const label = isEn ? 'Install App' : 'تثبيت التطبيق';
  const subLabel = isEn
    ? 'Read Wiki Feyli offline as an app'
    : 'تصفح ويكي فيلي كتطبيق على جهازك';

  return (
    <>
      {variant === 'sidebar' ? (
        <button
          type="button"
          onClick={handleClick}
          className={`w-full flex items-center gap-2 px-2.5 py-2 rounded border border-[#C8CCD1] dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:border-[#3366CC] hover:bg-[#EAF3FF]/60 dark:hover:bg-slate-800 text-[12.5px] font-medium text-[#202122] dark:text-slate-100 transition-colors cursor-pointer text-start ${className}`}
          title={subLabel}
        >
          <Download className="w-3.5 h-3.5 text-[#3366CC] dark:text-blue-400 shrink-0" />
          <span className="truncate flex-1">{label}</span>
        </button>
      ) : variant === 'footer' ? (
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex items-center gap-1.5 text-[12px] text-[#3366CC] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer ${className}`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>{label}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#C8CCD1] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#F8F9FA] dark:hover:bg-slate-700 text-[12px] font-medium text-[#202122] dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer ${className}`}
        >
          <Download className="w-3.5 h-3.5 text-[#3366CC] dark:text-blue-400" />
          <span>{label}</span>
        </button>
      )}

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            dir={dir}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-md border border-[#A2A9B1] dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-xl text-[#202122] dark:text-slate-100"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#EAECF0] dark:border-slate-800">
              <div>
                <h3 className="text-[16px] font-bold">
                  {isEn ? 'Install Wiki Feyli on Your Device' : 'تثبيت موسوعة ويكي فيلي على جهازك'}
                </h3>
                <p className="text-[12.5px] text-[#54595D] dark:text-slate-400 mt-0.5">
                  {isEn
                    ? 'Quick home-screen access and offline article reading'
                    : 'وصول سريع من الشاشة الرئيسية وتصفح موثوق حتى عند ضعف الاتصال'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1 text-[#54595D] hover:text-[#202122] dark:text-slate-400 dark:hover:text-white cursor-pointer"
                aria-label={isEn ? 'Close' : 'إغلاق'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed">
              {isIOS ? (
                <>
                  <p className="font-semibold text-[#202122] dark:text-slate-100">
                    {isEn ? 'On iPhone / iPad (Safari):' : 'على أجهزة iPhone و iPad (متصفح Safari):'}
                  </p>
                  <ol className="space-y-2.5 text-[#3B3E42] dark:text-slate-300">
                    <li className="flex items-start gap-2.5">
                      <Share className="w-4 h-4 text-[#3366CC] dark:text-blue-400 mt-0.5 shrink-0" />
                      <span>
                        {isEn
                          ? '1. Tap the Share button at the bottom (or top) bar of Safari.'
                          : '1. اضغط على زر «مشاركة» (Share) في شريط متصفح Safari.'}
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <PlusSquare className="w-4 h-4 text-[#3366CC] dark:text-blue-400 mt-0.5 shrink-0" />
                      <span>
                        {isEn
                          ? '2. Scroll down and tap "Add to Home Screen", then tap "Add".'
                          : '2. مرّر للأسفل واختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen) ثم اضغط «إضافة».'}
                      </span>
                    </li>
                  </ol>
                </>
              ) : (
                <>
                  <p className="text-[#3B3E42] dark:text-slate-300">
                    {isEn
                      ? 'Use your browser menu to install Wiki Feyli as a standalone desktop or mobile application:'
                      : 'يمكنك تثبيت «ويكي فيلي» كتطبيق مستقل عبر قائمة المتصفح:'}
                  </p>
                  <ul className="space-y-1.5 text-[13px] text-[#54595D] dark:text-slate-400 list-disc ps-5">
                    <li>
                      {isEn
                        ? 'Chrome / Edge: Open the browser menu (⋮) and choose "Install Wiki Feyli" or "Add to Home Screen".'
                        : 'Chrome / Edge: افتح قائمة المتصفح (⋮) واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».'}
                    </li>
                    <li>
                      {isEn
                        ? 'Safari (iOS/macOS): Tap Share → Add to Home Screen / Add to Dock.'
                        : 'Safari: اضغط على «مشاركة» ثم «إضافة إلى الشاشة الرئيسية».'}
                    </li>
                  </ul>
                </>
              )}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="px-4 py-1.5 rounded bg-[#3366CC] hover:bg-[#2A4B8D] text-white text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isEn ? 'Got it' : 'حسناً'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { isEn, dir } = useLanguage();

  if (isOnline) return null;

  return (
    <div
      dir={dir}
      role="status"
      aria-live="polite"
      className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:end-4 z-50 max-w-md rounded-md border border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/95 px-4 py-2.5 shadow-lg flex items-center gap-2.5 text-[13px] text-amber-950 dark:text-amber-100"
    >
      <WifiOff className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
      <span>
        {isEn
          ? 'You are currently offline. Cached articles remain readable; edits will sync once reconnected.'
          : 'أنت غير متصل بالإنترنت حالياً. يمكنك متابعة قراءة المقالات المحفوظة، وستُرسل التعديلات عند عودة الاتصال.'}
      </span>
    </div>
  );
};
