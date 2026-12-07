<#
.SYNOPSIS
    Compile the Astro personal website, verify output artifacts, and push changes to GitHub.
.EXAMPLE
    .\deploy.ps1
    .\deploy.ps1 -Message "blog: add new post on gravity"
    .\deploy.ps1 -DryRun
#>
[CmdletBinding()]
param(
    [string]$Message = "update: rebuild and publish site",
    [string]$Branch = "main",
    [switch]$SkipCheck,
    [switch]$DryRun,
    [switch]$Force
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

Push-Location $PSScriptRoot
try {
    Write-Host "==> [1/4] Checking toolchain..." -ForegroundColor Cyan
    foreach ($cmd in @("node", "npm", "git")) {
        if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
            throw "Required command '$cmd' was not found in PATH."
        }
    }

    if (-not (Test-Path "node_modules")) {
        Write-Host "==> Installing npm dependencies..." -ForegroundColor Cyan
        npm ci
        if ($LASTEXITCODE -ne 0) { throw "npm ci failed." }
    }

    $env:ASTRO_TELEMETRY_DISABLED = "1"

    if (-not $SkipCheck) {
        Write-Host "==> [2/4] Running TypeScript check..." -ForegroundColor Cyan
        npx tsc --noEmit
        if ($LASTEXITCODE -ne 0) { throw "TypeScript check failed. Aborting deploy." }
    }

    Write-Host "==> [3/4] Building static site into dist/..." -ForegroundColor Cyan
    if (Test-Path "dist") {
        Remove-Item -Recurse -Force "dist"
    }
    npm run build
    if ($LASTEXITCODE -ne 0) { throw "Astro build failed. Aborting deploy." }

    $requiredFiles = @(
        "dist/index.html",
        "dist/zh/index.html",
        "dist/projects/index.html",
        "dist/blog/index.html",
        "dist/CNAME",
        "dist/rss.xml",
        "dist/sitemap-index.xml"
    )
    foreach ($file in $requiredFiles) {
        if (-not (Test-Path $file)) {
            throw "Build verification failed: missing expected output '$file'."
        }
    }
    Write-Host "    Build verified cleanly." -ForegroundColor Green

    if ($DryRun) {
        Write-Host "==> DryRun mode enabled: skipping git commit and push." -ForegroundColor Yellow
        git status --short
        exit 0
    }

    Write-Host "==> [4/4] Staging, committing, and pushing to origin/$Branch..." -ForegroundColor Cyan
    git add -A
    $pending = git status --porcelain
    if (-not $pending) {
        Write-Host "    No working tree changes to commit." -ForegroundColor Yellow
    } else {
        git commit -m $Message
        if ($LASTEXITCODE -ne 0) { throw "git commit failed." }
    }

    if ($Force) {
        git push -f origin $Branch
    } else {
        git push origin $Branch
    }
    if ($LASTEXITCODE -ne 0) { throw "git push failed." }

    Write-Host ""
    Write-Host "Deploy pushed successfully!" -ForegroundColor Green
    Write-Host "GitHub Actions: https://github.com/George-Gou/George-Gou.github.io/actions"
    Write-Host "Live site:      https://jianinggou.top"
}
finally {
    Pop-Location
}
