$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
New-Item -ItemType Directory -Path clip/desktop | Out-Null
'Workspace { members: ["desktop"] }' | Set-Content clip/workspace.blood
Copy-Item src/lovely-clipboard/desktop/main.blood,src/lovely-clipboard/desktop/package.blood clip/desktop
Copy-Item src/lovely-clipboard/desktop/windows.blood clip/desktop/platform.blood
Set-Location clip
# Supply the Win32 libraries from desktop/build.command to the native SDK.
# This only changes the staged linker metadata. The program is unchanged.
$manifest=Get-Content desktop/package.blood -Raw
$before='symbols: ["*", "@indirect"]'
if (!$manifest.Contains($before)) { throw 'Check the package format' }
$links='windows: Link { libs: ["user32","gdi32","shell32","advapi32","synchronization","ws2_32","bcrypt","userenv","ntdll"] }'
$manifest.Replace($before, "$before, $links") | Set-Content desktop/package.blood
lovec build desktop.main --offline -o LovelyClipboard.exe
$env:LOCALAPPDATA = "$env:RUNNER_TEMP\cliptest"
New-Item -ItemType Directory $env:LOCALAPPDATA | Out-Null
foreach ($flag in '--test','--smoke') {
  $process=Start-Process .\LovelyClipboard.exe -ArgumentList $flag -PassThru
  if (!$process.WaitForExit(60000)) { $process.Kill(); throw "Timeout $flag" }
  if ($process.ExitCode -ne 0) { throw "$flag exit $($process.ExitCode)" }
  "PASS LovelyClipboard $flag"
}
