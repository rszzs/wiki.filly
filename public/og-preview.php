<?php
declare(strict_types=1);

/**
 * Dynamic OpenGraph / Twitter Link Preview Renderer for Hostinger Shared Hosting.
 * Serves accurate per-article, per-portal, and per-page Link Preview cards
 * (title, description, and WhatsApp-compatible <=205KB JPEG thumbnail)
 * to WhatsApp, Telegram, Facebook, X, Discord, iMessage, and search crawlers.
 */

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: public, max-age=300');
header('X-Content-Type-Options: nosniff');

const DEFAULT_ORIGIN = 'https://wikifilly.com';
const FIRESTORE_PROJECT = 'gen-lang-client-0658291618';
const FIRESTORE_DATABASE = 'ai-studio-remix-72cf5edf-3b4b-4b6c-9ef8-411f55a0f039';
const DEFAULT_OG_IMAGE_REL = '/assets/og/default-og.jpg';

function resolveOrigin(): string {
    $rawHost = strtolower(trim((string)($_SERVER['HTTP_HOST'] ?? '')));
    if ($rawHost !== '' && preg_match('/^[a-z0-9.-]+(?::\d+)?$/', $rawHost)) {
        $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
            || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https')
            ? 'https'
            : 'https';
        return $scheme . '://' . $rawHost;
    }
    return DEFAULT_ORIGIN;
}

