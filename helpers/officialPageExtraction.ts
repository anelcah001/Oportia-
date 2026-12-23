export function isJavaScriptApplicationShell(html: string): boolean {
  const hasEmptyAppRoot = /<app-root\b[^>]*>\s*<\/app-root>/i.test(html);
  const hasServerRenderedContent = /<(?:h1|article|section)\b/i.test(html);
  return hasEmptyAppRoot && !hasServerRenderedContent;
}
