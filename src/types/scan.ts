export type RiskLevel = "safe" | "warning" | "danger";

export type RiskLabel = "Aman" | "Waspada" | "Berbahaya";

export type IndicatorStatus = "pass" | "warning" | "danger" | "info";

export type IndicatorCategory =
  | "structure"
  | "domain"
  | "transport"
  | "redirect"
  | "reputation";

export interface ScanIndicator {
  id: string;
  category: IndicatorCategory;
  title: string;
  status: IndicatorStatus;
  scoreDelta: number;
  summary: string;
  detail?: string;
}

export interface RedirectHop {
  step: number;
  url: string;
  hostname: string;
  protocol: string;
  statusCode: number | null;
  latencyMs: number;
  location?: string;
  note?: string;
}

export interface SslInfo {
  isHttps: boolean;
  valid: boolean;
  issuer?: string;
  subject?: string;
  validFrom?: string;
  validTo?: string;
  daysRemaining?: number;
  error?: string;
}

export interface ReputationInfo {
  mode: "heuristic" | "api_active";
  checkedProviders: string[];
  flagged: boolean;
  findings: string[];
}

export interface ScanModeStatus {
  mode: "heuristic" | "api_active";
  providers: string[];
}

export interface UrlAnatomy {
  scheme: string;
  usernamePresent: boolean;
  subdomain: string;
  domain: string;
  port: string;
  path: string;
  queryPresent: boolean;
}

export interface ScanResult {
  id: string;
  inputUrl: string;
  normalizedUrl: string;
  finalUrl: string;
  hostname: string;
  anatomy: UrlAnatomy;
  score: number;
  level: RiskLevel;
  label: RiskLabel;
  summary: string;
  indicators: ScanIndicator[];
  redirectChain: RedirectHop[];
  redirectError?: string;
  ssl: SslInfo;
  reputation: ReputationInfo;
  scanDurationMs: number;
  scannedAt: string;
}

export type ScanErrorCode = "INVALID_URL" | "BLOCKED_SSRF" | "SERVER_ERROR";

export interface ScanErrorResponse {
  error: string;
  code: ScanErrorCode;
}

export interface HistoryItem {
  id: string;
  inputUrl: string;
  finalUrl: string;
  hostname: string;
  score: number;
  level: RiskLevel;
  label: RiskLabel;
  scannedAt: string;
  result: ScanResult;
}
