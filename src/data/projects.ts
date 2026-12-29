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

export const PROJECTS: Project[] = [];
