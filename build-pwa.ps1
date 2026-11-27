$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$resolvedRoot = [System.IO.Path]::GetFullPath($root).TrimEnd('\', '/')
$dist = [System.IO.Path]::GetFullPath((Join-Path $resolvedRoot 'dist'))
if ($dist -ne (Join-Path $resolvedRoot 'dist')) {
  throw "Refusing to build outside the workspace output folder: $dist"
}
if (Test-Path -LiteralPath $dist) {
  Remove-Item -LiteralPath $dist -Recurse -Force
}
New-Item -ItemType Directory -Force -Path $dist | Out-Null

$publicFiles = @(
  'index.html',
  'pdf-parser.js',
  'styles.css',
  'app.js',
  'manifest.webmanifest',
  'sw.js',
  'icon.svg',
  'icon-192.png',
  'icon-512.png'
)

foreach ($file in $publicFiles) {
  Copy-Item -LiteralPath (Join-Path $root $file) -Destination (Join-Path $dist $file) -Force
}

$distVendor = Join-Path $dist 'vendor'
New-Item -ItemType Directory -Force -Path $distVendor | Out-Null
Copy-Item -LiteralPath (Join-Path $root 'vendor\pdfjs') -Destination (Join-Path $distVendor 'pdfjs') -Recurse -Force

$distIndex = Join-Path $dist 'index.html'
$html = Get-Content -LiteralPath $distIndex -Raw
$html = [regex]::Replace($html, '(?m)^[ \t]*<script src="october-2026\.js"></script>\r?\n', '')
Set-Content -LiteralPath $distIndex -Value $html -Encoding utf8

$privateBundle = Join-Path $dist 'october-2026.js'
if (Test-Path -LiteralPath $privateBundle) {
  Remove-Item -LiteralPath $privateBundle -Force
}

Write-Output "Installable app built in $dist"
Write-Output 'Deploy only the dist folder. It excludes the private October transaction data.'
