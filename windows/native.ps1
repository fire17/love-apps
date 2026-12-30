$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$base=$PWD.Path
$results=[ordered]@{}
function Test-Project($name,$project,$run) {
    $global:LASTEXITCODE=0
    Write-Host "::group::$name"
    Push-Location $project
    try {
        & $run
        $results[$name]='PASS'
    } catch {
        Write-Host $_
        $results[$name]='FAIL'
    } finally {
        Pop-Location
        Write-Host '::endgroup::'
        Write-Host $name $results[$name]
    }
}
Test-Project 'LovelyClipboard Win32' . { ./windows/clipboard.ps1 }
Test-Project 'Love SDK hot swap' "$env:LOVE_KIT/sources/love" {
    $value=lovec run studio.main
    $value
    if ($value -notcontains 'Before 14, after 22, pending 0') {throw 'Wrong result'}
}
Test-Project 'Love Lens WebAssembly report' src/love-lens/example {
    lovec build maths --target wasm32-unknown --release --emit cdylib -o maths.wasm
    node ../lens.cjs maths.wasm
    if (!(Test-Path maths.wasm.love.html)) {throw 'Missing report'}
}
Test-Project 'Genie Love kernel' src/genie-love/Genie-Love {
    lovec build pulse --target wasm32-unknown --release --offline --emit cdylib -o pulse.wasm
    node check-kernel.mjs
}
Test-Project 'VoiceLab tests' src/voicelab-studio { lovec test core desktop --offline --timeout 300 }
Test-Project 'Love Snake logic' src/love-snake { lovec test game --timeout 300 }
Test-Project 'Love Browser desktop' src/love-browser { lovec build browser.main --offline -o browser.exe }
Test-Project 'Love Menus desktop' src/love-menus { lovec build menus.main --offline -o menus.exe }
Test-Project 'BUA Dive desktop' src/buadive { lovec build dive.main --offline -o dive.exe }
Test-Project 'VoiceLab desktop' src/voicelab-studio { lovec build voicelab.main --offline -o voicelab.exe }
$results | ConvertTo-Json
"### Windows x64 probes" >> $env:GITHUB_STEP_SUMMARY
"Each result covers only the named target. A failed port is a matrix result." >> $env:GITHUB_STEP_SUMMARY
foreach ($entry in $results.GetEnumerator()) { "- $($entry.Key) — $($entry.Value)" >> $env:GITHUB_STEP_SUMMARY }
if ($results['Love SDK hot swap'] -ne 'PASS') { throw 'Compiler control failed' }
if ($results['LovelyClipboard Win32'] -ne 'PASS') { throw 'Clipboard probe failed' }
# The exit code of an unsupported target has already been recorded above.
exit 0
