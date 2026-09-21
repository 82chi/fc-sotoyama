param(
    [string]$ManualDir = $PSScriptRoot
)

Add-Type -AssemblyName System.Drawing

$sourceDir = Join-Path $ManualDir "source"
$outputDir = Join-Path $ManualDir "quick-frames"
New-Item -ItemType Directory -Force -Path $outputDir | Out-Null

$scenes = @(
    @{ File = "01-home.png";            Caption = "① 予定を確認";                              X = 255; Y = 205 },
    @{ File = "02-home-event.png";      Caption = "② 出欠を回答";                              X = 260; Y = 338 },
    @{ File = "03-response.png";        Caption = "自分の名前を確認・選択";                     X = 260; Y = 218 },
    @{ File = "04-response-choice.png"; Caption = "参加・未定・不参加から選択";                 X = 105; Y = 338 },
    @{ File = "07-response-edit.png";   Caption = "回答はあとから変更できます";                 X = 260; Y = 594 },
    @{ File = "05-detail.png";          Caption = "イベント詳細で予定を確認";                   X = 260; Y = 333 },
    @{ File = "06-accordion.png";       Caption = "みんなの回答も確認できます";                 X = 260; Y = 600 },
    @{ File = "12-home-end.png";        Caption = "LINEのURLから`nいつでも確認・変更できます";  X = 260; Y = 338 }
)

$canvasWidth = 720
$canvasHeight = 1280
$uiX = 40
$uiY = 86
$uiWidth = 640
$uiHeight = 876
$cropWidth = 520
$cropHeight = 712
$scaleX = $uiWidth / $cropWidth
$scaleY = $uiHeight / $cropHeight

function New-RoundedRectanglePath {
    param([System.Drawing.RectangleF]$Rectangle, [float]$Radius)
    $path = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $diameter = $Radius * 2
    $arc = [System.Drawing.RectangleF]::new($Rectangle.X, $Rectangle.Y, $diameter, $diameter)
    $path.AddArc($arc, 180, 90)
    $arc.X = $Rectangle.Right - $diameter
    $path.AddArc($arc, 270, 90)
    $arc.Y = $Rectangle.Bottom - $diameter
    $path.AddArc($arc, 0, 90)
    $arc.X = $Rectangle.X
    $path.AddArc($arc, 90, 90)
    $path.CloseFigure()
    return $path
}

for ($index = 0; $index -lt $scenes.Count; $index++) {
    $scene = $scenes[$index]
    $sourcePath = Join-Path $sourceDir $scene.File
    $source = [System.Drawing.Image]::FromFile($sourcePath)
    try {
        $bitmap = [System.Drawing.Bitmap]::new($canvasWidth, $canvasHeight)
        $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
        try {
            $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
            $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
            $graphics.Clear([System.Drawing.Color]::FromArgb(246, 249, 247))

            $headerFont = [System.Drawing.Font]::new("Yu Gothic UI", 22, [System.Drawing.FontStyle]::Bold)
            $captionFont = [System.Drawing.Font]::new("Yu Gothic UI", 27, [System.Drawing.FontStyle]::Bold)
            $darkBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(12, 35, 28))
            $whiteBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::White)

            $brandFormat = [System.Drawing.StringFormat]::new()
            $brandFormat.Alignment = [System.Drawing.StringAlignment]::Center
            $graphics.DrawString("FC SOTOYAMA", $headerFont, $darkBrush, [System.Drawing.RectangleF]::new(0, 25, $canvasWidth, 48), $brandFormat)

            $cropX = [int](($source.Width - $cropWidth) / 2)
            $destination = [System.Drawing.Rectangle]::new($uiX, $uiY, $uiWidth, $uiHeight)
            $graphics.DrawImage($source, $destination, $cropX, 0, $cropWidth, $cropHeight, [System.Drawing.GraphicsUnit]::Pixel)

            $cursorX = [float]($uiX + ($scene.X * $scaleX))
            $cursorY = [float]($uiY + ($scene.Y * $scaleY))
            $ringPen = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(185, 0, 161, 92), 7)
            $graphics.DrawEllipse($ringPen, $cursorX - 28, $cursorY - 28, 56, 56)
            $ringPen.Dispose()

            $cursorPoints = [System.Drawing.PointF[]]@(
                [System.Drawing.PointF]::new($cursorX, $cursorY),
                [System.Drawing.PointF]::new($cursorX + 2, $cursorY + 35),
                [System.Drawing.PointF]::new($cursorX + 11, $cursorY + 25),
                [System.Drawing.PointF]::new($cursorX + 21, $cursorY + 46),
                [System.Drawing.PointF]::new($cursorX + 31, $cursorY + 41),
                [System.Drawing.PointF]::new($cursorX + 20, $cursorY + 21),
                [System.Drawing.PointF]::new($cursorX + 35, $cursorY + 18)
            )
            $cursorFill = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::White)
            $cursorOutline = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(20, 28, 25), 4)
            $graphics.FillPolygon($cursorFill, $cursorPoints)
            $graphics.DrawPolygon($cursorOutline, $cursorPoints)
            $cursorFill.Dispose()
            $cursorOutline.Dispose()

            $captionRect = [System.Drawing.RectangleF]::new(35, 1005, 650, 190)
            $captionPath = New-RoundedRectanglePath -Rectangle $captionRect -Radius 28
            $captionBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(0, 137, 77))
            $graphics.FillPath($captionBrush, $captionPath)

            $captionFormat = [System.Drawing.StringFormat]::new()
            $captionFormat.Alignment = [System.Drawing.StringAlignment]::Center
            $captionFormat.LineAlignment = [System.Drawing.StringAlignment]::Center
            $graphics.DrawString($scene.Caption, $captionFont, $whiteBrush, $captionRect, $captionFormat)

            $outputPath = Join-Path $outputDir (("{0:D3}.png" -f ($index + 1)))
            $bitmap.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)

            $captionBrush.Dispose()
            $captionPath.Dispose()
            $captionFormat.Dispose()
            $brandFormat.Dispose()
            $headerFont.Dispose()
            $captionFont.Dispose()
            $darkBrush.Dispose()
            $whiteBrush.Dispose()
        }
        finally {
            $graphics.Dispose()
            $bitmap.Dispose()
        }
    }
    finally {
        $source.Dispose()
    }
}

Write-Output "Rendered $($scenes.Count) quick-guide frames to $outputDir"
