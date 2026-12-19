import { describe, expect, it } from "vitest";
import { calculateRiskScore } from "./scoring";
import { analyzeUrlHeuristics, extractUrlAnatomy } from "./urlHeuristics";

describe("urlHeuristics and scoring", () => {
  it("keeps a clean URL at low risk", () => {
    const url = new URL("https://example.com");
    const indicators = analyzeUrlHeuristics(url);
    const assessment = calculateRiskScore(indicators);

    expect(assessment.level).toBe("safe");
    expect(assessment.label).toBe("Aman");
    expect(assessment.score).toBe(0);
  });

  it("flags direct IP phishing URL with sensitive keywords", () => {
    const url = new URL("http://198.51.100.10/login-bank");
    const indicators = analyzeUrlHeuristics(url);
    const ids = indicators.map((i) => i.id);

    expect(ids).toContain("direct-ip");
    expect(ids).toContain("sensitive-keywords");

    const assessment = calculateRiskScore(indicators);
    expect(assessment.score).toBeGreaterThanOrEqual(45);
  });

  it("flags hyphenated brand typosquatting", () => {
    const url = new URL("https://b-c-a-klik-verifikasi.example");
    const indicators = analyzeUrlHeuristics(url);
    const ids = indicators.map((i) => i.id);

    expect(ids).toContain("typosquatting");
    expect(ids).toContain("many-hyphens");
    expect(ids).toContain("sensitive-keywords");

    const assessment = calculateRiskScore(indicators);
    expect(assessment.level).toBe("danger");
    expect(assessment.label).toBe("Berbahaya");
  });

  it("flags punycode and embedded credentials", () => {
    const url = new URL("https://user:pass@xn--bc-hia.example/login");
    const indicators = analyzeUrlHeuristics(url);
    const ids = indicators.map((i) => i.id);

    expect(ids).toContain("punycode");
    expect(ids).toContain("embedded-auth");
  });

  it("splits Indonesian multi-part TLD correctly in anatomy", () => {
    const anatomy = extractUrlAnatomy(new URL("https://promo.toko.bca.co.id/masuk"));
    expect(anatomy.subdomain).toBe("promo.toko");
    expect(anatomy.domain).toBe("bca.co.id");
    expect(anatomy.scheme).toBe("https");
  });

  it("flags Indonesian APK phishing and double-extension downloads as danger", () => {
    const apkUrl = new URL(
      "https://undangan-pernikahan-resmi.example/Undangan_Budi_Siti.apk"
    );
    const apkIndicators = analyzeUrlHeuristics(apkUrl);
    expect(apkIndicators.map((i) => i.id)).toContain("risky-download-apk");
    expect(calculateRiskScore(apkIndicators).label).toBe("Berbahaya");

    const doubleExtUrl = new URL(
      "https://cek-resi-jne-paket.example/Lihat_Foto_Paket.pdf.apk"
    );
    const doubleIndicators = analyzeUrlHeuristics(doubleExtUrl);
    expect(doubleIndicators.map((i) => i.id)).toContain("double-extension");
    expect(doubleIndicators.map((i) => i.id)).toContain("risky-download-apk");
    expect(doubleIndicators.map((i) => i.id)).toContain("typosquatting");
    expect(calculateRiskScore(doubleIndicators).score).toBe(100);

    const scrUrl = new URL("https://file-dokumen.example/surat.pdf.scr");
    const scrIndicators = analyzeUrlHeuristics(scrUrl);
    expect(scrIndicators.map((i) => i.id)).toContain("double-extension");
    expect(scrIndicators.map((i) => i.id)).toContain("risky-download-exec");
    expect(calculateRiskScore(scrIndicators).label).toBe("Berbahaya");
  });
});
