param(
    [string]$ManualDir = $PSScriptRoot
)

Add-Type -AssemblyName System.Drawing

$sourceDir = Join-Path $ManualDir "source"
$outputDir = Join-Path $ManualDir "complete-frames"
New-Item -ItemType Directory -Force -Path $outputDir | Out-Null

$scenes = @(
    @{ File="20-home.png";               Caption="予定を一覧で確認できます";                         X=195; Y=230 },
    @{ File="20-home.png";               Caption="「あとN日」で開催日を確認";                     X=287; Y=180 },
    @{ File="49-count-tomorrow.png";     Caption="前日は「明日」";                                 X=287; Y=180 },
    @{ File="50-count-hours.png";        Caption="当日は「あとN時間」";                           X=287; Y=180 },
    @{ File="51-count-soon.png";         Caption="1時間未満は「まもなく」";                        X=287; Y=180 },
    @{ File="52-count-started.png";      Caption="開始後は「開始済み」";                           X=287; Y=180 },
    @{ File="21-refreshing.png";         Caption="最新の情報に更新";                               X=330; Y=42 },
    @{ File="25-detail.png";             Caption="予定の詳細を確認";                               X=165; Y=105 },
    @{ File="25-detail.png";             Caption="会場名から地図も開けます";                       X=125; Y=198 },
    @{ File="25-detail.png";             Caption="出欠を回答・編集";                               X=195; Y=318 },
    @{ File="26-response-name.png";      Caption="初回は自分の名前を選択";                         X=195; Y=205 },
    @{ File="27-response-filled.png";    Caption="参加・未定・不参加から選択";                     X=75;  Y=338 },
    @{ File="27-response-filled.png";    Caption="コメントは任意です";                             X=195; Y=480 },
    @{ File="27-response-filled.png";    Caption="回答を保存";                                     X=195; Y=606 },
    @{ File="28-detail-response.png";    Caption="回答が参加者一覧に反映";                         X=185; Y=515 },
    @{ File="29-accordion.png";          Caption="みんなの回答も確認できます";                     X=185; Y=585 },
    @{ File="30-response-edit.png";      Caption="回答はいつでも変更できます";                     X=195; Y=338 },
    @{ File="31-response-pending.png";   Caption="選び直して保存するだけ";                         X=195; Y=338 },
    @{ File="47-home-edit-response.png"; Caption="ホームから回答を編集できます";                   X=195; Y=338 },
    @{ File="22-create-form.png";        Caption="予定は誰でも作成できます";                       X=195; Y=180 },
    @{ File="23-create-filled.png";      Caption="日付・時刻・会場などを入力";                     X=195; Y=410 },
    @{ File="23-create-filled.png";      Caption="作成ボタンで登録";                               X=195; Y=666 },
    @{ File="24-home-created.png";       Caption="作成するとホームに表示されます";                 X=195; Y=230 },
    @{ File="32-edit-form.png";          Caption="予定はあとから編集できます";                     X=195; Y=650 },
    @{ File="33-edit-filled.png";        Caption="変更を保存";                                     X=195; Y=666 },
    @{ File="34-edit-result.png";        Caption="変更内容がすぐ反映";                             X=180; Y=235 },
    @{ File="35-delete-dialog.png";      Caption="削除前に確認が表示されます";                     X=275; Y=530 },
    @{ File="48-home-final.png";         Caption="削除すると一覧から非表示";                       X=195; Y=220 },
    @{ File="37-players.png";            Caption="メンバーと背番号を確認";                         X=195; Y=205 },
    @{ File="38-players-bottom.png";     Caption="背番号なしは「-」で表示";                        X=105; Y=690 },
    @{ File="39-settings.png";           Caption="名前・言語・テーマを設定";                       X=195; Y=300 },
    @{ File="41-member-selected.png";    Caption="この端末で使う名前を設定";                       X=195; Y=284 },
    @{ File="43-language.png";           Caption="日本語 / English に対応";                        X=195; Y=250 },
    @{ File="45-settings-en.png";        Caption="English表示";                                    X=195; Y=300 },
    @{ File="46-dark-en.png";            Caption="Light / Dark を切り替え";                        X=329; Y=235 },
    @{ File="48-home-final.png";         Caption="LINEのURLからいつでも利用できます";              X=52;  Y=808 },
    @{ File="48-home-final.png";         Caption="予定作成・出欠回答・変更もいつでもOK";            X=148; Y=808 }
)

$canvasWidth = 720
$canvasHeight = 1280
$uiX = 100
$uiY = 130
$uiWidth = 520
$uiHeight = 1125
$sourceWidth = 390
$sourceHeight = 844
$scaleX = $uiWidth / $sourceWidth
$scaleY = $uiHeight / $sourceHeight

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
            $graphics.Clear([System.Drawing.Color]::FromArgb(239, 245, 242))

            $destination = [System.Drawing.Rectangle]::new($uiX, $uiY, $uiWidth, $uiHeight)
            $graphics.DrawImage($source, $destination, 0, 0, $source.Width, $source.Height, [System.Drawing.GraphicsUnit]::Pixel)

            $captionRect = [System.Drawing.RectangleF]::new(35, 20, 650, 88)
            $captionPath = New-RoundedRectanglePath -Rectangle $captionRect -Radius 22
            $captionBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(0, 137, 77))
            $whiteBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::White)
            $captionFont = [System.Drawing.Font]::new("Yu Gothic UI", 23, [System.Drawing.FontStyle]::Bold)
            $captionFormat = [System.Drawing.StringFormat]::new()
            $captionFormat.Alignment = [System.Drawing.StringAlignment]::Center
            $captionFormat.LineAlignment = [System.Drawing.StringAlignment]::Center
            $graphics.FillPath($captionBrush, $captionPath)
            $graphics.DrawString($scene.Caption, $captionFont, $whiteBrush, $captionRect, $captionFormat)

            $cursorX = [float]($uiX + ($scene.X * $scaleX))
            $cursorY = [float]($uiY + ($scene.Y * $scaleY))
            $ringPen = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(190, 0, 161, 92), 7)
            $graphics.DrawEllipse($ringPen, $cursorX - 28, $cursorY - 28, 56, 56)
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

            $outputPath = Join-Path $outputDir (("{0:D3}.png" -f ($index + 1)))
            $bitmap.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)

            $cursorFill.Dispose()
            $cursorOutline.Dispose()
            $ringPen.Dispose()
            $captionFont.Dispose()
            $captionFormat.Dispose()
            $captionBrush.Dispose()
            $whiteBrush.Dispose()
            $captionPath.Dispose()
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

Write-Output "Rendered $($scenes.Count) complete-guide frames to $outputDir"
