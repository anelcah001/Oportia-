/** Treat a deadline as expired only after its calendar day has ended (UTC). */
export function isPastDeadlineDay(value: string | null | undefined, now = new Date()): boolean {
  if (!value) return false;
  const deadline = new Date(value);
  if (Number.isNaN(deadline.getTime())) return false;
  const deadlineDay = Date.UTC(deadline.getUTCFullYear(), deadline.getUTCMonth(), deadline.getUTCDate());
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return deadlineDay < today;
}
