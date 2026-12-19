import { describe, expect, it } from "vitest";
import { isBlockedIp, validateUrlSyntaxForSsrf } from "./ssrfGuard";

describe("ssrfGuard", () => {
  it("blocks private, loopback, link-local, and metadata IPv4 addresses", () => {
    expect(isBlockedIp("127.0.0.1")).toBe(true);
    expect(isBlockedIp("127.255.255.1")).toBe(true);
    expect(isBlockedIp("10.0.0.1")).toBe(true);
    expect(isBlockedIp("172.16.0.5")).toBe(true);
    expect(isBlockedIp("172.31.255.255")).toBe(true);
    expect(isBlockedIp("192.168.1.10")).toBe(true);
    expect(isBlockedIp("169.254.169.254")).toBe(true);
    expect(isBlockedIp("0.0.0.0")).toBe(true);
    expect(isBlockedIp("100.64.0.1")).toBe(true);
  });

  it("blocks loopback, local, and IPv4-mapped IPv6 addresses", () => {
    expect(isBlockedIp("::1")).toBe(true);
    expect(isBlockedIp("fc00::1")).toBe(true);
    expect(isBlockedIp("fd12::1")).toBe(true);
    expect(isBlockedIp("fe80::1")).toBe(true);
    expect(isBlockedIp("::ffff:127.0.0.1")).toBe(true);
    expect(isBlockedIp("::ffff:192.168.0.1")).toBe(true);
  });

  it("allows public IPv4 addresses including documentation test IP", () => {
    expect(isBlockedIp("93.184.216.34")).toBe(false);
    expect(isBlockedIp("198.51.100.10")).toBe(false);
  });

  it("blocks localhost, internal hostnames, and non-HTTP URLs", () => {
    expect(validateUrlSyntaxForSsrf(new URL("http://localhost:3000")).allowed).toBe(false);
    expect(validateUrlSyntaxForSsrf(new URL("http://127.0.0.1")).allowed).toBe(false);
    expect(validateUrlSyntaxForSsrf(new URL("http://metadata.google.internal")).allowed).toBe(false);
    expect(validateUrlSyntaxForSsrf(new URL("http://app.local")).allowed).toBe(false);
    expect(validateUrlSyntaxForSsrf(new URL("javascript:alert(1)")).allowed).toBe(false);
  });

  it("allows safe public HTTP/HTTPS URLs", () => {
    expect(validateUrlSyntaxForSsrf(new URL("https://example.com")).allowed).toBe(true);
    expect(validateUrlSyntaxForSsrf(new URL("http://198.51.100.10/login-bank")).allowed).toBe(true);
  });
});
