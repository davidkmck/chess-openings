param(
  [Parameter(Mandatory = $true)][string]$InputPath,
  [Parameter(Mandatory = $true)][string]$OutputPath
)

$ErrorActionPreference = 'Stop'
$counts = [System.Collections.Generic.Dictionary[string, object]]::new([StringComparer]::Ordinal)
$games = 0
$reader = [System.IO.StreamReader]::new((Resolve-Path -LiteralPath $InputPath))
try {
  while (($line = $reader.ReadLine()) -ne $null) {
    if (!$line.StartsWith('1. ') -or $line -notmatch '(?:1-0|0-1|1/2-1/2)\s*$') { continue }
    $moves = [regex]::Replace($line, '\{[^}]*\}|\d+\.(?:\.\.)?', '').Trim() -split '\s+'
    $history = [System.Collections.Generic.List[string]]::new()
    foreach ($move in ($moves | Select-Object -First 6)) {
      if ($move -match '^(?:1-0|0-1|1/2-1/2)$') { break }
      $move = $move -replace '[!?]+$', ''
      $key = if ($history.Count) { $history -join ' ' } else { 'start' }
      if (!$counts.ContainsKey($key)) {
        $counts[$key] = [System.Collections.Generic.Dictionary[string, int]]::new([StringComparer]::Ordinal)
      }
      $next = $counts[$key]
      if (!$next.ContainsKey($move)) { $next[$move] = 0 }
      $next[$move]++
      $history.Add($move)
    }
    $games++
  }
} finally {
  $reader.Dispose()
}
if (!$games) { throw 'No complete games found in the input.' }
$json = ConvertTo-Json -InputObject @{ games = $games; counts = $counts } -Depth 4 -Compress
[System.IO.File]::WriteAllText($OutputPath, $json, [System.Text.UTF8Encoding]::new($false))
Write-Output "Processed $games games and $($counts.Count) opening histories."
