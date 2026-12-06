# Copies /shared (single source of truth for models, roles, endpoints, API
# client and mock) into both apps so web and mobile can never drift apart.
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot

foreach ($target in @("$Root\web\src\shared", "$Root\mobile\src\shared")) {
  if (Test-Path $target) {
    Remove-Item -Recurse -Force $target
  }
  New-Item -ItemType Directory -Path $target | Out-Null
  Copy-Item "$Root\shared\*.ts" -Destination $target
}

# Tests only run from the web project (Vitest).
Remove-Item -Force "$Root\mobile\src\shared\shared.test.ts" -ErrorAction SilentlyContinue
Write-Host "Synced shared/ -> web/src/shared and mobile/src/shared"
