import { describe, expect, it } from "vitest";
import { normalizeAndValidateUrl } from "./validators";

describe("normalizeAndValidateUrl", () => {
  it("accepts a standard https URL", () => {
    const res = normalizeAndValidateUrl("https://example.com");
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.normalizedUrl).toBe("https://example.com/");
      expect(res.addedScheme).toBe(false);
    }
  });

  it("prepends https:// when scheme is omitted", () => {
    const res = normalizeAndValidateUrl("example.com/login");
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.normalizedUrl).toBe("https://example.com/login");
      expect(res.addedScheme).toBe(true);
    }
  });

  it("rejects empty input, plain words, and whitespace", () => {
    expect(normalizeAndValidateUrl("").ok).toBe(false);
    expect(normalizeAndValidateUrl("bukan-url").ok).toBe(false);
    expect(normalizeAndValidateUrl("https://exa mple.com").ok).toBe(false);
  });

  it("rejects dangerous non-HTTP schemes", () => {
    expect(normalizeAndValidateUrl("javascript:alert(1)").ok).toBe(false);
    expect(normalizeAndValidateUrl("data:text/html,<h1>x</h1>").ok).toBe(false);
    expect(normalizeAndValidateUrl("file:///etc/passwd").ok).toBe(false);
    expect(normalizeAndValidateUrl("ftp://example.com/file").ok).toBe(false);
  });

  it("rejects overly long URLs", () => {
    const longUrl = `https://example.com/${"a".repeat(2050)}`;
    expect(normalizeAndValidateUrl(longUrl).ok).toBe(false);
  });
});
