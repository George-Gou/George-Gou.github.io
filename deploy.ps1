<#
.SYNOPSIS
    Compile the Astro personal website, verify output artifacts, push source to main,
    and publish compiled static output (dist/) to the gh-pages branch.
.EXAMPLE
    .\deploy.ps1
    .\deploy.ps1 -Message "blog: add new post"
    .\deploy.ps1 -DryRun
#>
[CmdletBinding()]
param(
    [string]$Message = "update: rebuild and publish site",
    [string]$SourceBranch = "main",
    [string]$PagesBranch = "gh-pages",
    [switch]$SkipCheck,
    [switch]$DryRun,
    [switch]$ForceMain
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

Push-Location $PSScriptRoot
try {
    Write-Host "==> [1/5] Checking toolchain..." -ForegroundColor Cyan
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
        Write-Host "==> [2/5] Running TypeScript check..." -ForegroundColor Cyan
        npx tsc --noEmit
        if ($LASTEXITCODE -ne 0) { throw "TypeScript check failed. Aborting deploy." }
    }

    Write-Host "==> [3/5] Building static site into dist/..." -ForegroundColor Cyan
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
        "dist/.nojekyll",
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

    $remoteUrl = (git remote get-url origin).Trim()
    if (-not $remoteUrl) { throw "Git remote 'origin' is not configured." }

    $gitUserName = (git config user.name)
    $gitUserEmail = (git config user.email)

    Write-Host "==> [4/5] Staging, committing, and pushing source to origin/$SourceBranch..." -ForegroundColor Cyan
    git add -A
    $pending = git status --porcelain
    if (-not $pending) {
        Write-Host "    No source changes to commit." -ForegroundColor Yellow
    } else {
        git commit -m $Message
        if ($LASTEXITCODE -ne 0) { throw "git commit failed." }
    }

    if ($ForceMain) {
        git push -f origin $SourceBranch
    } else {
        git push origin $SourceBranch
    }
    if ($LASTEXITCODE -ne 0) { throw "git push to $SourceBranch failed." }

    Write-Host "==> [5/5] Publishing compiled dist/ to origin/$PagesBranch..." -ForegroundColor Cyan
    $tempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("gh-pages-" + [guid]::NewGuid().ToString("N"))
    New-Item -ItemType Directory -Force -Path $tempDir | Out-Null
    try {
        Get-ChildItem -Force -Path "dist" | Copy-Item -Destination $tempDir -Recurse -Force
        if (-not (Test-Path (Join-Path $tempDir ".nojekyll"))) {
            New-Item -ItemType File -Force (Join-Path $tempDir ".nojekyll") | Out-Null
        }

        git -C $tempDir init -b $PagesBranch | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "Failed to initialize temporary gh-pages repo." }

        if ($gitUserName) { git -C $tempDir config user.name $gitUserName }
        if ($gitUserEmail) { git -C $tempDir config user.email $gitUserEmail }

        git -C $tempDir add -A
        git -C $tempDir commit -m $Message | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "Failed to commit dist/ to temporary $PagesBranch repo." }

        git -C $tempDir push -f $remoteUrl "${PagesBranch}:${PagesBranch}"
        if ($LASTEXITCODE -ne 0) { throw "Failed to push $PagesBranch to $remoteUrl." }
    }
    finally {
        if (Test-Path $tempDir) {
            Remove-Item -Recurse -Force $tempDir -ErrorAction SilentlyContinue
        }
    }

    Write-Host ""
    Write-Host "Deploy pushed successfully!" -ForegroundColor Green
    Write-Host "Source branch: origin/$SourceBranch"
    Write-Host "Pages branch:  origin/$PagesBranch"
    Write-Host "Live site:     https://jianinggou.top"
}
finally {
    Pop-Location
}
