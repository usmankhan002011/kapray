param(
    [string] $Bundle = "$PSScriptRoot/../android/app/build/outputs/bundle/release/app-release.aab",
    [string] $BundleTool = "$PSScriptRoot/../artifacts/bundletool-all-1.18.3.jar"
)

# Inspect a local AAB without signing, installing or uploading it.
$ErrorActionPreference = 'Stop'
$Bundle = (Resolve-Path -LiteralPath $Bundle).Path
$BundleTool = (Resolve-Path -LiteralPath $BundleTool).Path
$expo = (Get-Content -Raw -LiteralPath "$PSScriptRoot/../app.json" | ConvertFrom-Json).expo
$ndk = (Get-Content -LiteralPath "$PSScriptRoot/../node_modules/react-native/gradle/libs.versions.toml" |
    Select-String '^ndkVersion = "([^"]+)"').Matches[0].Groups[1].Value
$readelf = Join-Path $env:ANDROID_HOME "ndk/$ndk/toolchains/llvm/prebuilt/windows-x86_64/bin/llvm-readelf.exe"
if (!(Test-Path -LiteralPath $readelf)) { throw "Missing Android NDK $ndk" }

& java -jar $BundleTool validate "--bundle=$Bundle" | Out-Null
if ($LASTEXITCODE) { throw 'Bundle validation failed.' }
$config = & java -jar $BundleTool dump config "--bundle=$Bundle" | ConvertFrom-Json
$native = $config.optimizations.uncompressNativeLibraries
if ($LASTEXITCODE -or !$native.enabled -or $native.alignment -ne 'PAGE_ALIGNMENT_16K') {
    throw 'The bundle must request 16 KB ZIP alignment for uncompressed native libraries.'
}

[xml] $xml = & java -jar $BundleTool dump manifest "--bundle=$Bundle"
if ($LASTEXITCODE) { throw 'Could not inspect the Android manifest.' }
$m = $xml.manifest
$main = $m.application.activity | Where-Object { $_.name -eq "$($expo.android.package).MainActivity" }
$schemes = $main.'intent-filter'.data.scheme
if ($m.package -ne $expo.android.package -or $m.versionName -ne $expo.version -or
    $m.versionCode -ne $expo.android.versionCode) {
    throw 'Release package or version differs from app.json.'
}
if ($m.application.allowBackup -ne 'false' -or $m.application.debuggable -eq 'true') {
    throw 'Release backup and debugging must both be disabled.'
}
if ($schemes -notcontains $expo.scheme -or $schemes -notcontains $m.package -or
    $schemes -contains "exp+$($expo.slug)") {
    throw 'Unexpected release deep links.'
}
if ($m.'uses-sdk'.minSdkVersion -ne 24 -or [int]$m.'uses-sdk'.targetSdkVersion -lt 36 -or
    [int]$m.compileSdkVersion -lt 37) { throw 'Unexpected Android SDK levels.' }
$permissions = @($m.'uses-permission'.name) + @($m.'uses-permission-sdk-23'.name)
$unexpected = $permissions | Where-Object {
    $_ -in $expo.android.blockedPermissions -or
    $_ -match '^android\.permission\.(READ_MEDIA_.*|ACCESS_BACKGROUND_LOCATION|SYSTEM_ALERT_WINDOW|MANAGE_EXTERNAL_STORAGE)$'
}
if ($unexpected) { throw "Unexpected release permissions $unexpected" }
foreach ($required in 'INTERNET', 'ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION') {
    if ($permissions -notcontains "android.permission.$required") { throw "Missing $required" }
}
Write-Output "$($m.package) $($m.versionName) ($($m.versionCode)) passed manifest and 16 KB bundle checks."

# Check every 64-bit ELF load segment, including native libraries from third-party SDKs.
Add-Type -AssemblyName System.IO.Compression.FileSystem
$temp = [System.IO.Path]::GetTempFileName()
try {
    $archive = [System.IO.Compression.ZipFile]::OpenRead($Bundle)
    try {
        foreach ($abi in 'arm64-v8a', 'x86_64') {
            $libraries = @($archive.Entries | Where-Object { $_.FullName -match "^[^/]+/lib/$abi/[^/]+\.so$" })
            if (!$libraries.Count) { throw "Missing $abi libraries" }
            foreach ($lib in $libraries) {
                [System.IO.Compression.ZipFileExtensions]::ExtractToFile($lib, $temp, $true)
                $headers = & $readelf --program-headers --wide $temp | Where-Object { $_ -match '^\s*LOAD\s+' }
                if ($LASTEXITCODE -or !$headers) { throw "Invalid ELF file $($lib.FullName)" }
                foreach ($header in $headers) {
                    $alignment = [Convert]::ToInt64(($header.Trim() -split '\s+')[-1], 16)
                    if ($alignment -lt 16384) { throw "Insufficient ELF alignment in $($lib.FullName)" }
                }
            }
            Write-Output "$abi passed 16 KB ELF checks for $($libraries.Count) libraries."
        }
    } finally {
        $archive.Dispose()
    }
} finally {
    Remove-Item -LiteralPath $temp
}
