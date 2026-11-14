type LocalizedText = { ja: string; en: string };

export type AppUpdate = {
  id: string;
  version: string;
  date: string | null;
  title: LocalizedText;
  summary: LocalizedText;
  sections: { title: LocalizedText; body: LocalizedText }[];
};

export const appUpdates: AppUpdate[] = [
  {
    id: "v1.4-guest-attendance",
    version: "v1.4",
    date: "2026-11-14",
    title: {
      ja: "ゲストの出欠回答に対応しました",
      en: "Guest attendance is now supported",
    },
    summary: {
      ja: "• チームメンバー以外も、名前を入力して出欠回答できるようになりました。\n• 参加・未定・不参加を選択できます。\n• ゲスト回答の編集・取り消し・復元に対応しました。\n• 同名ゲストを区別して管理できます。\n• ホーム・予定詳細・共有文の参加人数にゲストを反映します。",
      en: "• Guests can enter their name to respond to an event.\n• They can choose Going, Maybe, or Not Going.\n• Guest responses can be edited, canceled, and restored.\n• Guests with the same name can be distinguished.\n• Guest attendance is included in the counts on Home, in event details, and in shared event messages.",
    },
    sections: [],
  },
  {
    id: "v1.3-ui",
    version: "v1.3",
    date: "2026-11-12",
    title: {
      ja: "操作性を改善しました",
      en: "Usability improvements",
    },
    summary: {
      ja: "ホーム画面の予定表示を見やすく調整しました。\n\n• 開催までの残り時間の表示を改善\n• 不要な更新ボタンを削除\n• 参加者の並び替えを「背番号順／名前順」の2種類に整理",
      en: "Events on the home screen are now easier to read.\n\n• Made event countdowns clearer\n• Removed the unnecessary refresh button\n• Simplified attendee sorting to two options: jersey number or name",
    },
    sections: [],
  },
  {
    id: "v1.2-loading-ui",
    version: "v1.2",
    date: "2026-10-23",
    title: {
      ja: "読み込み中の表示を改善しました",
      en: "Improved the loading display",
    },
    summary: {
      ja: "予定の読み込み中に専用アニメーションを表示するようになりました。\n予定がない場合との違いが分かりやすくなりました。",
      en: "A dedicated animation now appears while events are loading.\nIt is now easier to distinguish loading from having no events.",
    },
    sections: [],
  },
  {
    id: "v1.1-release",
    version: "v1.1",
    date: "2026-09-23",
    title: {
      ja: "FC SOTOYAMAがより使いやすくなりました！",
      en: "FC SOTOYAMA is now easier to use!",
    },
    summary: {
      ja: "今回のアップデートでは、予定作成や出欠回答を改善し、新しいお知らせ機能を追加しました。",
      en: "This update improves event creation and attendance responses, and adds a new updates feature.",
    },
    sections: [
      {
        title: { ja: "予定作成がもっと簡単に", en: "Easier event creation" },
        body: {
          ja: "4つの定番会場を選ぶだけで、会場名とURLを自動入力できます。その他の会場は自由入力・履歴選択に対応しました。",
          en: "Choose one of four frequently used venues to fill in its name and URL automatically. Other venues support manual entry and selection from your history.",
        },
      },
      {
        title: { ja: "出欠回答を改善", en: "Improved attendance responses" },
        body: {
          ja: "回答画面に予定情報を追加しました。別メンバーで回答する際の確認と、初回の端末名保存も改善しました。",
          en: "Event details now appear on the response screen. We also improved confirmation when responding for another player and saving your player name on first use.",
        },
      },
      {
        title: { ja: "予定の共有を改善", en: "Improved event sharing" },
        body: {
          ja: "LINE用共有文のリンクをホーム画面に統一しました。予定情報も従来どおりコピーできます。",
          en: "Links in LINE share text now consistently open the Home screen, while the event details can still be copied as before.",
        },
      },
      {
        title: { ja: "画面の操作性を改善", en: "Improved usability" },
        body: {
          ja: "予定カードのタップ範囲、詳細画面のボタンと表示速度を改善しました。",
          en: "We expanded the tappable area of event cards and improved the buttons and loading speed on the event details screen.",
        },
      },
      {
        title: { ja: "お知らせ機能を追加", en: "Added updates" },
        body: {
          ja: "設定画面から更新内容を確認できます。未読のお知らせには赤丸が表示されます。",
          en: "You can now view update details from Settings. A red dot appears when a new update is unread.",
        },
      },
    ],
  },
];

export const latestUpdateId = appUpdates[0].id;
export const LAST_READ_VERSION_KEY = "fc-sotoyama-last-read-version";
