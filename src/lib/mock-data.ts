import { Event, Member, Response } from "./types";

const roster: [number | null, string][] = [[4,"ともくん"],[5,"刈谷くん"],[7,"ソウタ"],[8,"お父さん"],[9,"村田"],[10,"サクト"],[11,"小澤くん"],[13,"スーくん"],[14,"ソウゴさん"],[17,"しゅんくん"],[18,"イブキくん"],[19,"なっきくん"],[21,"ナカムー"],[24,"ハランくん"],[29,"ちーちゃん"],[33,"狩野くん"],[55,"しょうたろう"],[67,"たいし"],[82,"ゆういち"],[86,"コウキ"],[88,"リク"],[91,"キュウちゃん"],[99,"アリアリ"],[null,"だいき"]];
export const members: Member[] = roster.map(([number, name], i) => ({ id: `m${i + 1}`, name, number, active: true }));
export const seedEvents: Event[] = [
  { id: "e1", date: "2026-09-19", time: "19:00", venue: "J-GREEN堺", venueUrl: "https://jgreen-sakai.jp/", notes: "人工芝Aコート。開始10分前までに集合してください。" },
  { id: "e2", date: "2026-09-26", time: "18:00", venue: "長居球技場", venueUrl: "https://www.nagai-park.jp/", notes: "白ユニフォームを持参。" },
  { id: "e3", date: "2026-08-22", time: "19:00", venue: "J-GREEN堺", venueUrl: "https://jgreen-sakai.jp/", notes: "練習試合" }
];
export const seedResponses: Response[] = [
  {eventId:"e1",memberId:"m1",status:"join",updatedAt:"2026-09-12T10:00:00"},{eventId:"e1",memberId:"m2",status:"join",updatedAt:"2026-09-11T10:00:00"},{eventId:"e1",memberId:"m3",status:"join",updatedAt:"2026-09-12T09:00:00"},{eventId:"e1",memberId:"m4",status:"join",updatedAt:"2026-09-12T11:00:00"},{eventId:"e1",memberId:"m7",status:"join",updatedAt:"2026-09-12T11:00:00"},{eventId:"e1",memberId:"m10",status:"pending",updatedAt:"2026-09-12T11:00:00"},{eventId:"e1",memberId:"m11",status:"pending",updatedAt:"2026-09-12T11:00:00"},{eventId:"e1",memberId:"m12",status:"pending",updatedAt:"2026-09-12T11:00:00"},{eventId:"e1",memberId:"m15",status:"absent",updatedAt:"2026-09-12T11:00:00"},
  {eventId:"e2",memberId:"m5",status:"join",updatedAt:"2026-09-11T11:00:00"},{eventId:"e2",memberId:"m6",status:"join",updatedAt:"2026-09-11T11:00:00"},{eventId:"e2",memberId:"m8",status:"pending",updatedAt:"2026-09-11T11:00:00"},
  {eventId:"e3",memberId:"m1",status:"join",updatedAt:"2026-08-10T11:00:00"},{eventId:"e3",memberId:"m3",status:"join",updatedAt:"2026-08-10T11:00:00"}
];
