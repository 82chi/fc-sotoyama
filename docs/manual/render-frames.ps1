Add-Type -AssemblyName System.Drawing

$slides = @(
  @('01-home.png', 'FC SOTOYAMA 出欠管理アプリ', 'LINEからURLを開くだけで使えます', -1, -1),
  @('02-home-event.png', '予定の日時・会場・出欠人数を確認', '「出欠を回答する」からすぐに回答できます', 260, 532),
  @('03-response.png', '初回だけ、自分の名前を選択します', 'この端末で回答するメンバーを選びます', 260, 228),
  @('04-response-choice.png', '参加・未定・不参加から選択', 'コメントも必要に応じて入力できます', 260, 333),
  @('05-detail.png', 'イベント詳細で日時・会場・備考を確認', '出欠を回答・編集できます', 260, 397),
  @('06-accordion.png', '参加者・未定・不参加を確認', '見出しをタップして開閉できます', 260, 590),
  @('07-response-edit.png', '回答はいつでも編集できます', '変更後に保存すれば最新の回答に更新されます', 260, 333),
  @('08-new-event.png', '予定はメンバー全員が作成できます', '日付・時刻・会場・URL・備考を入力します', 260, 698),
  @('09-home-created.png', '作成するとホームに表示されます', '予定は日時順に並びます', -1, -1),
  @('10-players.png', '登録メンバーと背番号を確認できます', '背番号がないメンバーは「-」と表示されます', -1, -1),
  @('11-settings.png', '端末ごとに表示設定を変更できます', '名前・日本語 / English・Light / Dark を設定できます', 260, 345),
  @('12-home-end.png', 'URLをLINEから開くだけで利用できます', '回答はいつでも変更できます', -1, -1)
)

$root = Split-Path -Parent $PSScriptRoot
$sourceRoot = Join-Path $PSScriptRoot 'source'
$frameRoot = Join-Path $PSScriptRoot 'frames'
$font = New-Object System.Drawing.Font('Yu Gothic UI', 20, [System.Drawing.FontStyle]::Bold)
$subFont = New-Object System.Drawing.Font('Yu Gothic UI', 13, [System.Drawing.FontStyle]::Regular)
$white = [System.Drawing.Brushes]::White
$sub = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(196, 234, 248, 240))
$captionBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(7, 62, 40))
$tapPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(7, 145, 78), 4)
$tapFill = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(120, 255, 255, 255))

for ($index = 0; $index -lt $slides.Count; $index++) {
  $slide = $slides[$index]
  $input = Join-Path $sourceRoot $slide[0]
  $source = [System.Drawing.Image]::FromFile($input)
  $canvas = New-Object System.Drawing.Bitmap(520, 796)
  $graphics = [System.Drawing.Graphics]::FromImage($canvas)
  $graphics.Clear([System.Drawing.Color]::FromArgb(247, 249, 251))
  $x = [int](($source.Width - 520) / 2)
  $graphics.DrawImage($source, (New-Object System.Drawing.Rectangle(0, 0, 520, 712)), (New-Object System.Drawing.Rectangle($x, 0, 520, 712)), [System.Drawing.GraphicsUnit]::Pixel)
  if ([int]$slide[3] -ge 0) {
    $graphics.FillEllipse($tapFill, [int]$slide[3] - 21, [int]$slide[4] - 21, 42, 42)
    $graphics.DrawEllipse($tapPen, [int]$slide[3] - 21, [int]$slide[4] - 21, 42, 42)
  }
  $graphics.FillRectangle($captionBrush, 0, 712, 520, 84)
  $graphics.DrawString($slide[1], $font, $white, 18, 726)
  $graphics.DrawString($slide[2], $subFont, $sub, 19, 757)
  $output = Join-Path $frameRoot ('{0:D3}.png' -f ($index + 1))
  $canvas.Save($output, [System.Drawing.Imaging.ImageFormat]::Png)
  $graphics.Dispose(); $canvas.Dispose(); $source.Dispose()
}

$font.Dispose(); $subFont.Dispose(); $sub.Dispose(); $captionBrush.Dispose(); $tapPen.Dispose(); $tapFill.Dispose()
