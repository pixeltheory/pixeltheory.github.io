# Local preview server for the site. Usage: .\serve.ps1 [-Port 8000]
# Serves this folder at http://localhost:<Port>/ the way GitHub Pages does:
# "/" -> index.html, "/page" -> page.html, unknown paths -> 404.html. Ctrl+C to stop.
param([int]$Port = 8000)

$root = $PSScriptRoot
$types = @{
  '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
  '.js' = 'text/javascript; charset=utf-8'; '.json' = 'application/json'
  '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'
  '.gif' = 'image/gif'; '.webp' = 'image/webp'; '.avif' = 'image/avif'; '.ico' = 'image/x-icon'
  '.mp4' = 'video/mp4'; '.webm' = 'video/webm'; '.pdf' = 'application/pdf'
  '.woff' = 'font/woff'; '.woff2' = 'font/woff2'; '.ttf' = 'font/ttf'; '.txt' = 'text/plain; charset=utf-8'
}

function Resolve-SitePath([string]$urlPath) {
  $rel = [Uri]::UnescapeDataString($urlPath).TrimStart('/') -replace '/', '\'
  $full = [IO.Path]::GetFullPath((Join-Path $root $rel))
  if (-not $full.StartsWith($root, [StringComparison]::OrdinalIgnoreCase)) { return $null }
  if (Test-Path $full -PathType Container) { $full = Join-Path $full 'index.html' }
  elseif (-not (Test-Path $full -PathType Leaf) -and (Test-Path "$full.html" -PathType Leaf)) { $full = "$full.html" }
  if (Test-Path $full -PathType Leaf) { return $full }
  return $null
}

$listener = [Net.HttpListener]::new()
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Serving $root at http://localhost:$Port/  (Ctrl+C to stop)"

try {
  while ($listener.IsListening) {
    $task = $listener.GetContextAsync()
    while (-not $task.AsyncWaitHandle.WaitOne(500)) { }  # lets Ctrl+C through
    $ctx = $task.GetAwaiter().GetResult()
    $res = $ctx.Response
    try {
      $file = Resolve-SitePath $ctx.Request.Url.AbsolutePath
      $res.StatusCode = 200
      if (-not $file) { $res.StatusCode = 404; $file = Join-Path $root '404.html' }
      $ext = [IO.Path]::GetExtension($file).ToLower()
      $res.ContentType = if ($types[$ext]) { $types[$ext] } else { 'application/octet-stream' }
      $res.Headers['Cache-Control'] = 'no-store'
      $bytes = [IO.File]::ReadAllBytes($file)
      $res.ContentLength64 = $bytes.Length
      if ($ctx.Request.HttpMethod -ne 'HEAD') { $res.OutputStream.Write($bytes, 0, $bytes.Length) }
      Write-Host "$($res.StatusCode) $($ctx.Request.Url.AbsolutePath)"
    } catch {
      Write-Host "ERR $($ctx.Request.Url.AbsolutePath): $_"
    } finally {
      $res.Close()
    }
  }
} finally {
  $listener.Stop()
}
