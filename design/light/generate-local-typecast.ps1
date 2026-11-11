param(
    [string]$Id,
    [ValidateSet('male', 'female', 'both')][string]$Gender = 'both',
    [switch]$Force
)

$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$hadKey = [bool]$env:TYPECAST_API_KEY
$secureKey = $null
$keyPtr = [IntPtr]::Zero

try {
    if (-not $hadKey) {
        $secureKey = Read-Host -Prompt 'Typecast API key' -AsSecureString
        if ($secureKey.Length -eq 0) { throw 'No API key was entered.' }
        $keyPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureKey)
        $env:TYPECAST_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($keyPtr)
    }

    $genders = if ($Gender -eq 'both') { @('male', 'female') } else { @($Gender) }
    foreach ($selectedGender in $genders) {
        $arguments = @((Join-Path $projectRoot 'design\light\generate-typecast.cjs'), '--collection=local', "--gender=$selectedGender")
        if ($Id) { $arguments += "--id=$Id" }
        if ($Force) { $arguments += '--force' }
        & node @arguments
        if ($LASTEXITCODE -ne 0) { throw "Local Typecast generation failed for $selectedGender with code $LASTEXITCODE." }
    }

    & node (Join-Path $projectRoot 'design\light\build.cjs')
    if ($LASTEXITCODE -ne 0) { throw "HTML build exited with code $LASTEXITCODE." }
    Copy-Item -LiteralPath (Join-Path $projectRoot 'design\korean-signs.html') -Destination (Join-Path $projectRoot 'design\CP-002-간판한국어-인터렉션.html') -Force
    Remove-Item -LiteralPath (Join-Path $projectRoot 'design\korean-signs.html')
    Write-Host 'Local Typecast audio is ready in CP-002. Reload the HTML to hear it.'
}
finally {
    if (-not $hadKey) { Remove-Item Env:TYPECAST_API_KEY -ErrorAction SilentlyContinue }
    if ($keyPtr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($keyPtr) }
    if ($secureKey) { $secureKey.Dispose() }
}
