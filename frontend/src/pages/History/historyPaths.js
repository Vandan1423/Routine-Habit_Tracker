// Dashboard calendar: the month on show ("/today/month/2026-10") and one day of it ("/today/month/2026-10-03")
export const HISTORY_PATH = "/today/month";
export const monthPath = (month) => `${HISTORY_PATH}/${month}`;
export const dayPath = (day) => `${HISTORY_PATH}/${day}`;
