/** Format date-only database values as calendar dates without UTC timezone drift. */
export function formatDisplayDate(value: string | null | undefined, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }, locale = "en"): string {
  if (!value) return "";
  const match = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(value);
  let date: Date;
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return "";
  } else {
    date = new Date(value);
  }
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(locale, options);
}
