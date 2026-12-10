# Generates the native Android project with the official React Native CLI and
# overlays this repo's source on top of it. Run once from the repo root:
#   powershell -ExecutionPolicy Bypass -File scripts/bootstrap-mobile.ps1
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Dest = "$Root\mobile-app"
$AppName = 'IoTMonitor'

& "$PSScriptRoot\sync-shared.ps1"

if (-not (Test-Path $Dest)) {
  & "npx.cmd" --yes @react-native-community/cli@latest init $AppName --directory $Dest --skip-git-init
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

if (Test-Path "$Dest\src") {
  Remove-Item -Recurse -Force "$Dest\src"
}
Copy-Item -Recurse "$Root\mobile\src" "$Dest\src"
Copy-Item "$Root\mobile\App.tsx", "$Root\mobile\index.js" -Destination $Dest -Force

Push-Location $Dest
try {
  & "npm.cmd" install `
    @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs `
    react-native-screens react-native-safe-area-context react-native-svg `
    @react-native-async-storage/async-storage `
    @react-native-firebase/app @react-native-firebase/messaging
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
  Pop-Location
}

Write-Host @"

Mobile project ready in mobile-app/.
Remaining manual steps (Firebase / Android) are in README.md, section
"Mobile: Firebase setup". Then run:  cd mobile-app; npx react-native run-android
"@
