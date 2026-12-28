export type Locale = 'en' | 'zh';

export interface NavItem {
  label: string;
  href: string;
}

export const SITE = {
  url: 'https://jianinggou.top',
  brand: '~/geo.ai',
  title: '~/geo.ai — AI, Geophysics & Geodesy & Earthquake',
  zhTitle: '~/geo.ai — AI × 地球物理  大地测量 地震 计量',
  media: {
    avatar: '/images/avatar.jpg',
    caltechBadge: '/images/caltech-badge.png',
  },
  affiliation: {
    en: 'California Institute of Technology',
    enSub: 'Seismological Laboratory',
    zh: '加州理工学院（Caltech）',
    zhSub: '地震实验室 Seismological Laboratory',
    url: 'https://www.seismolab.caltech.edu/',
  },
  contact: {
    emailUser: 'goujianing19',
    emailDomain: 'mail.ucas.ac.cn',
    wechatQr: '/uploads/wechat.png',
    wechatName: '地质编程狂魔',
  },
  socials: {
    github: 'https://github.com/George-Gou',
    youtube: 'https://www.youtube.com/channel/UC0KSAsvYhalyewiYHXRXBqA',
  },
  nav: {
    en: [
      { label: 'Home', href: '/' },
      { label: 'Blog', href: '/blog/' },
      { label: 'Projects', href: '/projects/' },
      { label: 'Links', href: '/links/' },
    ] satisfies NavItem[],
    zh: [
      { label: '首页', href: '/zh/' },
      { label: '博客', href: '/zh/blog/' },
      { label: '项目', href: '/zh/projects/' },
      { label: '链接', href: '/zh/links/' },
    ] satisfies NavItem[],
  },
  copy: {
    en: {
      promptPath: 'session :: caltech · earth-ai',
      statusText: 'AI × Geodesy × Signal Processing × Code',
      headline: 'Geophysics, AI & Code.',
      bio: 'PhD researcher in Geodesy & Geophysics and full-stack surveying & metrology engineer. Applying deep learning, AI, and modern digital signal processing to gravimeters, seismometers, and GNSS data.',
      telemetryLabel: 'inference · signal_dsp.py',
      telemetryMetrics: 'Δg · SEIS · GNSS · ML',
      emailLabel: 'Email',
      copyEmail: 'Copy email',
      copied: 'Copied',
      wechatLabel: 'WeChat',
      wechatHint: 'Scan or search',
      close: 'Esc / Close',
      recentBlogIndex: '01',
      recentBlogTitle: 'Recent Blog',
      viewAllWriting: 'All posts',
      projectsIndex: '02',
      projectsTitle: 'Projects',
      viewAllProjects: 'All projects',
      footerNote: 'AI Geek Edition · Built with Astro',
    },
    zh: {
      promptPath: 'session :: caltech · earth-ai',
      statusText: 'AI × 大地测量 × 信号处理 × 全栈代码',
      headline: '地球物理、大地测量。',
      bio: '大地测量学与地球物理学博士生候选者，全栈软件、测绘与计量工程师。专注将深度学习、AI 与现代数字信号处理应用于重力仪、地震仪与 GNSS 多源观测数据。',
      telemetryLabel: 'inference · signal_dsp.py',
      telemetryMetrics: 'Δg · SEIS · GNSS · ML',
      emailLabel: '邮箱',
      copyEmail: '复制邮箱',
      copied: '已复制',
      wechatLabel: '微信公众号',
      wechatHint: '微信扫码或搜索关注',
      close: '关闭',
      recentBlogIndex: '01',
      recentBlogTitle: '最近博客',
      viewAllWriting: '全部文章',
      projectsIndex: '02',
      projectsTitle: '项目',
      viewAllProjects: '全部项目',
      footerNote: 'AI 极客 · Built with Astro',
    },
  },
} as const;
