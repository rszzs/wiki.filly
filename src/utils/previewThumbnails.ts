import type { WikiPortal } from '../types/encyclopedia';

export const DEFAULT_SOCIAL_PREVIEW_IMAGE = '/assets/images/baghdad_shorja_bazaar_1795647836203.jpg';

export const PORTAL_PREVIEW_IMAGES: Record<WikiPortal, string> = {
  'المقالات والدراسات': '/assets/images/feyli_heritage_crafts_1795647837850.jpg',
  'الشخصيات والأعلام': '/assets/images/baghdad_shorja_bazaar_1795647836203.jpg',
  'المدن والمعالم والأسواق': '/assets/images/khanaqin_alwand_bridge_1795647834570.jpg',
  'العشائر والأنساب': '/assets/images/ilam_wali_fortress_1795647836912.jpg',
  'الوثائق والقرارات': '/assets/images/ilam_wali_fortress_1795647836912.jpg',
  'بوابة الشهداء': '/assets/images/feyli_memorial_courtyard_1795647838673.jpg',
  'بوابة الفيديو والصور': '/assets/images/baghdad_shorja_bazaar_1795647836203.jpg',
  'الخط الزمني': '/assets/images/khanaqin_alwand_bridge_1795647834570.jpg',
  'القاموس والأمثال': '/assets/images/feyli_heritage_crafts_1795647837850.jpg'
};

/**
 * Resolves a guaranteed preview thumbnail path for any article, portal, or page,
 * falling back to a portal-matched archival image even when no custom image exists.
 */
export function resolvePreviewThumbnail(
  imageUrl?: string | null,
  portal?: WikiPortal | string | null
): string {
  const cleaned = imageUrl?.trim();
  if (cleaned) {
    if (cleaned.startsWith('/src/assets/images/')) {
      return cleaned.replace('/src/assets/images/', '/assets/images/');
    }
    return cleaned;
  }
  if (portal && portal in PORTAL_PREVIEW_IMAGES) {
    return PORTAL_PREVIEW_IMAGES[portal as WikiPortal];
  }
  return DEFAULT_SOCIAL_PREVIEW_IMAGE;
}
