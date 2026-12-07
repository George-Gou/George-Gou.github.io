# ~/geo.ai — AI Geek Personal Website

Minimalist AI-style geek personal website & technical blog built with **Astro** + **TypeScript** + **Sätteri/KaTeX** and deployed via **GitHub Pages**.

## Project Structure

```text
src/
├── content.config.ts          # Blog collection schema
├── content/blog/*.md          # Markdown blog posts (supports LaTeX $...$ / $$...$$)
├── data/
│   ├── site.ts                # Bio copy, Caltech affiliation, email, socials, nav
│   ├── projects.ts            # Projects list
│   └── links.ts               # External links & channels
├── components/                # Shared EN / ZH views
├── layouts/BaseLayout.astro   # Header, theme toggle, language switch, WeChat modal
├── pages/                     # English (/) & Chinese (/zh/) routes, RSS, 404
└── styles/global.css          # AI geek theme tokens (dark & light mode)
public/
├── CNAME                      # Custom domain (jianinggou.top)
├── .nojekyll                  # Ensure _astro/ assets load on gh-pages branch
├── favicon.svg                # Minimalist AI waveform SVG icon
├── images/                    # Avatar portrait & Caltech emblem
└── uploads/wechat.png         # WeChat QR modal image
deploy.ps1                     # Windows build + push main & gh-pages script
deploy.sh                      # Bash build + push main & gh-pages script
backups/                       # Local archive backup of original Hugo site (gitignored)
```

## Local Preview

```powershell
npm run dev
```

## Compile & Publish to GitHub

```powershell
.\deploy.ps1
# Custom commit message:
.\deploy.ps1 -Message "blog: add new post"
# Dry run (build & verify without git commit/push):
.\deploy.ps1 -DryRun
```

Bash / Git Bash:

```bash
./deploy.sh "blog: add new post"
```

The deploy scripts verify TypeScript, build `./dist`, push source code to `origin/main`, and push the compiled static site (`./dist`) to `origin/gh-pages`. In GitHub **Settings → Pages**, set **Source** to **Deploy from a branch** → `gh-pages` / `/(root)`.

## Original Hugo Backup

- Archive backup: `backups/hugo-template-backup-20261207.zip`
- Pre-redesign git commit: `5677474`