function escapeAttr(string $value): string {
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function stripWikiMarkup(string $raw): string {
    $clean = preg_replace('/\[\[([^|\]]+)\|([^\]]+)\]\]/u', '$2', $raw) ?? $raw;
    $clean = preg_replace('/\[\[([^\]]+)\]\]/u', '$1', $clean) ?? $clean;
    $clean = preg_replace("/'''|''|\*\*|\[\d+\]/u", '', $clean) ?? $clean;
    $clean = preg_replace('/\s+/u', ' ', $clean) ?? $clean;
    return trim($clean);
}

function truncateDesc(string $raw, int $maxLen = 160): string {
    $clean = stripWikiMarkup($raw);
    if (function_exists('mb_strlen') && function_exists('mb_substr')) {
        if (mb_strlen($clean, 'UTF-8') <= $maxLen) {
            return $clean;
        }
        $sliced = mb_substr($clean, 0, $maxLen - 1, 'UTF-8');
        $lastSpace = mb_strrpos($sliced, ' ', 0, 'UTF-8');
        if ($lastSpace !== false && $lastSpace > 80) {
            $sliced = mb_substr($sliced, 0, $lastSpace, 'UTF-8');
        }
        return rtrim($sliced) . '…';
    }
    return strlen($clean) > $maxLen ? substr($clean, 0, $maxLen - 3) . '...' : $clean;
}

$portalMetaMap = [
    'articles' => [
        'portalAr' => 'المقالات والدراسات',
        'titleAr' => 'بوابة المقالات والدراسات — ويكي فيلي',
        'descAr' => 'دراسات تاريخية وثقافية واجتماعية واقتصادية موثقة حول تاريخ وتراث الأكراد الفيليين.',
        'titleSdh' => 'دەروازەی وتارەیل و لێکۆڵینەوە — ویکی فیلی',
        'descSdh' => 'لێکۆڵینەوەی مێژوویی و کەلەپووری و کۆمەڵایەتی دەربارەی کوردەیل فیلی.',
        'titleEn' => 'Articles & Studies Portal — Wiki Feyli',
        'descEn' => 'Documented historical, cultural, social, and economic studies on Feyli Kurdish heritage.',
        'image' => '/assets/og/crafts.jpg',
    ],
    'personalities' => [
        'portalAr' => 'الشخصيات والأعلام',
        'titleAr' => 'بوابة الشخصيات والأعلام — ويكي فيلي',
        'descAr' => 'تراجم وسير موثقة للرواد والعلماء والقادة والشعراء والفنانين والأعلام الفيليين.',
        'titleSdh' => 'دەروازەی کەسایەتییەیل و ناودارەیل — ویکی فیلی',
        'descSdh' => 'ژیاننامەی بەڵگەنامەکریای پێشەنگەیل، زانایەیل، شاعیرەیل و هونەرمەندەیل فیلی.',
        'titleEn' => 'Personalities & Biographies — Wiki Feyli',
        'descEn' => 'Verified biographies of Feyli Kurdish pioneers, scholars, poets, artists, and public figures.',
        'image' => '/assets/og/shorja.jpg',
    ],
    'cities' => [
        'portalAr' => 'المدن والمعالم والأسواق',
        'titleAr' => 'بوابة المدن والمعالم والأسواق — ويكي فيلي',
        'descAr' => 'المدن التاريخية والأسواق التراثية والمعالم الأثرية في بغداد وخانقين ومندلي وبدرة وإيلام.',
        'titleSdh' => 'دەروازەی شارەیل و بازاڕەیل مێژوویی — ویکی فیلی',
        'descSdh' => 'شارەیل مێژوویی و بازاڕەیل کەلەپووری لە بەغدا و خانەقین و مەندەلی و بەدرە و ئیلام.',
        'titleEn' => 'Cities, Landmarks & Markets — Wiki Feyli',
        'descEn' => 'Historic cities, heritage markets, and landmarks across Baghdad, Khanaqin, Mandali, Badra, and Ilam.',
        'image' => '/assets/og/khanaqin.jpg',
    ],
    'tribes' => [
        'portalAr' => 'العشائر والأنساب',
        'titleAr' => 'بوابة العشائر والأنساب — ويكي فيلي',
        'descAr' => 'الخارطة العشائرية التفاعلية للقبائل والعشائر الفيلية في العراق وإيران والشتات.',
        'titleSdh' => 'دەروازەی عەشیرەتەیل و ڕەچەڵەک — ویکی فیلی',
        'descSdh' => 'نەخشەی عەشیرەتەیل و هۆزەیل کورد فیلی لە عێراق و ئێران و دەرەوەی وڵات.',
        'titleEn' => 'Tribes & Genealogies — Wiki Feyli',
        'descEn' => 'Interactive directory of Feyli Kurdish tribes, clans, and lineages across Iraq, Iran, and the diaspora.',
        'image' => '/assets/og/ilam.jpg',
    ],
    'documents' => [
        'portalAr' => 'الوثائق والقرارات',
        'titleAr' => 'بوابة الوثائق والقرارات — ويكي فيلي',
        'descAr' => 'أرشيف الوثائق الرسمية والقرارات التاريخية والمعاهدات وقرار 666 وإلغائه.',
        'titleSdh' => 'دەروازەی بەڵگەنامەیل و بڕیارەیل — ویکی فیلی',
        'descSdh' => 'ئەرشیڤی بەڵگەنامە فەرمییەیل و بڕیارەیل مێژوویی و بڕیاری ٦٦٦ و هەڵوەشانەوەی.',
        'titleEn' => 'Documents & Decrees — Wiki Feyli',
        'descEn' => 'Official archival decrees, treaties, judicial rulings, and Decree 666 records.',
        'image' => '/assets/og/ilam.jpg',
    ],
    'martyrs' => [
        'portalAr' => 'بوابة الشهداء',
        'titleAr' => 'بوابة الشهداء — ويكي فيلي',
        'descAr' => 'توثيق رموز الشهادة وشهداء التهجير القسري والتغييب والذاكرة الجمعية الفيلية.',
        'titleSdh' => 'دەروازەی شەهیدەیل — ویکی فیلی',
        'descSdh' => 'بەڵگەنامەکردنی شەهیدەیل کۆچپێکردنی زۆرەملێ و ونکراوەیل و یادەوەری گشتیی فیلی.',
        'titleEn' => 'Martyrs Portal — Wiki Feyli',
        'descEn' => 'Documenting martyrs of forced deportation, disappearance, and Feyli collective memory.',
        'image' => '/assets/og/memorial.jpg',
    ],
    'media' => [
        'portalAr' => 'بوابة الفيديو والصور',
        'titleAr' => 'بوابة الفيديو والصور — ويكي فيلي',
        'descAr' => 'أرشيف الصور التاريخية والوثائقية والتقارير المرئية لتراث الأكراد الفيليين.',
        'titleSdh' => 'دەروازەی ڤیدیۆ و وێنەیل — ویکی فیلی',
        'descSdh' => 'ئەرشیڤی وێنەیل مێژوویی و بەڵگەنامەیی و ڕاپۆرتەیل ڤیدیۆیی کەلەپووری فیلی.',
        'titleEn' => 'Video & Photo Archive — Wiki Feyli',
        'descEn' => 'Historical photography, archival media, and documentary footage of Feyli Kurdish heritage.',
        'image' => '/assets/og/shorja.jpg',
    ],
    'timeline' => [
        'portalAr' => 'الخط الزمني',
        'titleAr' => 'الخط الزمني التاريخي — ويكي فيلي',
        'descAr' => 'المحطات التاريخية الموثقة من العصور القديمة والوسيطة حتى القرن العشرين والعصر الحديث.',
        'titleSdh' => 'هێڵی کاتی مێژوویی — ویکی فیلی',
        'descSdh' => 'وێستگەیل مێژوویی بەڵگەنامەکریای لە سەردەمە کۆنەکانەوە تا سەدەی بیستەم و ئەمڕوو.',
        'titleEn' => 'Historical Timeline — Wiki Feyli',
        'descEn' => 'Chronological milestones from ancient and medieval history to the 20th century and modern era.',
        'image' => '/assets/og/khanaqin.jpg',
    ],
    'dictionary' => [
        'portalAr' => 'القاموس والأمثال',
        'titleAr' => 'القاموس والأمثال الفيلية — ويكي فيلي',
        'descAr' => 'القاموس التفاعلي للهجة الكردية الجنوبية (الفيلية) والأمثال الشعبية والحكم التراثية.',
        'titleSdh' => 'فەرهەنگ و پەندەیل فیلی — ویکی فیلی',
        'descSdh' => 'فەرهەنگ کارلێکەرانەی کوردیی خوارگ (فیلی) و پەندەیل پێشینان و وتەیل کەلەپووری.',
        'titleEn' => 'Feyli Dictionary & Proverbs — Wiki Feyli',
        'descEn' => 'Interactive Southern Kurdish (Feyli) lexicon, proverbs, and traditional expressions.',
        'image' => '/assets/og/crafts.jpg',
    ],
];

$portalArToImage = [];
foreach ($portalMetaMap as $pInfo) {
    $portalArToImage[$pInfo['portalAr']] = $pInfo['image'];
}

$legacyToOgImage = [
    '/assets/images/baghdad_shorja_bazaar_1795647836203.jpg' => '/assets/og/shorja.jpg',
    '/assets/images/feyli_heritage_crafts_1795647837850.jpg' => '/assets/og/crafts.jpg',
    '/assets/images/feyli_memorial_courtyard_1795647838673.jpg' => '/assets/og/memorial.jpg',
    '/assets/images/ilam_wali_fortress_1795647836912.jpg' => '/assets/og/ilam.jpg',
    '/assets/images/khanaqin_alwand_bridge_1795647834570.jpg' => '/assets/og/khanaqin.jpg',
];

function resolvePreviewImage(string $origin, string $rawImage, string $portalAr, array $portalArToImage, array $legacyToOgImage): string {
    $cleaned = trim($rawImage);
    $unsupported = $cleaned !== '' && preg_match('/\.(?:svg|webp|avif)(?:$|[?#])/i', $cleaned);
    if ($cleaned !== '' && !$unsupported) {
        if (preg_match('/^https?:\/\//i', $cleaned)) {
            return $cleaned;
        }
        $normalized = strpos($cleaned, '/src/assets/images/') === 0
            ? str_replace('/src/assets/images/', '/assets/images/', $cleaned)
            : (strpos($cleaned, '/') === 0 ? $cleaned : '/' . $cleaned);
        $optimized = $legacyToOgImage[$normalized] ?? $normalized;
        return $origin . $optimized;
    }
    $fallbackRel = $portalArToImage[$portalAr] ?? DEFAULT_OG_IMAGE_REL;
    return $origin . $fallbackRel;
}

function fetchFirestoreArticle(string $articleId): ?array {
    if (!preg_match('/^[a-zA-Z0-9_-]{1,120}$/', $articleId)) {
        return null;
    }
    $url = sprintf(
        'https://firestore.googleapis.com/v1/projects/%s/databases/%s/documents/articles/%s',
        rawurlencode(FIRESTORE_PROJECT),
        rawurlencode(FIRESTORE_DATABASE),
        rawurlencode($articleId)
    );

    $body = false;
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        if ($ch !== false) {
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => 2,
                CURLOPT_CONNECTTIMEOUT => 1,
                CURLOPT_FOLLOWLOCATION => false,
                CURLOPT_HTTPHEADER => ['Accept: application/json'],
            ]);
            $result = curl_exec($ch);
            $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);
            if ($status === 200 && is_string($result)) {
                $body = $result;
            }
        }
    } else {
        $ctx = stream_context_create(['http' => ['timeout' => 2, 'ignore_errors' => true]]);
        $result = @file_get_contents($url, false, $ctx);
        if (is_string($result)) {
            $body = $result;
        }
    }

    if (!is_string($body) || $body === '') {
        return null;
    }
    $json = json_decode($body, true);
    if (!is_array($json) || empty($json['fields']) || !is_array($json['fields'])) {
        return null;
    }
    $f = $json['fields'];
    $name = trim((string)($f['name']['stringValue'] ?? ''));
    if ($name === '') {
        return null;
    }
    return [
        'name' => $name,
        'subtitle' => trim((string)($f['subtitle']['stringValue'] ?? '')),
        'summary' => trim((string)($f['summary']['stringValue'] ?? '')),
        'imageUrl' => trim((string)($f['imageUrl']['stringValue'] ?? '')),
        'portal' => trim((string)($f['portal']['stringValue'] ?? '')),
    ];
}

