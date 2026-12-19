import assert from "node:assert/strict";
import { isPublicIp, validateOutboundUrl, validateResolvedAddresses } from "../helpers/safeServerFetch";

const publicAddresses = [
  "8.8.8.8",
  "1.1.1.1",
  "9.9.9.9",
  "2606:4700:4700::1111",
  "2001:4860:4860::8888",
];
const blockedAddresses = [
  "0.0.0.0",
  "10.0.0.1",
  "100.64.0.1",
  "127.0.0.1",
  "169.254.169.254",
  "168.63.129.16",
  "172.16.0.1",
  "192.0.2.1",
  "192.168.1.1",
  "198.51.100.1",
  "203.0.113.1",
  "224.0.0.1",
  "255.255.255.255",
  "::",
  "::1",
  "::ffff:127.0.0.1",
  "2001:db8::1",
  "64:ff9b::a9fe:a9fe",
  "64:ff9b:1::a9fe:a9fe",
  "fc00::1",
  "fe80::1",
  "ff02::1",
];

for (const address of publicAddresses) {
  assert.equal(isPublicIp(address), true, `Expected public address to be allowed: ${address}`);
}
for (const address of blockedAddresses) {
  assert.equal(isPublicIp(address), false, `Expected non-public address to be blocked: ${address}`);
}

assert.deepEqual(validateResolvedAddresses([{ address: "8.8.8.8", family: 4 }, { address: "2606:4700:4700::1111", family: 6 }])[0].address, "8.8.8.8");
assert.equal(validateOutboundUrl(new URL("https://example.com/feed.xml")), "example.com");
assert.throws(() => validateOutboundUrl(new URL("http://example.com/feed.xml")), /public HTTPS/);
assert.throws(() => validateOutboundUrl(new URL("https://127.0.0.1/feed.xml")), /named public host/);
assert.throws(() => validateOutboundUrl(new URL("https://localhost/feed.xml")), /named public host/);
assert.throws(() => validateOutboundUrl(new URL("https://example.com:8443/feed.xml")), /standard port/);
assert.throws(() => validateOutboundUrl(new URL("https://metadata.google.internal/feed.xml")), /Private and local hostnames/);
assert.throws(() => validateOutboundUrl(new URL("https://user:pass@example.com/feed.xml")), /public HTTPS/);
assert.throws(() => validateResolvedAddresses([
  { address: "8.8.8.8", family: 4 },
  { address: "127.0.0.1", family: 4 },
]), /non-public IP address/);

process.stdout.write(`Network address checks passed (${publicAddresses.length} public, ${blockedAddresses.length} blocked).\n`);
