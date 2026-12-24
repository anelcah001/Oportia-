import test from "node:test";
import assert from "node:assert/strict";
import { isPublicIp, validateOutboundUrl, validateResolvedAddresses } from "../helpers/safeServerFetch.ts";

test("public IPv4 and IPv6 addresses are accepted", () => {
  for (const ip of ["8.8.8.8","1.1.1.1","9.9.9.9","2606:4700:4700::1111","2001:4860:4860::8888"]) assert.equal(isPublicIp(ip), true, ip);
});
test("private, loopback, link-local, reserved and metadata addresses are rejected", () => {
  for (const ip of ["0.0.0.0","10.0.0.1","100.64.0.1","127.0.0.1","169.254.169.254","168.63.129.16","172.16.0.1","192.0.2.1","192.168.1.1","198.51.100.1","203.0.113.1","224.0.0.1","255.255.255.255","::","::1","::ffff:127.0.0.1","2001:db8::1","64:ff9b::a9fe:a9fe","64:ff9b:1::a9fe:a9fe","fc00::1","fe80::1","ff02::1"]) assert.equal(isPublicIp(ip), false, ip);
});
test("mixed public and private DNS answers fail closed", () => {
  assert.throws(() => validateResolvedAddresses([{address:"8.8.8.8",family:4},{address:"127.0.0.1",family:4}]), /non-public IP/);
  assert.deepEqual(validateResolvedAddresses([{address:"2606:4700:4700::1111",family:6},{address:"8.8.8.8",family:4}])[0], {address:"8.8.8.8",family:4});
});
test("outbound URLs require named public HTTPS on port 443", () => {
  assert.equal(validateOutboundUrl(new URL("https://example.org/feed")), "example.org");
  for (const url of ["http://example.org","https://127.0.0.1","https://localhost","https://metadata.google.internal","https://example.org:8443","https://user:pass@example.org"]) assert.throws(() => validateOutboundUrl(new URL(url)));
});