$origin = resolveOrigin();
$requestUri = (string)($_SERVER['REQUEST_URI'] ?? '/');
$rawPath = (string)(parse_url($requestUri, PHP_URL_PATH) ?: '/');
$rawPath = rtrim($rawPath, '/');
if ($rawPath === '') {
    $rawPath = '/';
}

$rawLang = strtolower(trim((string)($_GET['lang'] ?? 'ar')));
$lang = $rawLang === 'sdh' ? 'sdh' : ($rawLang === 'en' ? 'en' : 'ar');
$ogLocale = $lang === 'sdh' ? 'sdh_IQ' : ($lang === 'en' ? 'en_US' : 'ar_IQ');

$pick = static function (string $ar, string $sdh, string $en) use ($lang): string {
    return $lang === 'sdh' ? $sdh : ($lang === 'en' ? $en : $ar);
};

$siteSuffix = $pick('ويكي فيلي', 'ویکی فیلی', 'Wiki Feyli');
$title = $pick(
    'ويكي فيلي — الموسوعة الحرة للأكراد الفيليين',
    'ویکی فیلی — موسوعەی ئازادی کوردەیل فیلی',
    'Wiki Feyli — The Free Encyclopedia of Feyli Kurds'
);
$description = $pick(
    'موسوعة توثيقية حرة شاملة لتراث وتاريخ وأعلام وعشائر ومدن الأكراد الفيليين بالعربية والكردية الجنوبية والإنجليزية.',
    'موسوعەیەگ ئازاد و بەڵگەنامەیی ئەڕا مێژوو و کەلەپوور و کەسایەتییەیل و عەشیرەتەیل و شارەیل کورد فیلی وە زمان عەرەبی و کوردیی خوارگ و ئینگلیزی.',
    'An open trilingual encyclopedia documenting Feyli Kurdish history, biographies, tribes, cities, documents, and Southern Kurdish heritage.'
);
$image = $origin . DEFAULT_OG_IMAGE_REL;
$imageAlt = $title;
$ogType = 'website';
$langSuffix = $lang === 'ar' ? '' : '?lang=' . $lang;
$canonical = $origin . ($rawPath === '/' ? '/' : $rawPath) . $langSuffix;

