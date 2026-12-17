/** Date-only deadlines remain valid through the end of their stated local calendar day. */
export function isDeadlinePassed(value: string | null | undefined, now = new Date()): boolean {
  if (!value) return false;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return value < today;
  }
  const deadline = new Date(value).getTime();
  return Number.isFinite(deadline) && deadline < now.getTime();
}
