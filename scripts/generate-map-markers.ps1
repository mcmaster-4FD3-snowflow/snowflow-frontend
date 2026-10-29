Add-Type -AssemblyName System.Drawing

$output = Join-Path $PSScriptRoot '..\assets\images\markers'
[System.IO.Directory]::CreateDirectory($output) | Out-Null
$variants = @{
    'job-current' = '#6246F5'
    'job-selected' = '#6246F5'
    'job-other' = '#374151'
    'depot' = '#047857'
}

foreach ($variant in $variants.Keys) {
    $colorHex = $variants[$variant]
    $icon = if ($variant -eq 'depot') {
        '<path d="M9 16h10v9H9z M19 24l1-10h4l4 6v5h-9z M29.5 19l1.5-1 2 9h-3z" fill="currentColor"/><path d="M21 15.5h2l2.5 3.5h-5z" fill="white"/><path d="M27 23h3" stroke="currentColor" stroke-width="1.6"/><g fill="currentColor" stroke="white" stroke-width="1.3"><circle cx="14.5" cy="25.5" r="2.5"/><circle cx="25.5" cy="25.5" r="2.5"/></g>'
    } else {
        $arms = foreach ($rotation in 0, 60, 120, 180, 240, 300) {
            "<path d=`"M20 20v-8 M20 15l-2-2 M20 15l2-2`" transform=`"rotate($rotation 20 20)`"/>"
        }
        '<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">' + ($arms -join '') + '</g>'
    }
    $svg = "<svg xmlns=`"http://www.w3.org/2000/svg`" width=`"40`" height=`"52`" viewBox=`"0 0 40 52`" color=`"$colorHex`"><path d=`"M20 50C16 43 3 31 3 20C3-3 37-3 37 20C37 31 24 43 20 50Z`" fill=`"currentColor`" stroke=`"white`" stroke-width=`"1.5`"/><circle cx=`"20`" cy=`"20`" r=`"12`" fill=`"white`"/>$icon</svg>"
    [System.IO.File]::WriteAllText((Join-Path $output "$variant.svg"), $svg)

    foreach ($density in 1..4) {
        $scale = $density * 4
        $bitmap = New-Object System.Drawing.Bitmap (40 * $scale), (52 * $scale)
        $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
        $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
        $graphics.ScaleTransform($scale, $scale)
        $color = [System.Drawing.ColorTranslator]::FromHtml($variants[$variant])
        $brush = New-Object System.Drawing.SolidBrush $color
        $outline = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), 1.5
        $path = New-Object System.Drawing.Drawing2D.GraphicsPath
        $path.AddBezier(20, 50, 16, 43, 3, 31, 3, 20)
        $path.AddBezier(3, 20, 3, -3, 37, -3, 37, 20)
        $path.AddBezier(37, 20, 37, 31, 24, 43, 20, 50)
        $path.CloseFigure()
        $graphics.FillPath($brush, $path)
        $graphics.DrawPath($outline, $path)
        $graphics.FillEllipse([System.Drawing.Brushes]::White, 8, 8, 24, 24)
        $pen = New-Object System.Drawing.Pen $color, 1.6
        $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
        $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round

        if ($variant -eq 'depot') {
            $graphics.FillRectangle($brush, 9, 16, 10, 9)
            $truck = New-Object System.Drawing.Drawing2D.GraphicsPath
            $truck.AddPolygon([System.Drawing.PointF[]]@(
                [System.Drawing.PointF]::new(19, 24),
                [System.Drawing.PointF]::new(20, 14),
                [System.Drawing.PointF]::new(24, 14),
                [System.Drawing.PointF]::new(28, 20),
                [System.Drawing.PointF]::new(28, 25),
                [System.Drawing.PointF]::new(19, 25)
            ))
            $graphics.FillPath($brush, $truck)
            $truck.Reset()
            $truck.AddPolygon([System.Drawing.PointF[]]@(
                [System.Drawing.PointF]::new(21, 15.5),
                [System.Drawing.PointF]::new(23, 15.5),
                [System.Drawing.PointF]::new(25.5, 19),
                [System.Drawing.PointF]::new(20.5, 19)
            ))
            $graphics.FillPath([System.Drawing.Brushes]::White, $truck)
            $graphics.DrawLine($pen, 27, 23, 30, 23)
            $truck.Reset()
            $truck.AddPolygon([System.Drawing.PointF[]]@(
                [System.Drawing.PointF]::new(29.5, 19),
                [System.Drawing.PointF]::new(31, 18),
                [System.Drawing.PointF]::new(33, 27),
                [System.Drawing.PointF]::new(30, 27)
            ))
            $graphics.FillPath($brush, $truck)
            foreach ($wheelX in 12, 23) {
                $graphics.FillEllipse($brush, $wheelX, 23, 5, 5)
                $graphics.FillEllipse([System.Drawing.Brushes]::White, ($wheelX + 1.3), 24.3, 2.4, 2.4)
            }
            $truck.Dispose()
        } else {
            for ($arm = 0; $arm -lt 6; $arm++) {
                $angle = $arm * [Math]::PI / 3
                $x = [Math]::Sin($angle)
                $y = -[Math]::Cos($angle)
                $graphics.DrawLine($pen, 20, 20, (20 + $x * 8), (20 + $y * 8))
                foreach ($side in -1, 1) {
                    $graphics.DrawLine($pen,
                        (20 + $x * 5), (20 + $y * 5),
                        (20 + $x * 7 - $y * $side * 2),
                        (20 + $y * 7 + $x * $side * 2))
                }
            }
        }

        $size = New-Object System.Drawing.Size (40 * $density), (52 * $density)
        $image = New-Object System.Drawing.Bitmap $size.Width, $size.Height
        $resize = [System.Drawing.Graphics]::FromImage($image)
        $resize.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $resize.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $resize.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $resize.DrawImage($bitmap, 0, 0, $size.Width, $size.Height)
        $suffix = if ($density -eq 1) { '' } else { "@${density}x" }
        $image.Save((Join-Path $output "$variant$suffix.png"), [System.Drawing.Imaging.ImageFormat]::Png)
        $resize.Dispose()
        $image.Dispose()
        $pen.Dispose()
        $path.Dispose()
        $outline.Dispose()
        $brush.Dispose()
        $graphics.Dispose()
        $bitmap.Dispose()
    }
}
