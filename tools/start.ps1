# Opens Item Maker in the browser from this folder, and loads the 3D shapes of Roblox items for it.
# It only answers this computer. Close the window to stop it.
param([int]$Port = 8123, [switch]$NoBrowser)
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path.TrimEnd('\') + '\'
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.png' = 'image/png'; '.json' = 'application/json' }
$open = @('index.html', 'css\', 'js\', 'vendor\')   # the only things it hands out
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$server = New-Object Net.HttpListener
$server.Prefixes.Add("http://localhost:$Port/")
try { $server.Start() } catch {
  Write-Host 'Item Maker is already running, or something else uses its place.'
  if (-not $NoBrowser) { Start-Process "http://localhost:$Port/"; Start-Sleep 4 }
  exit
}
Write-Host 'Item Maker is running. Keep this window open while you build, and close it when you are done.'
if (-not $NoBrowser) { Start-Process "http://localhost:$Port/" }
while ($server.IsListening) {
  $ctx = $server.GetContext(); $res = $ctx.Response
  try {
    $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/'); $data = $null
    $res.Headers.Add('X-Content-Type-Options', 'nosniff'); $res.Headers.Add('Cache-Control', 'no-cache')
    if ($path -eq 'rbx/ping') { $res.ContentType = 'text/plain'; $data = [Text.Encoding]::ASCII.GetBytes('item-maker') }
    elseif ($path -match '^rbx/asset/(\d{1,18})$') {
      $web = New-Object Net.WebClient
      try { $data = $web.DownloadData('https://assetdelivery.roblox.com/v1/asset/?id=' + $Matches[1]) } finally { $web.Dispose() }
      if ($data.Length -gt 2 -and $data[0] -eq 0x1f -and $data[1] -eq 0x8b) {   # Roblox sends it packed
        $out = New-Object IO.MemoryStream
        $zip = New-Object IO.Compression.GZipStream((New-Object IO.MemoryStream(, $data)), [IO.Compression.CompressionMode]::Decompress)
        $zip.CopyTo($out); $zip.Dispose(); $data = $out.ToArray()
      }
      $res.ContentType = 'application/octet-stream'; $res.Headers.Set('Cache-Control', 'private, max-age=604800')
    } else {
      if ($path -eq '') { $path = 'index.html' }
      $file = [IO.Path]::GetFullPath((Join-Path $root $path))
      if ($file.StartsWith($root, 'OrdinalIgnoreCase') -and (Test-Path -LiteralPath $file -PathType Leaf)) {
        $rel = $file.Substring($root.Length)
        if ($open | Where-Object { $rel -eq $_ -or ($_.EndsWith('\') -and $rel.StartsWith($_, 'OrdinalIgnoreCase')) }) {
          $data = [IO.File]::ReadAllBytes($file); $t = $types[[IO.Path]::GetExtension($file).ToLower()]; if (-not $t) { $t = 'application/octet-stream' }; $res.ContentType = $t
        }
      }
    }
    if ($null -eq $data) { $res.StatusCode = 404 } else { $res.ContentLength64 = $data.Length; $res.OutputStream.Write($data, 0, $data.Length) }
  } catch { try { $res.StatusCode = 502 } catch { } }
  try { $res.Close() } catch { }
}