$segments = array_values(array_filter(explode('/', ltrim($rawPath, '/')), static fn($s) => $s !== ''));
$segments = array_map(static fn($s) => urldecode($s), $segments);

if (($segments[0] ?? '') === 'article' && !empty($segments[1])) {
    $articleId = $segments[1];
    $art = fetchFirestoreArticle($articleId);
    $ogType = 'article';
    if ($art !== null) {
        $title = $art['name'] . ' — ' . $siteSuffix;
        $descSource = ($art['subtitle'] !== '' ? $art['subtitle'] . '. ' : '') . ($art['summary'] !== '' ? $art['summary'] : $description);
        $description = truncateDesc($descSource, 160);
        $image = resolvePreviewImage($origin, $art['imageUrl'], $art['portal'], $portalArToImage, $legacyToOgImage);
        $imageAlt = $art['name'];
    } else {
        $readable = trim((string)preg_replace('/[-_]+/', ' ', $articleId));
        if ($readable !== '') {
            $title = $readable . ' — ' . $siteSuffix;
            $imageAlt = $title;
        }
    }
} elseif (($segments[0] ?? '') === 'portal' && !empty($segments[1]) && isset($portalMetaMap[$segments[1]])) {
    $p = $portalMetaMap[$segments[1]];
    $title = $pick($p['titleAr'], $p['titleSdh'], $p['titleEn']);
    $description = $pick($p['descAr'], $p['descSdh'], $p['descEn']);
    $image = $origin . $p['image'];
    $imageAlt = $title;
} elseif (($segments[0] ?? '') === 'directory') {
    $title = $pick('دليل المقالات والبوابات — ويكي فيلي', 'پێڕست وتارەیل و دەروازەیل — ویکی فیلی', 'Articles Directory & Portals — Wiki Feyli');
    $description = $pick(
        'تصفح جميع المقالات والسير والعشائر والمدن والوثائق الموثقة في موسوعة ويكي فيلي.',
        'گەشت لە گشت وتارەیل و ژیاننامەیل و عەشیرەتەیل و شارەیل لە موسوعەی ویکی فیلی.',
        'Browse all documented biographies, tribes, cities, documents, and studies in Wiki Feyli.'
    );
    $imageAlt = $title;
} elseif (($segments[0] ?? '') === 'about') {
    $title = $pick('عن ويكي فيلي ومنهجية التوثيق', 'دەربارەی ویکی فیلی و ڕێباز بەڵگەنامەسازی', 'About Wiki Feyli & Editorial Charter');
    $description = $pick(
        'تعرّف على رسالة ويكي فيلي ومنهجية التوثيق التحريري والبوابات التسع لحفظ تراث الأكراد الفيليين.',
        'پەیام و ڕێباز بەڵگەنامەسازی و نۆ دەروازەی ویکی فیلی ئەڕا پاراستنی کەلەپووری کورد فیلی بناسە.',
        'Learn about Wiki Feyli’s mission, editorial standards, and nine thematic portals.'
    );
    $image = $origin . '/assets/og/crafts.jpg';
    $imageAlt = $title;
} elseif (($segments[0] ?? '') === 'legal') {
    $title = $pick('سياسة الخصوصية وشروط الاستخدام ورخصة المحتوى — ويكي فيلي', 'سیاسەتی نهێنی و مۆڵەتی ناوەڕۆک — ویکی فیلی', 'Privacy Policy, Terms & CC BY-SA 4.0 License — Wiki Feyli');
    $description = $pick(
        'اطلع على سياسة الخصوصية وشروط الاستخدام ورخصة المشاع الإبداعي CC BY-SA 4.0 لموسوعة ويكي فيلي.',
        'سیاسەتی نهێنی و مەرجەیل بەکارهێنان و مۆڵەتی ئازاد CC BY-SA 4.0 لە ویکی فیلی.',
        'Review Wiki Feyli’s privacy policy, terms of use, and CC BY-SA 4.0 open content license.'
    );
    $image = $origin . '/assets/og/ilam.jpg';
    $imageAlt = $title;
} elseif (($segments[0] ?? '') === 'search') {
    $q = trim((string)($_GET['q'] ?? ''));
    $title = $q !== ''
        ? $pick("نتائج البحث: «{$q}» — ويكي فيلي", "ئەنجامەیل گەڕیان: «{$q}» — ویکی فیلی", "Search: \"{$q}\" — Wiki Feyli")
        : $pick('البحث المتقدم — ويكي فيلي', 'گەڕیانی پێشکەوتوو — ویکی فیلی', 'Advanced Search — Wiki Feyli');
    $imageAlt = $title;
} elseif (($segments[0] ?? '') === 'category' && !empty($segments[1])) {
    $cat = $segments[1];
    $title = $pick("تصنيف: {$cat} — ويكي فيلي", "پۆلێن: {$cat} — ویکی فیلی", "Category: {$cat} — Wiki Feyli");
    $description = $pick(
        "تصفح جميع المقالات الموثقة في تصنيف «{$cat}» ضمن موسوعة ويكي فيلي.",
        "گشت وتارەیل بەڵگەنامەکریای لە پۆلێن «{$cat}» لە ویکی فیلی ببینە.",
        "Browse all documented articles in category \"{$cat}\" on Wiki Feyli."
    );
    $imageAlt = $title;
}

