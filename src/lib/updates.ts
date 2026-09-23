import { APP_VERSION } from "./app-config";

export type AppUpdate = {
  version: string;
  date: string | null;
  items: { ja: string; en: string }[];
};

// The official date and release notes will be added after the v1.1 scope is approved.
export const appUpdates: AppUpdate[] = [
  { version: APP_VERSION, date: null, items: [] },
];

export const latestVersion = appUpdates[0].version;
export const LAST_READ_VERSION_KEY = "fc-sotoyama-last-read-version";
