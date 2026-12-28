import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoDir = path.resolve(__dirname, '..');
const blogDir = path.join(repoDir, 'src', 'content', 'blog');
const outDir = path.join(repoDir, 'wechat-out');
const SITE_URL = 'https://jianinggou.top';
const ACCOUNT_NAME = '地质编程狂魔';
const DEFAULT_COVER = path.join(repoDir, 'public', 'images', 'avatar.jpg');

// Load optional .env.wechat (never committed to git)
function loadEnvWechat() {
  const envFile = path.join(repoDir, '.env.wechat');
  if (!fs.existsSync(envFile)) return;
  for (const rawLine of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: raw };
  const yaml = m[1];
  const body = m[2];
  const data = {};
  let currentListKey = null;

  for (const rawLine of yaml.split(/\r?\n/)) {
    if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;
    const listMatch = rawLine.match(/^\s+-\s+(.*)$/);
    if (listMatch && currentListKey) {
      data[currentListKey].push(stripQuotes(listMatch[1].trim()));
      continue;
    }
    const kv = rawLine.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    const val = kv[2].trim();
    if (val === '' || val === '[]') {
      data[key] = [];
      currentListKey = val === '' ? key : null;
    } else {
      data[key] = stripQuotes(val);
      currentListKey = null;
    }
  }
  return { data, body };
}