$imageType = preg_match('/\.png(?:$|[?#])/i', $image) ? 'image/png' : 'image/jpeg';

$indexPath = __DIR__ . '/index.html';
$html = is_file($indexPath) ? (string)file_get_contents($indexPath) : '';

$safeTitle = escapeAttr($title);
$safeDesc = escapeAttr($description);
$safeUrl = escapeAttr($canonical);
$safeImg = escapeAttr($image);
$safeAlt = escapeAttr($imageAlt);
$safeType = escapeAttr($ogType);
$safeLocale = escapeAttr($ogLocale);
$safeImgType = escapeAttr($imageType);

if ($html === '') {
    echo "<!doctype html><html lang=\"{$lang}\" dir=\"" . ($lang === 'en' ? 'ltr' : 'rtl') . "\"><head>"
        . "<meta charset=\"UTF-8\" />"
        . "<title>{$safeTitle}</title>"
        . "<meta name=\"description\" content=\"{$safeDesc}\" />"
        . "<link rel=\"canonical\" href=\"{$safeUrl}\" />"
        . "<meta property=\"og:type\" content=\"{$safeType}\" />"
        . "<meta property=\"og:site_name\" content=\"{$siteSuffix}\" />"
        . "<meta property=\"og:url\" content=\"{$safeUrl}\" />"
        . "<meta property=\"og:locale\" content=\"{$safeLocale}\" />"
        . "<meta property=\"og:title\" content=\"{$safeTitle}\" />"
        . "<meta property=\"og:description\" content=\"{$safeDesc}\" />"
        . "<meta property=\"og:image\" content=\"{$safeImg}\" />"
        . "<meta property=\"og:image:secure_url\" content=\"{$safeImg}\" />"
        . "<meta property=\"og:image:type\" content=\"{$safeImgType}\" />"
        . "<meta property=\"og:image:width\" content=\"1200\" />"
        . "<meta property=\"og:image:height\" content=\"630\" />"
        . "<meta property=\"og:image:alt\" content=\"{$safeAlt}\" />"
        . "<meta name=\"twitter:card\" content=\"summary_large_image\" />"
        . "<meta name=\"twitter:title\" content=\"{$safeTitle}\" />"
        . "<meta name=\"twitter:description\" content=\"{$safeDesc}\" />"
        . "<meta name=\"twitter:image\" content=\"{$safeImg}\" />"
        . "<meta name=\"twitter:image:alt\" content=\"{$safeAlt}\" />"
        . "</head><body><h1>{$safeTitle}</h1><p>{$safeDesc}</p></body></html>";
    exit;
}

