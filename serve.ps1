param([int]$Port = 8000)

$root = [System.IO.Path]::GetFullPath($PSScriptRoot).TrimEnd('\')
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:$Port/")
$types = @{
    '.html' = 'text/html; charset=utf-8'
    '.js' = 'text/javascript; charset=utf-8'
    '.css' = 'text/css; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.webmanifest' = 'application/manifest+json'
    '.svg' = 'image/svg+xml'
    '.png' = 'image/png'
}

$listener.Start()
Write-Host "First Move is running at http://127.0.0.1:$Port/ (Ctrl+C to stop)"
try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $path = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath).TrimStart('/').Replace('/', '\')
        if (-not $path) { $path = 'index.html' }
        $file = [System.IO.Path]::GetFullPath((Join-Path $root $path))
        if (-not $file.StartsWith("$root\", [System.StringComparison]::OrdinalIgnoreCase) -or
            -not [System.IO.File]::Exists($file)) {
            $context.Response.StatusCode = 404
        } else {
            $extension = [System.IO.Path]::GetExtension($file)
            if ($types.ContainsKey($extension)) { $context.Response.ContentType = $types[$extension] }
            $bytes = [System.IO.File]::ReadAllBytes($file)
            $context.Response.ContentLength64 = $bytes.Length
            $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        }
        $context.Response.Close()
    }
} finally {
    $listener.Stop()
}
