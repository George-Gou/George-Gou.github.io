import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { LINKS } from '../data/links';

export interface SearchDocument {
  id: string;
  type: 'post' | 'wiki' | 'lab' | 'tag' | 'page';
  title: string;
  titleZh?: string;
  summary: string;
  url: string;
  external?: boolean;
  tags: string[];
  date?: string;
  searchText: string;
}

export const GET: APIRoute = async () => {
  const posts = (await getCollection('blog', ({ data }) => !data.draft)).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime()
  );

  const docs: SearchDocument[] = [];
  const tagCounts = new Map<string, number>();

  for (const post of posts) {
    const plainBody = (post.body || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[#>*_`~[\]()]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 420);

    for (const t of post.data.tags) {
      tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
    }

    docs.push({
      id: `post:${post.id}`,
      type: 'post',
      title: post.data.title,
      summary: post.data.summary,
      url: `/blog/${post.id}/`,
      tags: post.data.tags,
      date: post.data.date.toISOString().slice(0, 10),
      searchText: `${post.data.title} ${post.data.summary} ${post.data.tags.join(' ')} ${plainBody}`.toLowerCase(),
    });
  }

  for (const item of LINKS) {
    for (const t of item.tags) {
      tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
    }
    docs.push({
      id: `link:${item.url}`,
      type: item.category === 'research' ? 'lab' : 'wiki',
      title: item.titleEn,
      titleZh: item.titleZh,
      summary: `${item.descriptionZh} ${item.descriptionEn}`,
      url: item.url,
      external: true,
      tags: item.tags,
      searchText: `${item.titleEn} ${item.titleZh} ${item.descriptionEn} ${item.descriptionZh} ${item.tags.join(' ')} ${item.url}`.toLowerCase(),
    });
  }

  for (const [tag, count] of tagCounts.entries()) {
    docs.push({
      id: `tag:${tag}`,
      type: 'tag',
      title: `#${tag}`,
      titleZh: `#${tag}`,
      summary: `${count} item${count > 1 ? 's' : ''} tagged with ${tag} / 共 ${count} 条关联内容`,
      url: `/tags/?tag=${encodeURIComponent(tag)}`,
      tags: [tag],
      searchText: `${tag} tag 标签`.toLowerCase(),
    });
  }

  const pages: SearchDocument[] = [
    {
      id: 'page:home',
      type: 'page',
      title: 'Home',
      titleZh: '首页',
      summary: '~/geo.ai — AI, Geophysics, Geodesy & Metrology hub',
      url: '/',
      tags: ['home', 'index'],
      searchText: 'home 首页 geo.ai caltech index'.toLowerCase(),
    },
    {
      id: 'page:blog',
      type: 'page',
      title: 'Blog & Notes',
      titleZh: '博客归档',
      summary: 'Browse all technical posts with tag filtering and live search',
      url: '/blog/',
      tags: ['blog', 'notes'],
      searchText: 'blog notes 博客 文章 归档'.toLowerCase(),
    },
    {
      id: 'page:tags',
      type: 'page',
      title: 'Tags Explorer',
      titleZh: '标签索引',
      summary: 'Filter posts, knowledge wikis, and research links by tag',
      url: '/tags/',
      tags: ['tags', 'taxonomy'],
      searchText: 'tags 标签 分类 索引'.toLowerCase(),
    },
    {
      id: 'page:links',
      type: 'page',
      title: 'Knowledge Links',
      titleZh: '链接与百科',
      summary: 'Metrology Wiki, Civil Servant Wiki, IELTS Wiki & Caltech Seismo Lab',
      url: '/links/',
      tags: ['links', 'wiki'],
      searchText: 'links wiki 链接 百科 caltech metrology ielts'.toLowerCase(),
    },
    {
      id: 'page:projects',
      type: 'page',
      title: 'Projects',
      titleZh: '项目',
      summary: 'Projects showcase (currently being refreshed)',
      url: '/projects/',
      tags: ['projects'],
      searchText: 'projects 项目'.toLowerCase(),
    },
  ];

  docs.push(...pages);

  return new Response(JSON.stringify(docs), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
