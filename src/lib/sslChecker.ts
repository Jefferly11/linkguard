import net from "node:net";
import tls from "node:tls";
import type { ScanIndicator, SslInfo } from "@/types/scan";

const DEFAULT_SSL_TIMEOUT_MS = 5000;

export interface SslCheckResult {
  ssl: SslInfo;
  indicators: ScanIndicator[];
}

function formatIssuer(issuer: tls.PeerCertificate["issuer"] | undefined): string | undefined {
  if (!issuer) return undefined;
  const org = issuer.O;
  const cn = issuer.CN;
  if (typeof org === "string" && org.trim()) return org.trim();
  if (typeof cn === "string" && cn.trim()) return cn.trim();
  return undefined;
}

export async function checkSslCertificate(url: URL): Promise<SslCheckResult> {
  const indicators: ScanIndicator[] = [];

  if (url.protocol !== "https:") {
    indicators.push({
      id: "no-https",
      category: "transport",
      title: "Koneksi tidak terenkripsi (HTTP)",
      status: "danger",
      scoreDelta: 25,
      summary:
        "Tautan memakai HTTP biasa tanpa sertifikat SSL/TLS sehingga data rentan disadap.",
      detail: "Jangan pernah memasukkan kata sandi, OTP, atau data pembayaran pada halaman HTTP.",
    });
    return {
      ssl: {
        isHttps: false,
        valid: false,
        error: "Tautan menggunakan protokol HTTP tanpa enkripsi TLS.",
      },
      indicators,
    };
  }

  const host = url.hostname.replace(/^\[|\]$/g, "");
  const port = url.port ? Number.parseInt(url.port, 10) : 443;
  const isIp = net.isIP(host) !== 0;

  const sslInfo = await new Promise<SslInfo>((resolve) => {
    let settled = false;
    const finish = (info: SslInfo) => {
      if (!settled) {
        settled = true;
        resolve(info);
      }
    };

    const socket = tls.connect(
      {
        host,
        port,
        servername: isIp ? undefined : host,
        rejectUnauthorized: false,
        timeout: DEFAULT_SSL_TIMEOUT_MS,
      },
      () => {
        try {
          const cert = socket.getPeerCertificate();
          const authorized = socket.authorized;
          const authError = socket.authorizationError;

          if (!cert || Object.keys(cert).length === 0) {
            socket.destroy();
            finish({
              isHttps: true,
              valid: false,
              error: "Server tidak mengirimkan sertifikat SSL.",
            });
            return;
          }

          const validToDate = cert.valid_to ? new Date(cert.valid_to) : null;
          const validFromDate = cert.valid_from ? new Date(cert.valid_from) : null;
          const daysRemaining =
            validToDate && !Number.isNaN(validToDate.getTime())
              ? Math.floor((validToDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
              : undefined;

          const issuer = formatIssuer(cert.issuer);
          const subject =
            typeof cert.subject?.CN === "string" ? cert.subject.CN : undefined;

          socket.end();
          finish({
            isHttps: true,
            valid: authorized && (daysRemaining === undefined || daysRemaining >= 0),
            issuer,
            subject,
            validFrom: validFromDate ? validFromDate.toISOString() : undefined,
            validTo: validToDate ? validToDate.toISOString() : undefined,
            daysRemaining,
            error: authorized ? undefined : String(authError ?? "Sertifikat tidak tepercaya"),
          });
        } catch {
          socket.destroy();
          finish({
            isHttps: true,
            valid: false,
            error: "Gagal membaca rincian sertifikat SSL.",
          });
        }
      }
    );

    socket.setTimeout(DEFAULT_SSL_TIMEOUT_MS, () => {
      socket.destroy();
      finish({
        isHttps: true,
        valid: false,
        error: "Pemeriksaan sertifikat SSL melewati batas waktu 5 detik.",
      });
    });

    socket.on("error", () => {
      socket.destroy();
      finish({
        isHttps: true,
        valid: false,
        error: "Koneksi TLS ke server gagal dibangun.",
      });
    });
  });

  if (sslInfo.valid) {
    if (sslInfo.daysRemaining !== undefined && sslInfo.daysRemaining <= 14) {
      indicators.push({
        id: "ssl-expiring",
        category: "transport",
        title: "Sertifikat SSL akan segera kedaluwarsa",
        status: "warning",
        scoreDelta: 10,
        summary: `Sertifikat berlaku ${sslInfo.daysRemaining} hari lagi.`,
        detail: sslInfo.issuer ? `Penerbit: ${sslInfo.issuer}` : undefined,
      });
    } else {
      indicators.push({
        id: "ssl-valid",
        category: "transport",
        title: "Sertifikat SSL/TLS valid",
        status: "pass",
        scoreDelta: 0,
        summary: sslInfo.issuer
          ? `Koneksi terenkripsi HTTPS dengan sertifikat dari ${sslInfo.issuer}.`
          : "Koneksi terenkripsi HTTPS dengan sertifikat tepercaya.",
        detail:
          sslInfo.daysRemaining !== undefined
            ? `Sisa masa berlaku: ${sslInfo.daysRemaining} hari.`
            : undefined,
      });
    }
  } else if (sslInfo.error?.includes("gagal dibangun") || sslInfo.error?.includes("batas waktu")) {
    indicators.push({
      id: "ssl-unverified",
      category: "transport",
      title: "Status sertifikat SSL tidak dapat diverifikasi",
      status: "info",
      scoreDelta: 5,
      summary: sslInfo.error,
      detail: "Server mungkin tidak aktif atau memblokir koneksi TLS langsung.",
    });
  } else {
    indicators.push({
      id: "ssl-invalid",
      category: "transport",
      title: "Sertifikat SSL tidak valid atau tidak tepercaya",
      status: "danger",
      scoreDelta: 25,
      summary: sslInfo.error ?? "Validasi sertifikat TLS gagal.",
      detail: "Situs phishing atau salah konfigurasi sering memakai sertifikat kedaluwarsa atau self-signed.",
    });
  }

  return { ssl: sslInfo, indicators };
}
