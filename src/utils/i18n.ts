import type { Locale } from '../data/site';

export function switchLocalePath(pathname: string, target: Locale): string {
  const normalized = pathname.endsWith('/') ? pathname : `${pathname}/`;

  if (normalized === '/404/' || normalized === '/404.html/') {
    return target === 'zh' ? '/zh/' : '/';
  }

  if (target === 'zh') {
    if (normalized.startsWith('/zh/')) return normalized;
    if (normalized.startsWith('/blog/') && normalized !== '/blog/') {
      return '/zh/blog/';
    }
    return `/zh${normalized}`;
  }

  // target === 'en'
  if (normalized.startsWith('/zh/')) {
    const stripped = normalized.slice(3);
    return stripped || '/';
  }
  return normalized;
}

export function formatDate(date: Date, locale: Locale): string {
  return date.toLocaleDateString(locale === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: locale === 'zh' ? '2-digit' : 'short',
    day: '2-digit',
  });
}

export function estimateReadingMinutes(body: string | undefined): number {
  if (!body) return 1;
  const cjkChars = (body.match(/[\u4e00-\u9fff]/g) || []).length;
  const words = body.replace(/[\u4e00-\u9fff]/g, ' ').trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.ceil(cjkChars / 380 + words / 200);
  return Math.max(1, minutes);
}
