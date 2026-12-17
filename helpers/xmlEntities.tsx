/** Decode common RSS/Atom entities; malformed numeric entities must not abort an entire feed import. */
function decodeCodePoint(raw: string, radix: number): string {
  const point = Number.parseInt(raw, radix);
  if (!Number.isInteger(point) || point < 0 || point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff)) return "\ufffd";
  return String.fromCodePoint(point);
}
export function decodeXmlEntities(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, raw: string) => decodeCodePoint(raw, 10))
    .replace(/&#x([\da-f]+);/gi, (_, raw: string) => decodeCodePoint(raw, 16))
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}
