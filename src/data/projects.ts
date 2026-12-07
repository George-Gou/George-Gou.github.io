export interface Project {
  slug: string;
  name: string;
  titleEn: string;
  titleZh: string;
  summaryEn: string;
  summaryZh: string;
  url: string;
  tags: string[];
  status: 'Active' | 'Maintained';
}

export const PROJECTS: Project[] = [
  {
    slug: 'r2me',
    name: 'r2me',
    titleEn: 'r2me — Road to Metrology Engineer',
    titleZh: 'r2me — 通过注册计量师之路',
    summaryEn:
      'Structured study notes, formulas, and practical engineering summaries for Certified Metrology Engineer preparation and metrology practice.',
    summaryZh:
      '注册计量师备考笔记、核心公式梳理与计量工程实践知识库，持续整理和完善中。',
    url: 'https://jianinggou.top/r2me/',
    tags: ['Metrology', 'Knowledge Base', 'Web'],
    status: 'Active',
  },
];
