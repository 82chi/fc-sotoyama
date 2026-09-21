export type DateParts = { year: number; month: number; day: number; value: string };

export function parseDateOnly(value: unknown): DateParts | null {
  let year: number; let month: number; let day: number;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    // PostgreSQL DATE may be deserialized as a Date at midnight in the
    // connection's timezone. Recover its calendar value in the app's
    // canonical timezone instead of reading UTC fields directly.
    const fields = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(value);
    const values = Object.fromEntries(fields.filter(field => field.type !== "literal").map(field => [field.type, field.value]));
    year = Number(values.year); month = Number(values.month); day = Number(values.day);
  }
  else if (typeof value === "string") { const match=/^(\d{4})-(\d{2})-(\d{2})/.exec(value); if(!match)return null; year=Number(match[1]); month=Number(match[2]); day=Number(match[3]); }
  else return null;
  const check=new Date(Date.UTC(year,month-1,day)); if(check.getUTCFullYear()!==year||check.getUTCMonth()+1!==month||check.getUTCDate()!==day)return null;
  return {year,month,day,value:`${year.toString().padStart(4,"0")}-${month.toString().padStart(2,"0")}-${day.toString().padStart(2,"0")}`};
}

export function parseTimeOnly(value: unknown): string | null {
  if(value instanceof Date && !Number.isNaN(value.getTime()))return `${value.getUTCHours().toString().padStart(2,"0")}:${value.getUTCMinutes().toString().padStart(2,"0")}`;
  if(typeof value!=="string")return null;
  const match=/(?:T|^)([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?/.exec(value); return match?`${match[1]}:${match[2]}`:null;
}

export function tokyoNowParts(now=new Date()) { const fields=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}).formatToParts(now); return Object.fromEntries(fields.filter(field=>field.type!=="literal").map(field=>[field.type,field.value])); }

export function isPastDate(dateValue: unknown, now=new Date()) {
  const date=parseDateOnly(dateValue);
  if(!date)return false;
  const current=tokyoNowParts(now);
  return date.value<`${current.year}-${current.month}-${current.day}`;
}
