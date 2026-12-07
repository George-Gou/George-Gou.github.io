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
├── favicon.svg                # Minimalist AI waveform SVG icon
├── images/                    # Avatar portrait & Caltech emblem
└── uploads/wechat.png         # WeChat QR modal image
deploy.ps1                     # Windows compile, verify & GitHub push script
deploy.sh                      # Bash compile, verify & GitHub push script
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

Pushing to `main` triggers `.github/workflows/publish.yaml` to build and deploy `./dist` to GitHub Pages.

## Original Hugo Backup

- Archive backup: `backups/hugo-template-backup-20261207.zip`
- Pre-redesign git commit: `5677474`
