# Builds one store-ready zip per browser from the source folder.
# Usage (from the extension folder):  powershell -ExecutionPolicy Bypass -File .\build.ps1
# Output: dist\chrome\, dist\firefox\ and a zip for each, named with the version.

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$dist = Join-Path $root "dist"

# Only these files ship. Anything else in the folder (test\, dist\, .git, this script) stays out.
$include = @("manifest.json", "background.js", "content.js", "popup.html", "popup.css", "popup.js",
             "guide.html", "guide.css", "welcome.html", "fonts.css", "i18n.js", "icons", "fonts", "_locales")

Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$utf8 = New-Object System.Text.UTF8Encoding $false   # no BOM, so every store reads the manifest

function Build-Target($name) {
  $out = Join-Path $dist $name
  if (Test-Path $out) { Remove-Item $out -Recurse -Force }
  New-Item -ItemType Directory -Path $out | Out-Null
  foreach ($item in $include) { Copy-Item (Join-Path $root $item) $out -Recurse }

  # Keep only the manifest lines this browser uses.
  $m = Get-Content (Join-Path $root "manifest.json") -Raw | ConvertFrom-Json
  if ($name -eq "chrome") {
    $m.background.PSObject.Properties.Remove("scripts")
    $m.PSObject.Properties.Remove("browser_specific_settings")
  } else {
    $m.background.PSObject.Properties.Remove("service_worker")
  }
  [IO.File]::WriteAllText((Join-Path $out "manifest.json"), ($m | ConvertTo-Json -Depth 10), $utf8)

  # Zip with forward slashes in entry names: the stores reject backslashes.
  $zipPath = Join-Path $dist ("is-it-ai-" + $name + "-" + $m.version + ".zip")
  if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
  $zip = [IO.Compression.ZipFile]::Open($zipPath, "Create")
  try {
    Get-ChildItem $out -Recurse -File | ForEach-Object {
      $entry = $_.FullName.Substring($out.Length + 1).Replace("\", "/")
      [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $entry) | Out-Null
    }
  } finally { $zip.Dispose() }
  Write-Host ("Built " + $zipPath)
}

Build-Target "chrome"
Build-Target "firefox"
