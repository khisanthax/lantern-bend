# Owner workstation only. Read one support report from the fixed development site.
# Do not pass a code on the command line or enable transcript/debug output.
$ErrorActionPreference = 'Stop'
$site = 'lantern-bend-development.lantern-bend.workers.dev'
$code = (Read-Host 'Support code').Trim().ToUpperInvariant() -replace '^LB-', ''
if ($code -cnotmatch '^[A-Z2-9]{10}$') { throw 'Invalid support code.' }
$at = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$payload = '["support-read-v1","' + $site + '","' + $code + '",' + $at + ']'
Add-Type -AssemblyName System.Security
Add-Type -AssemblyName System.Net.Http
$path = Join-Path ([Environment]::GetFolderPath('UserProfile')) '.lantern-bend/infrastructure/development.LB_LOGIN_KEY.dpapi'
try {
    $secret = [Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($path),$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)
    $mac = [Security.Cryptography.HMACSHA256]::new($secret)
    $signature = [BitConverter]::ToString($mac.ComputeHash([Text.Encoding]::UTF8.GetBytes($payload))).Replace('-','').ToLowerInvariant()
} catch { throw 'Owner development profile unavailable.' }
finally {
    if ($secret) { [Array]::Clear($secret,0,$secret.Length) }
    if ($mac) { $mac.Dispose() }
}
$handler = [Net.Http.HttpClientHandler]::new()
$handler.AllowAutoRedirect = $false
$handler.UseCookies = $false
$client = [Net.Http.HttpClient]::new($handler)
try {
    $client.Timeout = [TimeSpan]::FromSeconds(10)
    $client.DefaultRequestHeaders.Add('Origin',"https://$site")
    $json = @{code=$code; at=$at; signature=$signature} | ConvertTo-Json -Compress
    $content = [Net.Http.StringContent]::new($json,[Text.Encoding]::UTF8,'application/json')
    $response = $client.PostAsync("https://$site/access/support-inspect",$content).GetAwaiter().GetResult()
    if (!$response.IsSuccessStatusCode) { throw 'Unavailable' }
    $report = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult() | ConvertFrom-Json
    [pscustomobject]@{
        DisplayName=$report.name
        LoginMethod=$report.method
        Managed=$report.managed
        SignedInUTC=[DateTimeOffset]::FromUnixTimeSeconds($report.signedIn).UtcDateTime
        ReportedUTC=[DateTimeOffset]::FromUnixTimeSeconds($report.reported).UtcDateTime
        ReportedMode=$report.mode
        ReportedLabelCheck=$report.label
        ReportedSharedPlayerCheck=$report.projection
        ReportedMismatch=$report.mismatch
    }
} catch { throw 'Lookup unavailable. Check deployment, owner authorization, clock and code expiry.' }
finally { $client.Dispose() }
