Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot

function Hex([string]$hex) {
  return [System.Drawing.ColorTranslator]::FromHtml($hex)
}

function Add-RoundedRect([System.Drawing.Drawing2D.GraphicsPath]$path, [float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $d = $r * 2
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
}

function New-Icon([int]$size, [string]$name) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::Transparent)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality

  $s = $size / 32.0
  $bg = Hex '#12151c'
  $accent = Hex '#d9a441'
  $text = Hex '#eef1f6'
  $soft = Hex '#a8b0bf'
  $border = [System.Drawing.Color]::FromArgb(41, 238, 241, 246)

  $outer = New-Object System.Drawing.Drawing2D.GraphicsPath
  Add-RoundedRect $outer 0 0 ([float]$size) ([float]$size) (7 * $s)
  $g.FillPath((New-Object System.Drawing.SolidBrush $bg), $outer)
  $g.DrawPath((New-Object System.Drawing.Pen $border), $outer)

  $bars = @(
    @{ x = 7;  y = 9;  w = 3; h = 14; c = $accent },
    @{ x = 13; y = 13; w = 3; h = 10; c = $text },
    @{ x = 19; y = 7;  w = 3; h = 16; c = $soft }
  )

  foreach ($bar in $bars) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    Add-RoundedRect $path ($bar.x * $s) ($bar.y * $s) ($bar.w * $s) ($bar.h * $s) (($bar.w / 2) * $s)
    $g.FillPath((New-Object System.Drawing.SolidBrush $bar.c), $path)
    $path.Dispose()
  }

  $out = Join-Path $root $name
  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
  $outer.Dispose()
  Write-Output "wrote $out"
}

New-Icon 32 'favicon-32.png'
New-Icon 180 'apple-touch-icon.png'
