export function formatNumber(value: number): string {
  return new Intl.NumberFormat("zh-CN").format(value);
}

export function percent(part: number, total: number): number {
  if (!total) return 0;
  return Math.max(0, Math.min(100, Math.round((part / total) * 100)));
}

export function categoryPath(slug: string): string {
  return `/collection/${slug}`;
}

export function entryPath(categorySlug: string, entrySlug: string): string {
  return `/collection/${categorySlug}/${entrySlug}`;
}

/** 把后端 slug 映射成 CSS 颜色主题。 */
export const accentClass = (accent: string): string => `accent-${accent}`;