function stripQuotes(s) {
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'");
  }
  return s;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function resolveImgUrl(src) {
  if (/^https?:\/\//i.test(src)) return src;
  const normalized = src.startsWith('/') ? src : `/${src}`;
  return `${SITE_URL}${normalized}`;
}

function renderMarkdownToWechatHtml(md, meta) {
  const footnotes = [];
  const registerLink = (href, label) => {
    const abs = /^https?:\/\//i.test(href) ? href : resolveImgUrl(href);
    let idx = footnotes.findIndex((f) => f.url === abs);
    if (idx === -1) {
      footnotes.push({ url: abs, label });
      idx = footnotes.length - 1;
    }
    return idx + 1;
  };

  const renderInline = (text) => {
    const codeTokens = [];
    let out = text.replace(/`([^`]+)`/g, (_, code) => {
      const id = codeTokens.length;
      codeTokens.push(
        `<code style="font-family: 'JetBrains Mono', Menlo, Consolas, monospace; font-size: 13.5px; color: #0369a1; background: #eef6fc; padding: 2px 6px; border-radius: 4px;">${escapeHtml(code)}</code>`
      );
      return `\u0000CODE${id}\u0000`;
    });

    out = escapeHtml(out);

    // Inline images inside paragraphs
    out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, (_, alt, src) => {
      const url = resolveImgUrl(src);
      const caption = alt
        ? `<span style="display: block; text-align: center; font-size: 12.5px; color: #64748b; margin-top: 6px;">${alt}</span>`
        : '';
      return `<span style="display: block; margin: 18px 0; text-align: center;"><img src="${url}" alt="${alt}" style="max-width: 100%; border-radius: 8px; border: 1px solid #e2e8f0;" />${caption}</span>`;
    });

    // Links -> bold colored text + footnote index (WeChat strips external clickable links)
    out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
      const n = registerLink(href, label.replace(/<[^>]+>/g, ''));
      return `<span style="color: #0284c7; border-bottom: 1px solid #7dd3fc;">${label}</span><sup style="color: #0284c7; font-size: 11px; margin-left: 2px;">[${n}]</sup>`;
    });

    // Bold & italic & strikethrough
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong style="color: #0f172a; font-weight: 700;">$1</strong>');
    out = out.replace(/__([^_]+)__/g, '<strong style="color: #0f172a; font-weight: 700;">$1</strong>');
    out = out.replace(/~~([^~]+)~~/g, '<del style="color: #94a3b8;">$1</del>');
    out = out.replace(/\*([^*\n]+)\*/g, '<em style="color: #334155; font-style: italic;">$1</em>');

    // Inline math fallback style
    out = out.replace(/\$([^$\n]+)\$/g, '<span style="font-family: Georgia, Cambria, serif; font-style: italic; color: #312e81; background: #eef2ff; padding: 1px 4px; border-radius: 3px;">$1</span>');

    // Restore code spans
    out = out.replace(/\u0000CODE(\d+)\u0000/g, (_, id) => codeTokens[Number(id)]);
    return out;
  };

  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Skip blank lines
    if (!line.trim()) {
      i++;
      continue;
    }

    // Fenced code blocks
    const fence = line.match(/^```(\w*)\s*$/);
    if (fence) {
      const lang = fence[1] || 'text';
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].match(/^```\s*$/)) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        `<section style="margin: 18px 0; border-radius: 10px; overflow: hidden; background: #0f172a; border: 1px solid #1e293b;">` +
          `<section style="padding: 7px 14px; background: #1e293b; color: #94a3b8; font-family: 'JetBrains Mono', Menlo, monospace; font-size: 11.5px; letter-spacing: 0.04em;">${escapeHtml(lang)}</section>` +
          `<pre style="margin: 0; padding: 14px; overflow-x: auto; font-family: 'JetBrains Mono', Menlo, Consolas, monospace; font-size: 13px; line-height: 1.6; color: #e2e8f0; white-space: pre;"><code>${escapeHtml(codeLines.join('\n'))}</code></pre>` +
        `</section>`
      );
      continue;
    }

    // Display math block $$ ... $$
    if (line.trim().startsWith('$$')) {
      const mathLines = [];
      if (line.trim().endsWith('$$') && line.trim().length > 4) {
        mathLines.push(line.trim().slice(2, -2).trim());
        i++;
      } else {
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('$$')) {
          mathLines.push(lines[i]);
          i++;
        }
        i++;
      }
      blocks.push(
        `<section style="margin: 16px 0; padding: 12px 16px; background: #eef2ff; border-left: 3px solid #4f46e5; border-radius: 6px; font-family: Georgia, Cambria, serif; font-size: 15px; color: #1e1b4b; text-align: center; overflow-x: auto;">${escapeHtml(mathLines.join('\n'))}</section>`
      );
      continue;
    }

    // Horizontal rule
    if (/^(\*\*\*|---|___)\s*$/.test(line.trim())) {
      blocks.push(`<hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />`);
      i++;
      continue;
    }

    // Headings
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      const text = renderInline(h[2].trim());
      if (level <= 2) {
        blocks.push(
          `<h2 style="margin: 28px 0 14px; font-size: 19px; font-weight: 700; color: #0f172a; padding-left: 12px; border-left: 4px solid #0284c7; line-height: 1.4;">${text}</h2>`
        );
      } else if (level === 3) {
        blocks.push(
          `<h3 style="margin: 22px 0 10px; font-size: 16.5px; font-weight: 700; color: #1e293b; line-height: 1.45;">${text}</h3>`
        );
      } else {
        blocks.push(
          `<h4 style="margin: 18px 0 8px; font-size: 15.5px; font-weight: 700; color: #334155; line-height: 1.45;">${text}</h4>`
        );
      }
      i++;
      continue;
    }

    // Standalone image line
    const imgLine = line.trim().match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (imgLine) {
      const alt = escapeHtml(imgLine[1]);
      const url = resolveImgUrl(imgLine[2]);
      blocks.push(
        `<section style="margin: 20px 0; text-align: center;">` +
          `<img src="${url}" alt="${alt}" style="max-width: 100%; border-radius: 8px; border: 1px solid #e2e8f0; display: block; margin: 0 auto;" />` +
          (alt ? `<p style="margin: 8px 0 0; font-size: 12.5px; color: #64748b; text-align: center;">${alt}</p>` : '') +
        `</section>`
      );
      i++;
      continue;
    }

    // Blockquote
    if (line.trim().startsWith('>')) {
      const qLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      blocks.push(
        `<blockquote style="margin: 18px 0; padding: 12px 16px; background: #f1f5f9; border-left: 4px solid #4f46e5; border-radius: 0 8px 8px 0; color: #334155; font-size: 14.5px; line-height: 1.75;">${qLines.map((q) => renderInline(q)).join('<br />')}</blockquote>`
      );
      continue;
    }

    // Table
    if (line.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|[\s:|-]+\s*$/.test(lines[i + 1])) {
      const splitRow = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const headers = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      const thead = `<tr>${headers.map((c) => `<th style="border: 1px solid #cbd5e1; background: #eef6fc; color: #0f172a; padding: 8px 10px; font-size: 13.5px; font-weight: 700; text-align: left;">${renderInline(c)}</th>`).join('')}</tr>`;
      const tbody = rows.map((row, idx) => `<tr style="background: ${idx % 2 ? '#f8fafc' : '#ffffff'};">${row.map((c) => `<td style="border: 1px solid #e2e8f0; color: #334155; padding: 7px 10px; font-size: 13.5px;">${renderInline(c)}</td>`).join('')}</tr>`).join('');
      blocks.push(`<section style="margin: 16px 0; overflow-x: auto;"><table style="width: 100%; border-collapse: collapse;">${thead}${tbody}</table></section>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        `<ol style="margin: 12px 0 16px; padding-left: 22px; color: #1e293b; font-size: 15px; line-height: 1.85;">` +
          items.map((it) => `<li style="margin: 6px 0;">${renderInline(it)}</li>`).join('') +
        `</ol>`
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, ''));
        i++;
      }
      blocks.push(
        `<ul style="margin: 12px 0 16px; padding-left: 22px; color: #1e293b; font-size: 15px; line-height: 1.85;">` +
          items.map((it) => `<li style="margin: 6px 0;">${renderInline(it)}</li>`).join('') +
        `</ul>`
      );
      continue;
    }

    // Paragraph
    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|```|\$\$|>|\s*[-*+]\s|\s*\d+\.\s|!\[|\*\*\*|---|___)/.test(lines[i])
    ) {
      pLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      `<p style="margin: 0 0 16px; font-size: 15px; line-height: 1.85; color: #1e293b; letter-spacing: 0.015em; text-align: justify;">${renderInline(pLines.join(' '))}</p>`
    );
  }

  const blogUrl = `${SITE_URL}/blog/${meta.slug}/`;
  const tagsHtml = (meta.tags || [])
    .map((t) => `<span style="display: inline-block; font-size: 11.5px; color: #0369a1; background: #e0f2fe; padding: 2px 8px; border-radius: 999px; margin-right: 6px; margin-top: 4px;">#${escapeHtml(t)}</span>`)
    .join('');

  const footnotesHtml = footnotes.length
    ? `<section style="margin-top: 26px; padding-top: 14px; border-top: 1px dashed #cbd5e1;">` +
        `<p style="margin: 0 0 8px; font-size: 13px; font-weight: 700; color: #475569;">参考链接</p>` +
        footnotes.map((f, idx) => `<p style="margin: 3px 0; font-size: 12px; color: #64748b; word-break: break-all;">[${idx + 1}] ${escapeHtml(f.label)}：${escapeHtml(f.url)}</p>`).join('') +
      `</section>`
    : '';

  const headerCard =
    `<section style="margin: 0 0 22px; padding: 14px 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-top: 3px solid #0284c7; border-radius: 8px;">` +
      `<p style="margin: 0; font-family: 'JetBrains Mono', Menlo, monospace; font-size: 12px; color: #0284c7;">~/geo.ai · ${escapeHtml(meta.date || '')}</p>` +
      (meta.summary ? `<p style="margin: 8px 0 0; font-size: 13.5px; color: #475569; line-height: 1.6;">${escapeHtml(meta.summary)}</p>` : '') +
      (tagsHtml ? `<p style="margin: 8px 0 0;">${tagsHtml}</p>` : '') +
    `</section>`;

  const footerCard =
    `<section style="margin-top: 30px; padding: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; text-align: center;">` +
      `<p style="margin: 0; font-size: 13px; color: #475569;">原文同步发布于个人博客</p>` +
      `<p style="margin: 4px 0 10px; font-family: 'JetBrains Mono', Menlo, monospace; font-size: 12px; color: #0284c7; word-break: break-all;">${escapeHtml(blogUrl)}</p>` +
      `<p style="margin: 0; font-size: 12.5px; color: #64748b;">公众号：<strong style="color: #0f172a;">${ACCOUNT_NAME}</strong> · AI × 大地测量 × 地球物理 × 计量</p>` +
    `</section>`;

  return `<section style="font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif; color: #1e293b; max-width: 100%; word-wrap: break-word;">${headerCard}${blocks.join('\n')}${footnotesHtml}${footerCard}</section>`;
}

