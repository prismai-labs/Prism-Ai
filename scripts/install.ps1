$ErrorActionPreference = 'Stop'

$version = '3.2.0'
$downloadUri = 'https://github.com/prismai-labs/Prism-Ai/releases/download/v3.2.0-windows-setup-2/Prism-3.2.0-Setup.exe'
$expectedSha256 = 'ac926c6c4349af37ceca3d3e76f14839cd14bfd6e1b36ae77a7f1a1fdc2ef94e'
$installerPath = Join-Path ([System.IO.Path]::GetTempPath()) "Prism-$version-Setup.exe"

Write-Host "Downloading Prism AI $version from the official GitHub release..."
Invoke-WebRequest -Uri $downloadUri -OutFile $installerPath -UseBasicParsing -ErrorAction Stop

$actualSha256 = (Get-FileHash -Path $installerPath -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actualSha256 -ne $expectedSha256) {
    Remove-Item -LiteralPath $installerPath -Force -ErrorAction SilentlyContinue
    throw 'Prism installer checksum verification failed. The file was not launched.'
}

Write-Host 'SHA-256 verified. Opening the Prism AI installer...'
Start-Process -FilePath $installerPath
