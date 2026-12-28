/** Date-only deadlines remain valid through the end of their stated local calendar day. */
export function isDeadlinePassed(value: string | null | undefined, now = new Date()): boolean {
  if (!value) return false;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    const deadlineDate = new Date(year, month - 1, day);
    if (deadlineDate.getFullYear() !== year || deadlineDate.getMonth() !== month - 1 || deadlineDate.getDate() !== day) return false;
    const today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
    return value < today;
  }
  const deadline = new Date(value).getTime();
  return Number.isFinite(deadline) && deadline < now.getTime();
}

/** PostgREST OR filter that keeps undated opportunities but excludes deadlines already passed. */
export function activeOpportunityDeadlineFilter(now = new Date()): string {
  return `(application_deadline.is.null,application_deadline.gte.${now.toISOString()})`;
}
