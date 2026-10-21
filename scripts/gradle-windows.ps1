$ErrorActionPreference = 'Stop'

$workspace = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$hashProvider = [System.Security.Cryptography.SHA256]::Create()
try {
    $digest = $hashProvider.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($workspace))
} finally {
    $hashProvider.Dispose()
}
$key = ([System.BitConverter]::ToString($digest, 0, 4)).Replace('-', '').ToLowerInvariant()
$publicRoot = if ($env:PUBLIC) { $env:PUBLIC } else { 'C:\Users\Public' }
$base = Join-Path $publicRoot 'ReadKoreaGradle'
New-Item -ItemType Directory -Force -Path $base | Out-Null
$alias = Join-Path $base "workspace-$key"

if (Test-Path -LiteralPath $alias) {
    $existing = Get-Item -LiteralPath $alias
    $sameTarget = [string]::Equals(
        [string]$existing.Target,
        $workspace,
        [System.StringComparison]::OrdinalIgnoreCase
    )
    if ($existing.LinkType -ne 'Junction' -or -not $sameTarget) {
        throw "The Gradle workspace alias already points elsewhere: $alias"
    }
} else {
    New-Item -ItemType Junction -Path $alias -Target $workspace | Out-Null
}

$cache = Join-Path $base "cache-$key"
New-Item -ItemType Directory -Force -Path $cache | Out-Null
$previousGradleHome = $env:GRADLE_USER_HOME
$exitCode = 1
try {
    $env:GRADLE_USER_HOME = $cache
    Push-Location -LiteralPath $alias
    try {
        & (Join-Path $alias 'gradlew.bat') @args
        $exitCode = $LASTEXITCODE
    } finally {
        Pop-Location
    }
} finally {
    $env:GRADLE_USER_HOME = $previousGradleHome
}
exit $exitCode
