import { FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogIn,
  Mail,
  User,
  UserPlus,
  X
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { t3 } from '../i18n/translations';

export type AuthModalMode = 'signin' | 'register' | 'reset';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: AuthModalMode;
  isBusy?: boolean;
  externalError?: string | null;
  onClose: () => void;
  onSignInWithEmail: (email: string, password: string) => Promise<void>;
  onRegisterWithEmail: (displayName: string, email: string, password: string) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  onSignInWithGoogle: () => Promise<void>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthModal({
  isOpen,
  initialMode = 'signin',
  isBusy = false,
  externalError = null,
  onClose,
  onSignInWithEmail,
  onRegisterWithEmail,
  onResetPassword,
  onSignInWithGoogle
}: AuthModalProps) {
  const { lang, isRtl } = useLanguage();
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setLocalError(null);
      setSuccessMessage(null);
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting && !isBusy) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, isBusy, onClose]);

  if (!isOpen) return null;

  const busy = submitting || isBusy;
  const displayedError = localError || externalError;

  const switchMode = (nextMode: AuthModalMode) => {
    setMode(nextMode);
    setLocalError(null);
    setSuccessMessage(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessMessage(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setLocalError(
        t3(
          lang,
          'يرجى إدخال بريد إلكتروني صحيح.',
          'تکایە ئیمەیڵێگ دروست بنویس.',
          'Please enter a valid email address.'
        )
      );
      return;
    }

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        await onResetPassword(trimmedEmail);
        setSuccessMessage(
          t3(
            lang,
            'تم إرسال رابط إعادة تعيين الرمز السري إلى بريدك الإلكتروني.',
            'بەستەری نوێکردنەوەی تێپەڕەوشە ئەڕا ئیمەیڵەکەد کل کریا.',
            'A password reset link has been sent to your email.'
          )
        );
      } catch (err) {
        setLocalError(
          err instanceof Error
            ? err.message
            : t3(
                lang,
                'تعذر إرسال رابط إعادة التعيين. تحقق من البريد الإلكتروني.',
                'نەتوانریا بەستەرەکە کل بکرێد. لە ئیمەیڵەکە دڵنیا بو.',
                'Could not send password reset email.'
              )
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setLocalError(
        t3(
          lang,
          'يجب أن يتكون الرمز السري من 6 أحرف على الأقل.',
          'تێپەڕەوشە ئەبێد لانی کەم 6 پیت یا ژمارە بوود.',
          'Password must be at least 6 characters long.'
        )
      );
      return;
    }

    if (mode === 'register') {
      const trimmedName = displayName.trim();
      if (trimmedName.length < 2) {
        setLocalError(
          t3(
            lang,
            'يرجى إدخال الاسم الكامل (حرفين على الأقل).',
            'تکایە ناوی تەواو بنویس (لانی کەم 2 پیت).',
            'Please enter your full name (at least 2 characters).'
          )
        );
        return;
      }
      if (password !== confirmPassword) {
        setLocalError(
          t3(
            lang,
            'كلمتا المرور غير متطابقتين.',
            'هەردوو تێپەڕەوشەکە یەکسان نین.',
            'Passwords do not match.'
          )
        );
        return;
      }

      setSubmitting(true);
      try {
        await onRegisterWithEmail(trimmedName, trimmedEmail, password);
        onClose();
      } catch (err) {
        setLocalError(
          err instanceof Error
            ? err.message
            : t3(
                lang,
                'تعذر إنشاء الحساب. يرجى المحاولة مرة أخرى.',
                'نەتوانریا هەژمارەکە دروست بکرێد. دووبارە هەوڵ بدە.',
                'Unable to create account. Please try again.'
              )
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Sign in mode
    setSubmitting(true);
    try {
      await onSignInWithEmail(trimmedEmail, password);
      onClose();
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : t3(
              lang,
              'البريد الإلكتروني أو الرمز السري غير صحيح.',
              'ئیمەیڵ یا تێپەڕەوشە هەڵەیە.',
              'Invalid email or password.'
            )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleClick = async () => {
    setLocalError(null);
    setSuccessMessage(null);
    setSubmitting(true);
    try {
      await onSignInWithGoogle();
      onClose();
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : t3(
              lang,
              'تعذر تسجيل الدخول عبر Google.',
              'نەتوانریا وە Google بچیدە ژوورەوە.',
              'Could not sign in with Google.'
            )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) {
          onClose();
        }
      }}
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-[#a2a9b1] dark:border-slate-700 rounded-xs shadow-xl overflow-hidden text-[#202122] dark:text-slate-100"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#f8f9fa] dark:bg-slate-800/80 border-b border-[#eaecf0] dark:border-slate-700 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xs bg-[#eaf3ff] dark:bg-slate-700 border border-[#a7d7f9] dark:border-slate-600 flex items-center justify-center shrink-0">
              {mode === 'register' ? (
                <UserPlus className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
              ) : mode === 'reset' ? (
                <KeyRound className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
              ) : (
                <LogIn className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h2 id="auth-modal-title" className="wiki-title text-lg font-bold leading-tight truncate">
                {mode === 'register'
                  ? t3(lang, 'إنشاء حساب جديد', 'دروستکردنی هەژمارێگ نوو', 'Create Account')
                  : mode === 'reset'
                    ? t3(lang, 'استعادة الرمز السري', 'گەڕانەوەی تێپەڕەوشە', 'Reset Password')
                    : t3(lang, 'تسجيل الدخول', 'چوونە ژوورەوە', 'Sign In')}
              </h2>
              <p className="text-[11px] text-[#54595d] dark:text-slate-400 truncate">
                {t3(
                  lang,
                  'حساب المساهم في موسوعة ويكي فيلي',
                  'هەژماری بەشداربووی زانستنامەی ویکی فەیلی',
                  'Wiki Feyli Contributor Account'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label={t3(lang, 'إغلاق', 'داخستن', 'Close')}
            className="p-1.5 text-[#54595d] hover:text-[#202122] dark:text-slate-400 dark:hover:text-white rounded-xs hover:bg-[#eaecf0] dark:hover:bg-slate-700 cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        {mode !== 'reset' && (
          <div className="grid grid-cols-2 border-b border-[#eaecf0] dark:border-slate-700 bg-[#f8f9fa] dark:bg-slate-800/40 text-xs font-bold">
            <button
              type="button"
              onClick={() => switchMode('signin')}
              disabled={busy}
              className={`py-2.5 text-center border-b-2 transition cursor-pointer ${
                mode === 'signin'
                  ? 'border-[#3366cc] text-[#3366cc] bg-white dark:bg-slate-900'
                  : 'border-transparent text-[#54595d] dark:text-slate-400 hover:text-[#202122] dark:hover:text-slate-200'
              }`}
            >
              {t3(lang, 'تسجيل الدخول', 'چوونە ژوورەوە', 'Sign In')}
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              disabled={busy}
              className={`py-2.5 text-center border-b-2 transition cursor-pointer ${
                mode === 'register'
                  ? 'border-[#3366cc] text-[#3366cc] bg-white dark:bg-slate-900'
                  : 'border-transparent text-[#54595d] dark:text-slate-400 hover:text-[#202122] dark:hover:text-slate-200'
              }`}
            >
              {t3(lang, 'تسجيل حساب جديد', 'تۆمارکردنی هەژمار', 'Register')}
            </button>
          </div>
        )}

        {/* Body */}
        <div className="p-5 space-y-4">
          {displayedError && (
            <div
              role="alert"
              className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-[#b32424] dark:text-red-300 text-xs rounded-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="leading-relaxed">{displayedError}</span>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-[#14866d] dark:text-emerald-300 text-xs rounded-xs flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="leading-relaxed">{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-display-name"
                  className="block font-semibold text-[#202122] dark:text-slate-200 mb-1"
                >
                  {t3(lang, 'الاسم الكامل *', 'ناوی تەواو *', 'Full Name *')}
                </label>
                <div className="relative">
                  <User
                    className={`w-4 h-4 text-[#72777d] absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                      isRtl ? 'right-2.5' : 'left-2.5'
                    }`}
                    aria-hidden="true"
                  />
                  <input
                    id="auth-display-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    disabled={busy}
                    placeholder={t3(
                      lang,
                      'مثال: د. سرمد الفيلي',
                      'نموونە: د. سەرمەد فەیلی',
                      'e.g. Sarmad Al-Feyli'
                    )}
                    className={`w-full py-2 bg-white dark:bg-slate-800 border border-[#a2a9b1] dark:border-slate-600 rounded-xs focus:outline-none focus:border-[#3366cc] ${
                      isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
                    }`}
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block font-semibold text-[#202122] dark:text-slate-200 mb-1"
              >
                {t3(lang, 'البريد الإلكتروني *', 'ئیمەیڵ *', 'Email Address *')}
              </label>
              <div className="relative">
                <Mail
                  className={`w-4 h-4 text-[#72777d] absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                    isRtl ? 'right-2.5' : 'left-2.5'
                  }`}
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  dir="ltr"
                  required
                  maxLength={200}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={busy}
                  placeholder="name@example.com"
                  className={`w-full py-2 bg-white dark:bg-slate-800 border border-[#a2a9b1] dark:border-slate-600 rounded-xs focus:outline-none focus:border-[#3366cc] text-left ${
                    isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
                  }`}
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="auth-password"
                    className="block font-semibold text-[#202122] dark:text-slate-200"
                  >
                    {t3(lang, 'الرمز السري *', 'تێپەڕەوشە *', 'Password *')}
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-[11px] text-[#3366cc] hover:underline cursor-pointer"
                    >
                      {t3(lang, 'نسيت الرمز السري؟', 'تێپەڕەوشەت لەبیرچگە؟', 'Forgot password?')}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <KeyRound
                    className={`w-4 h-4 text-[#72777d] absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                      isRtl ? 'right-2.5' : 'left-2.5'
                    }`}
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    required
                    minLength={6}
                    maxLength={128}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={busy}
                    placeholder="••••••••"
                    className={`w-full py-2 bg-white dark:bg-slate-800 border border-[#a2a9b1] dark:border-slate-600 rounded-xs focus:outline-none focus:border-[#3366cc] text-left ${
                      isRtl ? 'pr-9 pl-9' : 'pl-9 pr-9'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword
                        ? t3(lang, 'إخفاء الرمز السري', 'شاردنەوەی تێپەڕەوشە', 'Hide password')
                        : t3(lang, 'إظهار الرمز السري', 'پیشاندانی تێپەڕەوشە', 'Show password')
                    }
                    className={`absolute top-1/2 -translate-y-1/2 p-1 text-[#72777d] hover:text-[#202122] dark:hover:text-slate-200 cursor-pointer ${
                      isRtl ? 'left-2' : 'right-2'
                    }`}
                  >
                    {showPassword ? (
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block font-semibold text-[#202122] dark:text-slate-200 mb-1"
                >
                  {t3(lang, 'تأكيد الرمز السري *', 'دڵنیاکردنەوەی تێپەڕەوشە *', 'Confirm Password *')}
                </label>
                <div className="relative">
                  <KeyRound
                    className={`w-4 h-4 text-[#72777d] absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                      isRtl ? 'right-2.5' : 'left-2.5'
                    }`}
                    aria-hidden="true"
                  />
                  <input
                    id="auth-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    required
                    minLength={6}
                    maxLength={128}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={busy}
                    placeholder="••••••••"
                    className={`w-full py-2 bg-white dark:bg-slate-800 border border-[#a2a9b1] dark:border-slate-600 rounded-xs focus:outline-none focus:border-[#3366cc] text-left ${
                      isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
                    }`}
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 bg-[#3366cc] hover:bg-[#2a4b8d] disabled:opacity-60 text-white text-xs font-bold rounded-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {busy ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : mode === 'register' ? (
                <UserPlus className="w-4 h-4" aria-hidden="true" />
              ) : mode === 'reset' ? (
                <Mail className="w-4 h-4" aria-hidden="true" />
              ) : (
                <LogIn className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {mode === 'register'
                  ? t3(lang, 'إنشاء الحساب وتسجيل الدخول', 'دروستکردنی هەژمار و چوونە ژوورەوە', 'Create Account & Sign In')
                  : mode === 'reset'
                    ? t3(lang, 'إرسال رابط استعادة الرمز', 'ناردنی بەستەری گەڕانەوە', 'Send Reset Link')
                    : t3(lang, 'دخول بالبريد والرمز', 'چوونە ژوورەوە وە ئیمەیڵ', 'Sign In with Email')}
              </span>
            </button>
          </form>

          {mode === 'reset' ? (
            <button
              type="button"
              onClick={() => switchMode('signin')}
              disabled={busy}
              className="w-full py-2 text-xs text-[#3366cc] hover:underline font-semibold cursor-pointer"
            >
              {t3(lang, 'العودة إلى تسجيل الدخول', 'گەڕانەوە ئەڕا چوونە ژوورەوە', 'Back to Sign In')}
            </button>
          ) : (
            <>
              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[#eaecf0] dark:border-slate-700" />
                <span className="shrink mx-3 text-[11px] text-[#72777d] dark:text-slate-400">
                  {t3(lang, 'أو المتابعة عبر', 'یا بەردەوامبوون وە', 'or continue with')}
                </span>
                <div className="flex-grow border-t border-[#eaecf0] dark:border-slate-700" />
              </div>

              <button
                type="button"
                onClick={handleGoogleClick}
                disabled={busy}
                className="w-full py-2.5 px-4 bg-[#f8f9fa] hover:bg-[#eaf3ff] dark:bg-slate-800 dark:hover:bg-slate-700 text-[#202122] dark:text-slate-100 border border-[#a2a9b1] dark:border-slate-600 text-xs font-bold rounded-xs flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.86z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.09A12 12 0 0 0 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.28a12 12 0 0 0 0 10.76l4-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.09c.95-2.84 3.6-4.96 6.72-4.96z"
                  />
                </svg>
                <span>
                  {t3(lang, 'المتابعة بحساب Google', 'بەردەوامبوون وە هەژماری Google', 'Continue with Google')}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
