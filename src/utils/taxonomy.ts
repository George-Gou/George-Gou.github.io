import { getCollection } from 'astro:content';
import { LINKS } from '../data/links';
import { FOCUS_AREAS, type Locale } from '../data/site';

export interface TagEntry {
  tag: string;
  count: number;
  postCount: number;
  linkCount: number;
  posts: Array<{
    id: string;
    title: string;
    summary: string;
    date: string;
    lang: 'en' | 'zh';
    url: string;
    tags: string[];
  }>;
  links: Array<{
    title: string;
    description: string;
    url: string;
    badge: string;
    tags: string[];
  }>;
}

export async function buildTagIndex(locale: Locale): Promise<TagEntry[]> {
  const posts = (await getCollection('blog', ({ data }) => !data.draft)).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime()
  );

  const map = new Map<string, TagEntry>();

  const ensure = (tag: string): TagEntry => {
    const existing = map.get(tag);
    if (existing) return existing;
    const entry: TagEntry = {
      tag,
      count: 0,
      postCount: 0,
      linkCount: 0,
      posts: [],
      links: [],
    };
    map.set(tag, entry);
    return entry;
  };

  for (const post of posts) {
    for (const tag of post.data.tags) {
      const entry = ensure(tag);
      entry.postCount += 1;
      entry.count += 1;
      entry.posts.push({
        id: post.id,
        title: post.data.title,
        summary: post.data.summary,
        date: post.data.date.toISOString().slice(0, 10),
        lang: post.data.lang,
        url: `/blog/${post.id}/`,
        tags: post.data.tags,
      });
    }
  }

  for (const item of LINKS) {
    for (const tag of item.tags) {
      const entry = ensure(tag);
      entry.linkCount += 1;
      entry.count += 1;
      entry.links.push({
        title: locale === 'zh' ? item.titleZh : item.titleEn,
        description: locale === 'zh' ? item.descriptionZh : item.descriptionEn,
        url: item.url,
        badge: locale === 'zh' ? item.badgeZh : item.badgeEn,
        tags: item.tags,
      });
    }
  }

  // Keep tags from focus areas searchable even before dedicated posts exist?
  // Better: only show tags that have at least one actual post or link!
  void FOCUS_AREAS;

  return Array.from(map.values()).sort(
    (a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh-CN')
  );
}
