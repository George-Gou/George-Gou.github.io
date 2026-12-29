export type LinkCategory = 'wiki' | 'research';

export interface LinkItem {
  titleEn: string;
  titleZh: string;
  descriptionEn: string;
  descriptionZh: string;
  url: string;
  category: LinkCategory;
  tags: string[];
  badgeEn: string;
  badgeZh: string;
}

export const LINKS: LinkItem[] = [
  {
    titleEn: 'Engineering Metrology Wiki',
    titleZh: '现代计量学百科 (Metrology Wiki)',
    descriptionEn: 'Precision metrology wiki covering geometric, gravity, vibration, GNSS, monitoring sensors, and GUM uncertainty.',
    descriptionZh: '面向几何、重力、振动、GNSS、工程监测传感器与不确定度评定的精密计量学百科全书。',
    url: 'https://metrology.jianinggou.top/',
    category: 'wiki',
    tags: ['Metrology', 'GNSS', 'Gravimetry', 'GUM'],
    badgeEn: 'WIKI',
    badgeZh: '百科',
  },
  {
    titleEn: 'Road to Civil Servants',
    titleZh: '通往公务员之路 (Civil Servant Wiki)',
    descriptionEn: 'Structured study compendium for administrative aptitude, essay writing (Shenlun), and interview preparation.',
    descriptionZh: '行测、申论、面试全维度实战手记与系统备考电子书。',
    url: 'https://gwy.jianinggou.top/',
    category: 'wiki',
    tags: ['Study Notes', 'Wiki', 'Exam'],
    badgeEn: 'WIKI',
    badgeZh: '百科',
  },
  {
    titleEn: 'IELTS Mastery Compendium',
    titleZh: '雅思备考复习百科 (IELTS Wiki)',
    descriptionEn: 'Systematic IELTS preparation book covering planning, listening, reading, writing, speaking, and Cambridge practice.',
    descriptionZh: '系统梳理雅思备考规划、听力、阅读、写作、口语与剑桥真题冲刺的电子书知识库。',
    url: 'https://ielts.jianinggou.top/',
    category: 'wiki',
    tags: ['English', 'IELTS', 'Wiki'],
    badgeEn: 'WIKI',
    badgeZh: '百科',
  },
  {
    titleEn: 'Caltech Seismological Laboratory',
    titleZh: '加州理工学院地震实验室 (Caltech Seismo Lab)',
    descriptionEn: 'Research home for geophysics, geodesy, earthquake physics, and AI-assisted Earth observation.',
    descriptionZh: '加州理工学院地球物理、大地测量与地震学研究中心。',
    url: 'https://www.seismolab.caltech.edu/',
    category: 'research',
    tags: ['Caltech', 'Seismology', 'Geophysics'],
    badgeEn: 'LAB',
    badgeZh: '实验室',
  },
];
