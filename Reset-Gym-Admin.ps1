$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    $pw = Read-Host 'New gym admin password (12-128 characters, include letters and digits)' -AsSecureString
    $again = Read-Host 'Repeat the password' -AsSecureString
    $env:GYM_RECOVERY_PASSWORD = [System.Net.NetworkCredential]::new('', $pw).Password
    if ($env:GYM_RECOVERY_PASSWORD -cne [System.Net.NetworkCredential]::new('', $again).Password) { throw 'Passwords do not match' }
    if ($env:GYM_RECOVERY_PASSWORD.Length -lt 12 -or $env:GYM_RECOVERY_PASSWORD.Trim() -cne $env:GYM_RECOVERY_PASSWORD) { throw 'Use at least 12 characters without leading or trailing spaces.' }
    node scripts/recover-account.mjs --target-phone 0911223344 --reason 'Local developer admin password reset'
    if ($LASTEXITCODE -ne 0) {throw 'Check the recovery message above.'}
} finally {
    $env:GYM_RECOVERY_PASSWORD = $null
    Pop-Location
}
