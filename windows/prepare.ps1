$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$hash = '32cafeacf792d20d1f2672c9a1cc4dfae7204542a700f1c6a5a24b4482837d8c'
$zip = "$env:RUNNER_TEMP\sdk.zip"
$kit = "$env:RUNNER_TEMP\kit"
Invoke-WebRequest -Headers @{Authorization="Bearer $env:GH_TOKEN"} -Uri 'https://api.github.com/repos/fire17/Love/actions/artifacts/18254590600/zip' -OutFile $zip
if ((Get-FileHash $zip).Hash -ne $hash) { throw 'SDK digest mismatch' }
[IO.Compression.ZipFile]::ExtractToDirectory($zip,$kit)
$pins = Get-Content windows/pins.json -Raw | ConvertFrom-Json
if ((Get-Content "$kit/BUILD.txt")[0] -ne "Love $($pins.love.sha)") { throw 'SDK revision mismatch' }
"$kit\bin" >> $env:GITHUB_PATH
"LOVE_KIT=$kit" >> $env:GITHUB_ENV
"BLOOD_STD_STORE=$kit\std-store" >> $env:GITHUB_ENV
& "$kit\bin\lovec.exe" --version
