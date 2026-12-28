import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoDir = path.resolve(__dirname, '..');
const HTTPS_URL = 'https://github.com/George-Gou/George-Gou.github.io.git';

function hasWorkingAstro() {
  return fs.existsSync(path.join(repoDir, 'node_modules', 'astro', 'package.json'));
}

function run(cmd, args, cwd = repoDir) {
  const res = spawnSync(cmd, args, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32' && cmd.endsWith('.cmd'),
  });
  if (res.status !== 0) {
    throw new Error(`命令执行失败：${cmd} ${args.join(' ')}`);
  }
}

function buildSite() {
  if (hasWorkingAstro()) {
    console.log('\n📦 [1/3] 正在本地构建 Astro 博客站点...');
    run(process.execPath, [path.join(repoDir, 'scripts', 'astro-run.mjs'), 'build']);
    return path.join(repoDir, 'dist');
  }

  console.log('\n📦 [1/3] 检测到当前目录 node_modules 不完整，改用临时 SSD 目录干净构建...');
  const tmpBuild = path.join(os.tmpdir(), 'geo-site-build');
  fs.rmSync(tmpBuild, { recursive: true, force: true });
  fs.mkdirSync(tmpBuild, { recursive: true });

  fs.cpSync(repoDir, tmpBuild, {
    recursive: true,
    filter: (src) => {
      const rel = path.relative(repoDir, src).replace(/\\/g, '/');
      if (!rel) return true;
      const top = rel.split('/')[0];
      return !['node_modules', '.git', 'dist', 'backups', '.astro', 'wechat-out'].includes(top);
    },
  });

  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  run(npmCmd, ['ci', '--no-audit', '--no-fund'], tmpBuild);
  run(process.execPath, [path.join(tmpBuild, 'scripts', 'astro-run.mjs'), 'build'], tmpBuild);
  return path.join(tmpBuild, 'dist');
}

function publishGithubPages(distDir, message) {
  console.log('\n🚀 [2/3] 正在推送源码到 main 并发布静态产物到 gh-pages...');
  const gitBase = ['-c', 'safe.directory=*', '-c', 'core.filemode=false'];

  run('git', [...gitBase, 'add', '-A']);
  const status = spawnSync('git', [...gitBase, 'status', '--porcelain'], {
    cwd: repoDir,
    encoding: 'utf8',
  }).stdout.trim();

  if (status) {
    run('git', [...gitBase, 'commit', '-m', message]);
  } else {
    console.log('   ℹ️ main 分支无新改动需要提交。');
  }
  run('git', [...gitBase, 'push', HTTPS_URL, 'main:main']);

  const tmpPages = fs.mkdtempSync(path.join(os.tmpdir(), 'gh-pages-'));
  try {
    fs.cpSync(distDir, tmpPages, { recursive: true });
    if (!fs.existsSync(path.join(tmpPages, '.nojekyll'))) {
      fs.writeFileSync(path.join(tmpPages, '.nojekyll'), '', 'utf8');
    }
    run('git', ['init', '-b', 'gh-pages'], tmpPages);
    run('git', ['add', '-A'], tmpPages);
    run('git', ['commit', '-m', message], tmpPages);
    run('git', ['push', '-f', HTTPS_URL, 'gh-pages:gh-pages'], tmpPages);
  } finally {
    fs.rmSync(tmpPages, { recursive: true, force: true });
  }
  console.log('✅ 博客已发布至 https://jianinggou.top/blog/');
}

function syncWechat(slug, extraFlags) {
  console.log('\n💬 [3/3] 正在同步生成微信公众号排版 / 草稿...');
  const hasApiCreds =
    fs.existsSync(path.join(repoDir, '.env.wechat')) ||
    (process.env.WECHAT_APPID && process.env.WECHAT_APPSECRET);

  const wechatArgs = [path.join(repoDir, 'scripts', 'wechat-sync.mjs')];
  if (slug) wechatArgs.push(slug);
  if (extraFlags.length) {
    wechatArgs.push(...extraFlags);
  } else if (hasApiCreds) {
    wechatArgs.push('--draft', '--open');
  } else {
    wechatArgs.push('--open');
  }

  run(process.execPath, wechatArgs);
}

function main() {
  const argv = process.argv.slice(2);
  const flags = argv.filter((a) => a.startsWith('--'));
  const positional = argv.filter((a) => !a.startsWith('--'));
  const slug = positional[0] || '';
  const skipBlog = flags.includes('--wechat-only');
  const wechatFlags = flags.filter((f) => ['--open', '--draft', '--publish', '--all'].includes(f));
  const message = slug ? `post: publish ${slug}` : 'update: publish blog and sync WeChat';

  if (!skipBlog) {
    const distDir = buildSite();
    publishGithubPages(distDir, message);
  }
  syncWechat(slug, wechatFlags);
}

main();
