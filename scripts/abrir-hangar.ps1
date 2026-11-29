param([switch]$Wifi, [switch]$SinAbrir)
$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$address = '127.0.0.1'
$port = 4291
if ($Wifi) {
    $interfaces = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' }
    $addresses = $interfaces | Sort-Object { $_.NetIPv4Interface.InterfaceMetric } | ForEach-Object { $_.IPv4Address.IPAddress }
    $address = $addresses | Where-Object { $_ -match '^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)' } | Select-Object -First 1
    if (-not $address) { throw 'Conecta el ordenador a tu red local y vuelve a abrir el hangar.' }
    $port = 4292
}
$url = 'http://{0}:{1}/' -f $address,$port
function Get-HangarPage {
    try { (Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 -Uri $url).Content }
    catch { $null }
}
$page = Get-HangarPage
if ($page -and $page -notmatch 'El hangar de Ayushi') { throw "El puerto $port ya esta en uso por otra pagina." }
if (-not $page) {
    $node = (Get-Command node -ErrorAction Stop).Source
    if (-not (Test-Path (Join-Path $project 'dist/index.html'))) { throw 'Falta la carpeta dist del juego.' }
    $server = Start-Process -FilePath $node -WorkingDirectory $project -WindowStyle Hidden -PassThru -ArgumentList @(
        'node_modules/vite/bin/vite.js','preview','--host',$address,'--port',[string]$port,'--strictPort'
    )
    for ($i=0; $i -lt 24; $i++) {
        Start-Sleep -Milliseconds 350
        $page = Get-HangarPage
        if ($page -match 'El hangar de Ayushi') { break }
        if ($server.HasExited) { break }
    }
    if ($page -notmatch 'El hangar de Ayushi') { throw "No se ha podido iniciar el juego en $url" }
    if ($Wifi) { Write-Host "Para cerrar el acceso por Wi-Fi: Stop-Process -Id $($server.Id)" }
}
Write-Host "El hangar de Ayushi  $url"
if ($Wifi) { Write-Host 'Abre esa direccion en el movil conectado a la misma red que este ordenador.' }
if (-not $SinAbrir) { Start-Process $url }
