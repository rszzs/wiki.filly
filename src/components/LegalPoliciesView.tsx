import React from 'react';
import { ShieldCheck, Scale, FileText, Mail, BookOpen, ArrowLeft, ArrowRight } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface LegalPoliciesViewProps {
  onGoHome: () => void;
  onGoAbout: () => void;
}

export const LegalPoliciesView: React.FC<LegalPoliciesViewProps> = ({
  onGoHome,
  onGoAbout
}) => {
  const { isEn, dir } = useLanguage();
  const BackArrow = isEn ? ArrowLeft : ArrowRight;

  return (
    <div dir={dir} className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="border-b border-[#A2A9B1] dark:border-slate-700 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[12px] uppercase tracking-wider text-[#54595D] dark:text-slate-400 font-medium">
              {isEn ? 'Governance & Open Knowledge' : 'الحوكمة والتراخيص المعرفية'}
            </p>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#202122] dark:text-slate-100 mt-1 font-serif">
              {isEn
                ? 'Privacy Policy, Terms of Use & Open Content License'
                : 'سياسة الخصوصية وشروط الاستخدام ورخصة المحتوى المفتوح'}
            </h1>
          </div>
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#C8CCD1] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#F8F9FA] dark:hover:bg-slate-700 text-[13px] font-medium text-[#202122] dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BackArrow className="w-3.5 h-3.5" />
            <span>{isEn ? 'Back to Home' : 'العودة للرئيسية'}</span>
          </button>
        </div>
        <p className="text-[13.5px] text-[#54595D] dark:text-slate-400 mt-2">
          {isEn
            ? 'Last updated: November 2026 — Wiki Feyli Digital Encyclopedia Editorial Board'
            : 'آخر تحديث: تشرين الثاني 2026 — هيئة التحرير والتوثيق في موسوعة ويكي فيلي الرقمية'}
        </p>
      </div>

      {/* Section 1: Open Content License (CC BY-SA 4.0) */}
      <section className="rounded border border-[#EAECF0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2.5 border-b border-[#EAECF0] dark:border-slate-800 pb-2.5">
          <BookOpen className="w-5 h-5 text-[#3366CC] dark:text-blue-400 shrink-0" />
          <h2 className="text-[18px] font-bold text-[#202122] dark:text-slate-100 font-serif">
            {isEn
              ? '1. Open Content License (CC BY-SA 4.0)'
              : '١. رخصة المحتوى المفتوح (CC BY-SA 4.0)'}
          </h2>
        </div>
        <p className="text-[14.5px] leading-7 text-[#202122] dark:text-slate-200">
          {isEn
            ? 'All original encyclopedic text published in Wiki Feyli is released under the Creative Commons Attribution-ShareAlike 4.0 International License (CC BY-SA 4.0), unless explicitly noted otherwise on archival documents or third-party historical photographs.'
            : 'تُتاح جميع النصوص الموسوعية الأصلية المنشورة في «ويكي فيلي» بموجب رخصة المشاع الإبداعي: نَسب المُصنَّف – الترخيص بالمثل 4.0 دولي (CC BY-SA 4.0)، ما لم يُنص صراحةً على خلاف ذلك في الوثائق الأرشيفية أو الصور التاريخية المنسوبة لجهات خارجية.'}
        </p>
        <ul className="list-disc ps-5 space-y-1.5 text-[14px] text-[#3B3E42] dark:text-slate-300">
          <li>
            {isEn
              ? 'Attribution: Researchers, educators, and media outlets may quote or republish articles provided clear attribution to Wiki Feyli and the relevant article URL is included.'
              : 'النسب الأكاديمي: يُسمح للباحثين والمنصات التعليمية والإعلامية بالاقتباس وإعادة النشر مع ذكر مصدر «موسوعة ويكي فيلي» ورابط المقالة.'}
          </li>
          <li>
            {isEn
              ? 'ShareAlike: Derivative works built from Wiki Feyli text must be distributed under the same open license.'
              : 'الترخيص بالمثل: تخضع الأعمال المشتقة من نصوص الموسوعة للرخصة المفتوحة ذاتها ضماناً لاستدامة المعرفة الحرة.'}
          </li>
          <li>
            {isEn
              ? 'Historical Decrees & Public Documents: Official legislative texts and public-domain decrees are preserved for historical documentation and educational verification.'
              : 'الوثائق الرسمية والقرارات التاريخية: تُحفظ النصوص التشريعية والقرارات العامة لأغراض التوثيق التاريخي والبحث العلمي.'}
          </li>
        </ul>
      </section>

      {/* Section 2: Privacy Policy */}
      <section className="rounded border border-[#EAECF0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2.5 border-b border-[#EAECF0] dark:border-slate-800 pb-2.5">
          <ShieldCheck className="w-5 h-5 text-[#14866D] dark:text-emerald-400 shrink-0" />
          <h2 className="text-[18px] font-bold text-[#202122] dark:text-slate-100 font-serif">
            {isEn ? '2. Privacy Policy' : '٢. سياسة الخصوصية وحماية البيانات'}
          </h2>
        </div>
        <p className="text-[14.5px] leading-7 text-[#202122] dark:text-slate-200">
          {isEn
            ? 'Wiki Feyli is designed to respect reader privacy. You can browse all articles, portals, maps, timelines, and the trilingual dictionary without creating an account.'
            : 'صُممت «ويكي فيلي» لاحترام خصوصية القرّاء؛ إذ يمكنك تصفح جميع المقالات والبوابات والخرائط والخط الزمني والقاموس الفيلي دون الحاجة إلى إنشاء حساب أو مشاركة بياناتك الشخصية.'}
        </p>
        <ul className="list-disc ps-5 space-y-1.5 text-[14px] text-[#3B3E42] dark:text-slate-300">
          <li>
            {isEn
              ? 'Contributor Sign-In: When you voluntarily sign in with Google to submit edits, propose articles, or participate in editorial review, we store only your display name, email address (for administrative accountability), and revision history.'
              : 'تسجيل دخول المساهمين: عند تسجيل الدخول الطوعي عبر حساب Google لاقتراح مقالات أو تعديلات، نحتفظ فقط بالاسم الظاهر والبريد الإلكتروني (لأغراض التوثيق والمراجعة التحريرية) وسجل المساهمات.'}
          </li>
          <li>
            {isEn
              ? 'Local Preferences: Language choice (Arabic/English), reading theme (Light/Dark), and offline caches are stored strictly in your browser.'
              : 'التفضيلات المحلية: تُحفظ إعدادات اللغة (العربية/الإنجليزية) ووضع القراءة (فاتح/داكن) والذاكرة المؤقتة للتصفح دون اتصال على جهازك فقط.'}
          </li>
          <li>
            {isEn
              ? 'No Commercial Tracking: Wiki Feyli does not sell user data or run third-party advertising trackers.'
              : 'انعدام التتبع التجاري: لا تبيع موسوعة ويكي فيلي بيانات الزوار ولا تستخدم أدوات تتبع إعلانية.'}
          </li>
        </ul>
      </section>

      {/* Section 3: Editorial Standards & Terms of Use */}
      <section className="rounded border border-[#EAECF0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2.5 border-b border-[#EAECF0] dark:border-slate-800 pb-2.5">
          <Scale className="w-5 h-5 text-[#9C5B1A] dark:text-amber-400 shrink-0" />
          <h2 className="text-[18px] font-bold text-[#202122] dark:text-slate-100 font-serif">
            {isEn
              ? '3. Terms of Use & Editorial Verification'
              : '٣. شروط الاستخدام ومنهجية التحقق التحريري'}
          </h2>
        </div>
        <p className="text-[14.5px] leading-7 text-[#202122] dark:text-slate-200">
          {isEn
            ? 'All community edits and new article proposals enter a moderated review queue before publication to uphold neutral academic tone, verifiable citations, and historical accuracy.'
            : 'تخضع جميع مقترحات التعديل والمقالات الجديدة لمراجعة هيئة التحرير قبل النشر لضمان الحياد الأكاديمي وتوثيق المصادر وصحة الوقائع التاريخية والأنساب.'}
        </p>
        <ul className="list-disc ps-5 space-y-1.5 text-[14px] text-[#3B3E42] dark:text-slate-300">
          <li>
            {isEn
              ? 'Contributors agree to cite reliable historical, academic, or official sources and refrain from hate speech, defamation, or copyright infringement.'
              : 'يلتزم المساهمون بإسناد المعلومات إلى مراجع تاريخية أو أكاديمية أو وثائق رسمية، والامتناع عن خطاب الكراهية أو التشهير أو انتهاك حقوق الملكية.'}
          </li>
          <li>
            {isEn
              ? 'Historical biographies and tribal genealogies reflect documented research and remain open to substantiated corrections via each article’s Talk & Error Report tool.'
              : 'تعكس التراجم التاريخية والأنساب العشائرية خلاصة المصادر الموثقة، وتظل مفتوحةً للتصويب الموثّق عبر أداة «الإبلاغ عن خطأ» وصفحة النقاش في كل مقالة.'}
          </li>
        </ul>
      </section>

      {/* Section 4: Corrections & Contact */}
      <section className="rounded border border-[#EAECF0] dark:border-slate-800 bg-[#F8F9FA] dark:bg-slate-900/60 p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2.5 border-b border-[#EAECF0] dark:border-slate-800 pb-2.5">
          <Mail className="w-5 h-5 text-[#3366CC] dark:text-blue-400 shrink-0" />
          <h2 className="text-[18px] font-bold text-[#202122] dark:text-slate-100 font-serif">
            {isEn
              ? '4. Editorial Corrections & Institutional Inquiries'
              : '٤. تصويب الأخطاء والتواصل مع هيئة التحرير'}
          </h2>
        </div>
        <p className="text-[14.5px] leading-7 text-[#202122] dark:text-slate-200">
          {isEn
            ? 'To request a factual correction, submit archival documents, or request copyright takedown review, use the "Report Error" button inside any article or submit a documented note on the article’s Talk tab. Our review team audits reports routinely.'
            : 'لطلب تصويب معلومة تاريخية، أو إرسال وثائق أرشيفية، أو طلب مراجعة حقوق نشر، يمكنك استخدام زر «الإبلاغ عن خطأ توثيقي» الموجود داخل كل مقالة، أو إضافة ملاحظة موثّقة في تبويب «نقاش»، حيث تراجع هيئة التحرير البلاغات دورياً.'}
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onGoAbout}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#3366CC] hover:bg-[#2A4B8D] text-white text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{isEn ? 'Read About Wiki Feyli' : 'اقرأ عن مشروع ويكي فيلي'}</span>
          </button>
        </div>
      </section>
    </div>
  );
};
