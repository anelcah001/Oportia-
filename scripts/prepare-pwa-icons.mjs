import { readFileSync, writeFileSync } from "node:fs";

const icons = [
  ["icon-192.png", "icon-192.png.b64", 192],
  ["icon-512.png", "icon-512.png.b64", 512],
  ["icon-512-maskable.png", "icon-512-maskable.png.b64", 512],
];

for (const [outputName, sourceName, expectedSize] of icons) {
  const encoded = readFileSync(new URL(`../assets/pwa/${sourceName}`, import.meta.url), "utf8").trim();
  const png = Buffer.from(encoded, "base64");
  if (png.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") {
    throw new Error(`${sourceName} is not a valid PNG payload.`);
  }
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  if (width !== expectedSize || height !== expectedSize) {
    throw new Error(`${sourceName} must be ${expectedSize}x${expectedSize}; received ${width}x${height}.`);
  }
  writeFileSync(new URL(`../public/${outputName}`, import.meta.url), png);
  console.log(`Prepared public/${outputName} (${width}x${height}).`);
}
