import type { WikiPortal } from '../types/encyclopedia';

export const DEFAULT_SOCIAL_PREVIEW_IMAGE = '/assets/og/default-og.jpg';

export const PORTAL_PREVIEW_IMAGES: Record<WikiPortal, string> = {
  'المقالات والدراسات': '/assets/og/crafts.jpg',
  'الشخصيات والأعلام': '/assets/og/shorja.jpg',
  'المدن والمعالم والأسواق': '/assets/og/khanaqin.jpg',
  'العشائر والأنساب': '/assets/og/ilam.jpg',
  'الوثائق والقرارات': '/assets/og/ilam.jpg',
  'بوابة الشهداء': '/assets/og/memorial.jpg',
  'بوابة الفيديو والصور': '/assets/og/shorja.jpg',
  'الخط الزمني': '/assets/og/khanaqin.jpg',
  'القاموس والأمثال': '/assets/og/crafts.jpg'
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
