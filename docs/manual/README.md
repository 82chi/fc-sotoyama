# FC SOTOYAMA 操作マニュアル素材

`frames/` は縦型（520 × 796px）の操作ガイドフレームです。アプリはスマートフォン幅のレイアウトで表示しており、各フレームを6秒ずつ並べると72秒の操作ガイドになります。配信時に幅390pxへ縮小しても問題ありません。

この環境にはMP4エンコーダー（ffmpeg）がないため、連番フレームとして出力しています。ffmpegが使える環境では、次でMP4にできます。

```powershell
ffmpeg -framerate 1/6 -i frames/%03d.png -vf scale=390:-2 -c:v libx264 -pix_fmt yuv420p -r 30 fc-sotoyama-operation-guide.mp4
```

動画内の画面はローカルのFC SOTOYAMAアプリをスマートフォン幅でキャプチャし、テロップとタップ位置のガイドだけを重ねています。`fc-sotoyama-operation-guide.html` を開くと、完成フレームを6秒ごとに自動再生できます。

収録順：ホーム、予定カード、出欠回答（名前選択）、回答種別、イベント詳細、参加者Accordion、回答編集、予定作成、作成後ホーム、選手一覧、設定、エンディング。
