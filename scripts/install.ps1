$ErrorActionPreference = 'Stop'

$version = '3.2.0'
$downloadUri = 'https://github.com/prismai-labs/Prism-Ai/releases/download/v3.2.0-windows-setup/Prism-3.2.0-Setup.exe'
$expectedSha256 = 'dccb7877a81dcfbeb321e5b5335ee0daee1dcdfda44bbbc1572e9465ec35045f'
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
