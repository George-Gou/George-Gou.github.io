export interface LinkItem {
  titleEn: string;
  titleZh: string;
  descriptionEn: string;
  descriptionZh: string;
  url: string;
}

export const LINKS: LinkItem[] = [
  {
    titleEn: 'Caltech Seismological Laboratory',
    titleZh: '加州理工学院地震实验室 (Caltech Seismo Lab)',
    descriptionEn: 'Research home for geophysics, geodesy, earthquake physics, and AI-assisted Earth observation.',
    descriptionZh: '加州理工学院地球物理、大地测量与地震学研究中心。',
    url: 'https://www.seismolab.caltech.edu/',
  },
  {
    titleEn: 'GitHub',
    titleZh: 'GitHub',
    descriptionEn: 'Open-source repositories, signal-processing experiments, and web tooling.',
    descriptionZh: '开源代码仓库、数据处理实验与工具项目。',
    url: 'https://github.com/George-Gou',
  },
  {
    titleEn: 'r2me (Road to Metrology Engineer)',
    titleZh: 'r2me（通过注册计量师之路）',
    descriptionEn: 'Metrology engineering study notes and structured documentation.',
    descriptionZh: '注册计量师学习与备考在线知识库。',
    url: 'https://jianinggou.top/r2me/',
  },
  {
    titleEn: 'YouTube',
    titleZh: 'YouTube 频道',
    descriptionEn: 'Technical recordings, demos, and visual notes.',
    descriptionZh: '技术分享、工程演示与视频记录。',
    url: 'https://www.youtube.com/channel/UC0KSAsvYhalyewiYHXRXBqA',
  },
];
