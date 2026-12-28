import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoDir = path.resolve(__dirname, '..');
const blogDir = path.join(repoDir, 'src', 'content', 'blog');

function slugify(input) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '') || `post-${Date.now()}`;
}

function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function main() {
  const args = process.argv.slice(2);
  let title = '';
  let slug = '';
  let summary = '';
  let lang = 'zh';
  let tags = [];

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--title' && args[i + 1]) title = args[++i];
    else if (args[i] === '--slug' && args[i + 1]) slug = args[++i];
    else if (args[i] === '--summary' && args[i + 1]) summary = args[++i];
    else if (args[i] === '--lang' && args[i + 1]) lang = args[++i];
    else if (args[i] === '--tags' && args[i + 1]) tags = args[++i].split(',').map((t) => t.trim()).filter(Boolean);
    else if (!args[i].startsWith('-') && !title) title = args[i];
  }

  if (!title) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
      title = (await rl.question('文章标题: ')).trim();
      if (!title) throw new Error('标题不能为空');
      const slugInput = (await rl.question('URL slug (英文短名，如 my-note): ')).trim();
      slug = slugInput || slugify(title);
      summary = (await rl.question('一句话摘要: ')).trim() || title;
      const langInput = (await rl.question('语言 [zh/en] (默认 zh): ')).trim().toLowerCase();
      if (langInput === 'en' || langInput === 'zh') lang = langInput;
      const tagsInput = (await rl.question('标签（逗号分隔，可留空）: ')).trim();
      tags = tagsInput.split(/[,，]/).map((t) => t.trim()).filter(Boolean);
    } finally {
      rl.close();
    }
  }

  slug = slugify(slug || title);
  const filePath = path.join(blogDir, `${slug}.md`);
  if (fs.existsSync(filePath)) {
    console.error(`❌ 文章已存在：${filePath}`);
    process.exit(1);
  }

  const tagsYaml = tags.length
    ? `\ntags:\n${tags.map((t) => `  - ${JSON.stringify(t)}`).join('\n')}`
    : `\ntags: []`;

  const content = `---
title: ${JSON.stringify(title)}
summary: ${JSON.stringify(summary || title)}
date: ${today()}
lang: '${lang}'${tagsYaml}
draft: false
---

在这里开始正文写作……

## 第一部分

> 核心观点引用示例。

## 总结

写完后运行以下命令即可**同步发布博客与公众号**：

- \`npm run wechat:preview -- ${slug}\`（生成公众号排版 HTML 并打开一键复制预览页）
- \`npm run publish:all -- ${slug}\`（构建发布博客到 jianinggou.top + 同步公众号排版/草稿箱）
`;

  fs.mkdirSync(blogDir, { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`\n✅ 已创建新文章：src/content/blog/${slug}.md`);
  console.log(`   在线地址将在发布后为：https://jianinggou.top/blog/${slug}/\n`);
}

main().catch((err) => {
  console.error('❌ 创建失败：', err.message);
  process.exit(1);
});
