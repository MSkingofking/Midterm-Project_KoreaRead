param(
    [string]$Id,
    [ValidateSet('male', 'female')][string]$Gender = 'male',
    [switch]$Force
)

$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$secureKey = Read-Host -Prompt 'Typecast API key' -AsSecureString
if ($secureKey.Length -eq 0) {
    throw 'No API key was entered.'
}

$keyPtr = [IntPtr]::Zero
try {
    $keyPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureKey)
    $env:TYPECAST_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($keyPtr)
    $arguments = @((Join-Path $projectRoot 'design\light\generate-typecast.cjs'), "--gender=$Gender")
    if ($Id) { $arguments += "--id=$Id" }
    if ($Force) { $arguments += '--force' }
    & node @arguments
    if ($LASTEXITCODE -ne 0) { throw "Typecast generation exited with code $LASTEXITCODE." }
    & node (Join-Path $projectRoot 'design\light\build.cjs')
    if ($LASTEXITCODE -ne 0) { throw "HTML build exited with code $LASTEXITCODE." }
}
finally {
    Remove-Item Env:TYPECAST_API_KEY -ErrorAction SilentlyContinue
    if ($keyPtr -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($keyPtr)
    }
    $secureKey.Dispose()
}
