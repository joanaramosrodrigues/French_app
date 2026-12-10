<#
Publishes the mobile/ folder to Netlify, so the installed app on the phone updates itself.

One-time setup:
  1. Create a free account at https://app.netlify.com
  2. User settings > Applications > Personal access tokens > New access token
  3. Save it on this computer (PowerShell, once):
       [Environment]::SetEnvironmentVariable("NETLIFY_AUTH_TOKEN", "<your token>", "User")

Then, every time:
  powershell -ExecutionPolicy Bypass -File scripts\deploy.ps1

Options:
  -SiteName meu-frances   name for the site the first time (gives meu-frances.netlify.app)
  -DryRun                 build the zip and bump the version, but upload nothing
#>
param(
    [string]$SiteName = "",
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot  # repository root (this script lives in scripts/)
$mobile = Join-Path $root "mobile"
$siteFile = Join-Path $root ".netlify-site.json"
$api = "https://api.netlify.com/api/v1"
$utf8 = New-Object System.Text.UTF8Encoding($false)

# 1. Rebuild the data from the CSV files.
Write-Host "1/4 Rebuilding mobile/data.js from the CSV files..."
python (Join-Path $root "scripts\build_mobile_data.py")
if ($LASTEXITCODE -ne 0) { throw "build_mobile_data.py failed" }

# 2. Bump the service-worker version so phones fetch the new files.
$swPath = Join-Path $mobile "sw.js"
$sw = [IO.File]::ReadAllText($swPath, $utf8)
$version = "fa-" + (Get-Date -Format "yyyyMMdd-HHmmss")
$sw = [regex]::Replace($sw, 'const VERSION = "[^"]*";', "const VERSION = `"$version`";")
[IO.File]::WriteAllText($swPath, $sw, $utf8)
Write-Host "2/4 New version: $version"

# 3. Zip the contents of mobile/ (forward slashes, as web servers expect).
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$zipPath = Join-Path ([IO.Path]::GetTempPath()) "francais-avance-deploy.zip"
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
$zip = [IO.Compression.ZipFile]::Open($zipPath, "Create")
try {
    Get-ChildItem $mobile -Recurse -File | ForEach-Object {
        $rel = $_.FullName.Substring($mobile.Length + 1).Replace("\", "/")
        [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $rel)
    }
} finally { $zip.Dispose() }
$count = (Get-ChildItem $mobile -Recurse -File).Count
Write-Host "3/4 Packed $count files ($([math]::Round((Get-Item $zipPath).Length / 1KB)) KB)"

if ($DryRun) {
    Write-Host "Dry run: nothing uploaded. Zip at $zipPath"
    exit 0
}

# 4. Upload to Netlify.
$token = $env:NETLIFY_AUTH_TOKEN
if (-not $token) { $token = [Environment]::GetEnvironmentVariable("NETLIFY_AUTH_TOKEN", "User") }
if (-not $token) { throw "NETLIFY_AUTH_TOKEN is not set. See the setup steps at the top of deploy.ps1." }
$headers = @{ Authorization = "Bearer $token" }

if (Test-Path $siteFile) {
    $site = Get-Content $siteFile -Raw | ConvertFrom-Json
} else {
    Write-Host "Creating the Netlify site (first deploy)..."
    $body = if ($SiteName) { @{ name = $SiteName } | ConvertTo-Json } else { "{}" }
    $created = Invoke-RestMethod -Method Post -Uri "$api/sites" -Headers $headers -ContentType "application/json" -Body $body
    $site = [pscustomobject]@{ id = $created.id; url = $created.ssl_url }
    $site | ConvertTo-Json | Set-Content $siteFile -Encoding ascii
}

Write-Host "4/4 Uploading to $($site.url) ..."
$deploy = Invoke-RestMethod -Method Post -Uri "$api/sites/$($site.id)/deploys" -Headers $headers `
    -ContentType "application/zip" -InFile $zipPath

for ($i = 0; $i -lt 60 -and $deploy.state -notin @("ready", "error"); $i++) {
    Start-Sleep -Seconds 2
    $deploy = Invoke-RestMethod -Uri "$api/deploys/$($deploy.id)" -Headers $headers
}
if ($deploy.state -ne "ready") { throw "Deploy ended in state '$($deploy.state)': $($deploy.error_message)" }

Remove-Item $zipPath -Force
Write-Host ""
Write-Host "Published: $($site.url)"
Write-Host "The phone picks up the new version the next time the app is opened online."