function buildPreviewHtml(wechatHtml, meta) {
  const blogUrl = `${SITE_URL}/blog/${meta.slug}/`;
  const coverUrl = meta.cover ? resolveImgUrl(meta.cover) : `${SITE_URL}/images/avatar.jpg`;
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>公众号排版预览 · ${escapeHtml(meta.title)}</title>
  <style>
    body { margin: 0; background: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif; color: #0f172a; }
    .toolbar { position: sticky; top: 0; z-index: 10; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 20px; background: #0f172a; color: #f8fafc; box-shadow: 0 2px 10px rgba(0,0,0,0.15); }
    .toolbar-left { font-size: 14px; font-weight: 600; }
    .toolbar-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    button, a.btn { border: none; border-radius: 7px; padding: 8px 14px; font-size: 13px; font-weight: 600; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; }
    .primary { background: #0284c7; color: #fff; }
    .primary:hover { background: #0369a1; }
    .secondary { background: #334155; color: #f8fafc; }
    .secondary:hover { background: #475569; }
    .sheet { max-width: 677px; margin: 24px auto 48px; background: #fff; border-radius: 12px; padding: 28px 24px; box-shadow: 0 8px 30px rgba(15,23,42,0.08); }
    .meta-box { max-width: 677px; margin: 18px auto 0; background: #fff; border-radius: 10px; padding: 14px 18px; border: 1px solid #e2e8f0; font-size: 13px; color: #475569; }
    .meta-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin: 4px 0; }
    .meta-val { flex: 1; color: #0f172a; word-break: break-all; }
    #toast { margin-left: 8px; font-size: 12.5px; color: #34d399; }
  </style>
</head>
<body>
  <div class="toolbar">
    <div class="toolbar-left">微信公众号排版预览 · ${ACCOUNT_NAME} <span id="toast"></span></div>
    <div class="toolbar-actions">
      <button class="primary" onclick="copyRich()">一键复制正文到公众号</button>
      <button class="secondary" onclick="copyText(${JSON.stringify(meta.title)}, '已复制标题')">复制标题</button>
      <button class="secondary" onclick="copyText(${JSON.stringify(meta.summary || '')}, '已复制摘要')">复制摘要</button>
      <button class="secondary" onclick="copyText(${JSON.stringify(blogUrl)}, '已复制原文链接')">复制原文链接</button>
      <a class="btn secondary" href="https://mp.weixin.qq.com/" target="_blank" rel="noopener">打开公众号后台 ↗</a>
    </div>
  </div>

  <div class="meta-box">
    <div class="meta-row"><strong>标题：</strong><span class="meta-val">${escapeHtml(meta.title)}</span></div>
    <div class="meta-row"><strong>摘要：</strong><span class="meta-val">${escapeHtml(meta.summary || '')}</span></div>
    <div class="meta-row"><strong>封面：</strong><span class="meta-val">${escapeHtml(coverUrl)}</span></div>
    <div class="meta-row"><strong>原文链接：</strong><span class="meta-val">${escapeHtml(blogUrl)}</span></div>
  </div>

  <div class="sheet" id="wechat-content">
${wechatHtml}
  </div>

  <script>
    function toast(msg) {
      const el = document.getElementById('toast');
      el.textContent = '✓ ' + msg;
      setTimeout(() => { el.textContent = ''; }, 2600);
    }
    async function copyText(text, msg) {
      try {
        await navigator.clipboard.writeText(text);
        toast(msg);
      } catch {
        prompt('请手动复制：', text);
      }
    }
    async function copyRich() {
      const node = document.getElementById('wechat-content');
      const html = node.innerHTML;
      const text = node.innerText;
      try {
        await navigator.clipboard.write([
          new ClipboardItem({
            'text/html': new Blob([html], { type: 'text/html' }),
            'text/plain': new Blob([text], { type: 'text/plain' }),
          })
        ]);
        toast('已复制富文本！直接 Ctrl+V / Cmd+V 粘贴到公众号编辑器');
      } catch {
        const range = document.createRange();
        range.selectNodeContents(node);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        document.execCommand('copy');
        sel.removeAllRanges();
        toast('已通过兼容模式复制，直接粘贴到公众号编辑器');
      }
    }
  </script>
</body>
</html>`;
}

// -------- WeChat Official Account API helpers (used when WECHAT_APPID & WECHAT_APPSECRET are configured) --------

async function getAccessToken(appid, secret) {
  const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${encodeURIComponent(appid)}&secret=${encodeURIComponent(secret)}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!data.access_token) {
    throw new Error(`获取 access_token 失败 (${data.errcode}): ${data.errmsg}`);
  }
  return data.access_token;
}

async function fetchImageBuffer(src) {
  if (/^https?:\/\//i.test(src)) {
    const res = await fetch(src);
    if (!res.ok) throw new Error(`下载图片失败: ${src} (${res.status})`);
    const ab = await res.arrayBuffer();
    const ct = res.headers.get('content-type') || 'image/png';
    const ext = ct.includes('jpeg') || ct.includes('jpg') ? 'jpg' : ct.includes('gif') ? 'gif' : 'png';
    return { buf: Buffer.from(ab), filename: `img.${ext}`, contentType: ct };
  }
  const full = path.isAbsolute(src) ? src : path.join(repoDir, 'public', src.replace(/^\//, ''));
  const ext = path.extname(full).toLowerCase();
  const contentType = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.gif' ? 'image/gif' : 'image/png';
  return { buf: fs.readFileSync(full), filename: path.basename(full), contentType };
}

async function uploadCoverMaterial(accessToken, coverSrc) {
  const { buf, filename, contentType } = await fetchImageBuffer(coverSrc);
  const form = new FormData();
  form.append('media', new Blob([buf], { type: contentType }), filename);
  const res = await fetch(`https://api.weixin.qq.com/cgi-bin/material/add_material?access_token=${encodeURIComponent(accessToken)}&type=image`, {
    method: 'POST',
    body: form,
  });
  const data = await res.json();
  if (!data.media_id) {
    throw new Error(`上传封面永久素材失败 (${data.errcode}): ${data.errmsg}`);
  }
  return data.media_id;
}

async function uploadInlineImagesForWechat(accessToken, html) {
  const imgUrls = [...new Set([...html.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1]))];
  let updated = html;
  for (const src of imgUrls) {
    if (src.includes('mmbiz.qpic.cn')) continue;
    try {
      const { buf, filename, contentType } = await fetchImageBuffer(src);
      const form = new FormData();
      form.append('media', new Blob([buf], { type: contentType }), filename);
      const res = await fetch(`https://api.weixin.qq.com/cgi-bin/media/uploadimg?access_token=${encodeURIComponent(accessToken)}`, {
        method: 'POST',
        body: form,
      });
      const data = await res.json();
      if (data.url) {
        updated = updated.replaceAll(`src="${src}"`, `src="${data.url}"`);
        console.log(`   🖼️  已转存正文图片 → ${data.url}`);
      } else {
        console.warn(`   ⚠️ 正文图片转存跳过 (${data.errcode}): ${src}`);
      }
    } catch (err) {
      console.warn(`   ⚠️ 正文图片下载/转存失败: ${src} (${err.message})`);
    }
  }
  return updated;
}

async function pushToWechatDraft(meta, wechatHtml, autoPublish) {
  const appid = process.env.WECHAT_APPID;
  const secret = process.env.WECHAT_APPSECRET;
  if (!appid || !secret) {
    throw new Error('未检测到 WECHAT_APPID / WECHAT_APPSECRET（可在项目根目录创建 .env.wechat，参考 .env.wechat.example）');
  }

  console.log('🔐 正在获取微信公众号 access_token...');
  const token = await getAccessToken(appid, secret);

  const coverSrc = meta.cover || DEFAULT_COVER;
  console.log('🖼️  正在上传封面图到公众号素材库...');
  const thumbMediaId = await uploadCoverMaterial(token, coverSrc);

  console.log('🖼️  正在转存正文图片到微信图床...');
  const content = await uploadInlineImagesForWechat(token, wechatHtml);

  const article = {
    title: meta.title.slice(0, 64),
    author: ACCOUNT_NAME,
    digest: (meta.summary || '').slice(0, 120),
    content,
    content_source_url: `${SITE_URL}/blog/${meta.slug}/`,
    thumb_media_id: thumbMediaId,
    need_open_comment: 1,
    only_fans_can_comment: 0,
  };

  console.log('📝 正在创建公众号草稿...');
  const res = await fetch(`https://api.weixin.qq.com/cgi-bin/draft/add?access_token=${encodeURIComponent(token)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ articles: [article] }),
  });
  const data = await res.json();
  if (!data.media_id) {
    throw new Error(`创建草稿失败 (${data.errcode}): ${data.errmsg}`);
  }
  console.log(`✅ 已推送到微信公众号草稿箱！media_id=${data.media_id}`);

  if (autoPublish) {
    console.log('🚀 正在提交发布（freepublish/submit）...');
    const pubRes = await fetch(`https://api.weixin.qq.com/cgi-bin/freepublish/submit?access_token=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ media_id: data.media_id }),
    });
    const pubData = await pubRes.json();
    if (pubData.errcode && pubData.errcode !== 0) {
      console.warn(`⚠️ 自动发布失败 (${pubData.errcode}): ${pubData.errmsg}（草稿已保存，请到公众号后台手动点发布）`);
    } else {
      console.log(`✅ 已提交发布！publish_id=${pubData.publish_id}`);
    }
  }
}

function openFile(filePath) {
  const cmd = process.platform === 'win32' ? 'cmd' : process.platform === 'darwin' ? 'open' : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', filePath] : [filePath];
  const child = spawn(cmd, args, { detached: true, stdio: 'ignore' });
  child.unref();
}

function listPosts() {
  return fs
    .readdirSync(blogDir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const slug = f.replace(/\.md$/, '');
      const fullPath = path.join(blogDir, f);
      const { data, body } = parseFrontmatter(fs.readFileSync(fullPath, 'utf8'));
      return { slug, fullPath, data, body };
    })
    .sort((a, b) => String(b.data.date || '').localeCompare(String(a.data.date || '')));
}

async function main() {
  loadEnvWechat();
  const argv = process.argv.slice(2);
  const flags = new Set(argv.filter((a) => a.startsWith('--')));
  const positional = argv.filter((a) => !a.startsWith('--'));

  const doOpen = flags.has('--open');
  const doDraft = flags.has('--draft');
  const doPublish = flags.has('--publish');
  const doAll = flags.has('--all');

  const posts = listPosts();
  if (!posts.length) {
    console.error('❌ src/content/blog/ 下没有找到任何 .md 文章');
    process.exit(1);
  }

  let selected = [];
  if (doAll) {
    selected = posts.filter((p) => p.data.draft !== 'true');
  } else if (positional[0]) {
    const target = positional[0].replace(/\.md$/, '');
    const found = posts.find((p) => p.slug === target);
    if (!found) {
      console.error(`❌ 未找到文章：${target}.md（可用：${posts.map((p) => p.slug).join(', ')}）`);
      process.exit(1);
    }
    selected = [found];
  } else {
    selected = [posts[0]];
  }

  fs.mkdirSync(outDir, { recursive: true });

  for (const post of selected) {
    const meta = {
      slug: post.slug,
      title: post.data.title || post.slug,
      summary: post.data.summary || '',
      date: post.data.date || '',
      tags: Array.isArray(post.data.tags) ? post.data.tags : [],
      cover: post.data.cover || '',
    };

    const wechatHtml = renderMarkdownToWechatHtml(post.body, meta);
    const previewHtml = buildPreviewHtml(wechatHtml, meta);

    const wechatFile = path.join(outDir, `${post.slug}.wechat.html`);
    const previewFile = path.join(outDir, `${post.slug}.preview.html`);
    fs.writeFileSync(wechatFile, wechatHtml, 'utf8');
    fs.writeFileSync(previewFile, previewHtml, 'utf8');

    console.log(`\n📄 文章：${meta.title} (${post.slug})`);
    console.log(`   微信内联 HTML：wechat-out/${post.slug}.wechat.html`);
    console.log(`   一键复制预览页：wechat-out/${post.slug}.preview.html`);

    if (doDraft || doPublish) {
      try {
        await pushToWechatDraft(meta, wechatHtml, doPublish);
      } catch (err) {
        if (String(err.message).includes('48001')) {
          console.warn(`\n⚠️ 公众号接口返回 48001（未授权）：${err.message}`);
          console.warn('   当前个人/未认证订阅号未开放官方草稿箱与素材 API。');
          console.warn('   已保留生成的排版预览页，点击「一键复制正文到公众号」即可 3 秒粘贴到后台草稿箱！');
        } else {
          throw err;
        }
      }
    }
    if (doOpen && selected.length === 1) {
      openFile(previewFile);
      console.log('   🌐 已在默认浏览器打开预览页，点击「一键复制正文到公众号」后粘贴至 mp.weixin.qq.com 即可！');
    }
  }
}

main().catch((err) => {
  console.error('\n❌ 同步失败：', err.message);
  process.exit(1);
});