$replacements = [
    '/<title>[\s\S]*?<\/title>/i' => "<title>{$safeTitle}</title>",
    '/<meta\s+name="description"[\s\S]*?\/>/i' => "<meta name=\"description\" content=\"{$safeDesc}\" />",
    '/<link\s+rel="canonical"[\s\S]*?\/>/i' => "<link rel=\"canonical\" href=\"{$safeUrl}\" />",
    '/<meta\s+property="og:type"[\s\S]*?\/>/i' => "<meta property=\"og:type\" content=\"{$safeType}\" />",
    '/<meta\s+property="og:url"[\s\S]*?\/>/i' => "<meta property=\"og:url\" content=\"{$safeUrl}\" />",
    '/<meta\s+property="og:locale"[\s\S]*?\/>/i' => "<meta property=\"og:locale\" content=\"{$safeLocale}\" />",
    '/<meta\s+property="og:title"[\s\S]*?\/>/i' => "<meta property=\"og:title\" content=\"{$safeTitle}\" />",
    '/<meta\s+property="og:description"[\s\S]*?\/>/i' => "<meta property=\"og:description\" content=\"{$safeDesc}\" />",
    '/<meta\s+property="og:image"[\s\S]*?\/>/i' => "<meta property=\"og:image\" content=\"{$safeImg}\" />",
    '/<meta\s+property="og:image:secure_url"[\s\S]*?\/>/i' => "<meta property=\"og:image:secure_url\" content=\"{$safeImg}\" />",
    '/<meta\s+property="og:image:type"[\s\S]*?\/>/i' => "<meta property=\"og:image:type\" content=\"{$safeImgType}\" />",
    '/<meta\s+property="og:image:alt"[\s\S]*?\/>/i' => "<meta property=\"og:image:alt\" content=\"{$safeAlt}\" />",
    '/<meta\s+name="twitter:title"[\s\S]*?\/>/i' => "<meta name=\"twitter:title\" content=\"{$safeTitle}\" />",
    '/<meta\s+name="twitter:description"[\s\S]*?\/>/i' => "<meta name=\"twitter:description\" content=\"{$safeDesc}\" />",
    '/<meta\s+name="twitter:image"[\s\S]*?\/>/i' => "<meta name=\"twitter:image\" content=\"{$safeImg}\" />",
    '/<meta\s+name="twitter:image:alt"[\s\S]*?\/>/i' => "<meta name=\"twitter:image:alt\" content=\"{$safeAlt}\" />",
];

foreach ($replacements as $pattern => $replacement) {
    $html = preg_replace($pattern, str_replace(['\\', '$'], ['\\\\', '\\$'], $replacement), $html, 1) ?? $html;
}

echo $html;
