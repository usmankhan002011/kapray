param(
    [Parameter(Mandatory)]
    [ValidateSet('staging', 'production')]
    [string] $Environment
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$inputFile = Join-Path $root 'android/app/build/outputs/bundle/release/app-release.aab'
$keyDir = Join-Path $env:USERPROFILE '.android/kapray'
$signer = Join-Path $env:JAVA_HOME 'bin/jarsigner.exe'

Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [System.IO.Compression.ZipFile]::OpenRead($inputFile)
try {
    $entry = $archive.GetEntry('base/assets/app.config')
    if (!$entry) { throw 'The bundle is missing the embedded Expo configuration.' }
    $reader = [System.IO.StreamReader]::new($entry.Open())
    try { $config = $reader.ReadToEnd() | ConvertFrom-Json } finally { $reader.Dispose() }
    if ($config.android.package -ne 'com.ankukdevelopers.kapray' -or
        $config.extra.backend.environment -ne $Environment) {
        throw 'The embedded package or environment does not match. Rebuild before signing.'
    }
    if ($archive.Entries.FullName -match '^META-INF/[^/]+\.(RSA|DSA|EC)$') {
        throw 'This bundle has already been signed.'
    }
} finally {
    $archive.Dispose()
}

$outputDir = Join-Path $root 'artifacts'
New-Item -ItemType Directory -Force -Path $outputDir | Out-Null
$outputFile = Join-Path $outputDir "Kapray-$Environment-$($config.android.versionCode).aab"
if (Test-Path -LiteralPath $outputFile) { throw "Output file already exists at $outputFile" }
$secret = Get-Content -LiteralPath "$keyDir/upload.dpapi" | ConvertTo-SecureString
try {
    $env:KAPRAY_UPLOAD_STORE_PASSWORD = [System.Net.NetworkCredential]::new('', $secret).Password
    & $signer -keystore "$keyDir/upload.p12" -storepass:env KAPRAY_UPLOAD_STORE_PASSWORD `
        -signedjar $outputFile $inputFile kapray-upload
    if ($LASTEXITCODE) { throw 'Signing failed.' }
} finally {
    Remove-Item Env:KAPRAY_UPLOAD_STORE_PASSWORD -ErrorAction SilentlyContinue
    $secret.Dispose()
}
& $signer -verify $outputFile
if ($LASTEXITCODE) { throw 'Signature verification failed.' }
Get-FileHash -LiteralPath $outputFile -Algorithm SHA256
