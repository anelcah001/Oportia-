/** Validate URLs before Oportia's server-side discovery fetches or stores them. */
export function safePublicHttpsUrl(value: string): URL | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (url.protocol !== "https:" || !host || url.username || url.password || url.port) return null;
    if (host === "localhost" || [".localhost", ".local", ".internal", ".test", ".invalid", ".example", ".lan", ".home", ".arpa", ".corp"].some(suffix => host.endsWith(suffix))) return null;
    // Discovery only needs named public hosts. Reject IP literals to avoid local/private targets.
    if (host.startsWith("[") || /^[\d.]+$/.test(host) || !host.includes(".")) return null;
    return url;
  } catch {
    return null;
  }
}
