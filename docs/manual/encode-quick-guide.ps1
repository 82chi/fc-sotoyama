param(
    [string]$FfmpegPath = "C:\Program Files\BlueStacks_nxt\ffmpeg.exe",
    [string]$ManualDir = $PSScriptRoot
)

Add-Type -AssemblyName System.Drawing

$frameDir = Join-Path $ManualDir "quick-frames"
$outputPath = Join-Path $ManualDir "fc-sotoyama-quick-guide.mp4"
$frameCounts = @(75, 75, 75, 75, 75, 75, 90, 90)

$arguments = @(
    "-y",
    "-hide_banner",
    "-loglevel", "warning",
    "-f", "rawvideo",
    "-pixel_format", "bgr24",
    "-video_size", "720x1280",
    "-framerate", "30",
    "-i", "pipe:0",
    "-an",
    "-c:v", "libopenh264",
    "-b:v", "1400k",
    "-maxrate", "1700k",
    "-bufsize", "2800k",
    "-pix_fmt", "yuv420p",
    "-movflags", "+faststart",
    "`"$outputPath`""
) -join " "

$startInfo = [System.Diagnostics.ProcessStartInfo]::new()
$startInfo.FileName = $FfmpegPath
$startInfo.Arguments = $arguments
$startInfo.UseShellExecute = $false
$startInfo.RedirectStandardInput = $true
$process = [System.Diagnostics.Process]::new()
$process.StartInfo = $startInfo

if (-not $process.Start()) {
    throw "ffmpeg could not be started."
}

try {
    for ($index = 0; $index -lt $frameCounts.Count; $index++) {
        $framePath = Join-Path $frameDir (("{0:D3}.png" -f ($index + 1)))
        $source = [System.Drawing.Image]::FromFile($framePath)
        try {
            $bitmap = [System.Drawing.Bitmap]::new(720, 1280, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
            $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
            try {
                $graphics.DrawImage($source, 0, 0, 720, 1280)
            }
            finally {
                $graphics.Dispose()
            }

            $rect = [System.Drawing.Rectangle]::new(0, 0, 720, 1280)
            $data = $bitmap.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
            try {
                $byteCount = [Math]::Abs($data.Stride) * $data.Height
                $bytes = [byte[]]::new($byteCount)
                [System.Runtime.InteropServices.Marshal]::Copy($data.Scan0, $bytes, 0, $byteCount)
                for ($repeat = 0; $repeat -lt $frameCounts[$index]; $repeat++) {
                    $process.StandardInput.BaseStream.Write($bytes, 0, $bytes.Length)
                }
            }
            finally {
                $bitmap.UnlockBits($data)
                $bitmap.Dispose()
            }
        }
        finally {
            $source.Dispose()
        }
    }
}
finally {
    $process.StandardInput.Close()
}

$process.WaitForExit()
if ($process.ExitCode -ne 0) {
    throw "ffmpeg failed with exit code $($process.ExitCode)."
}

$file = Get-Item -LiteralPath $outputPath
Write-Output "Created $($file.FullName) ($($file.Length) bytes)"
