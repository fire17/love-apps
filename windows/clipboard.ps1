$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
New-Item -ItemType Directory -Path clip/desktop,clip/objects | Out-Null
'Workspace { members: ["desktop"] }' | Set-Content clip/workspace.blood
Copy-Item src/lovely-clipboard/desktop/main.blood,src/lovely-clipboard/desktop/package.blood clip/desktop
Copy-Item src/lovely-clipboard/desktop/windows.blood clip/desktop/platform.blood
Set-Location clip
lovec build desktop.main --offline --target windows-x64 --emit ir -o ir
Set-Location objects
$ir = (Get-ChildItem ../ir/*.ll).FullName
clang -target x86_64-pc-windows-msvc -Wno-override-module -O2 -c -x ir @ir
$objects = (Get-ChildItem *.obj,*.o).FullName
clang -target x86_64-pc-windows-msvc -fuse-ld=lld -o LovelyClipboard.exe @objects user32.lib kernel32.lib shell32.lib gdi32.lib advapi32.lib bcrypt.lib ntdll.lib userenv.lib ws2_32.lib synchronization.lib legacy_stdio_definitions.lib -Xlinker /alternatename:blood_restore_abnormal_exit=__blood_default_blood_restore_abnormal_exit -Xlinker /alternatename:blood_restore_abnormal_exit_async=__blood_default_blood_restore_abnormal_exit_async
$env:LOCALAPPDATA = "$env:RUNNER_TEMP\cliptest"
New-Item -ItemType Directory $env:LOCALAPPDATA | Out-Null
foreach ($flag in '--test','--smoke') {
  $process=Start-Process .\LovelyClipboard.exe -ArgumentList $flag -PassThru
  if (!$process.WaitForExit(60000)) { $process.Kill(); throw "Timeout $flag" }
  if ($process.ExitCode -ne 0) { throw "$flag exit $($process.ExitCode)" }
  "PASS LovelyClipboard $flag"
}
