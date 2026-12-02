export type Severity = 'critical' | 'high' | 'medium' | 'low';

export type ThreatStatus = 'active' | 'blocked' | 'quarantined' | 'encrypted';

export interface NetworkThreat {
  id: string;
  timestamp: string;
  title: string;
  category: 'DNS Hijack' | 'ARP Spoofing' | 'Credential Leak' | 'Malicious Tracker' | 'Rogue AP' | 'Unencrypted Traffic';
  severity: Severity;
  status: ThreatStatus;
  sourceApp: string;
  destinationIp: string;
  destinationDomain: string;
  protocol: string;
  port: number;
  bytesTransferred: number;
  plainEnglishSummary: string;
  technicalSignature: string;
  recommendedAction: string;
}

export interface WifiCheck {
  id: string;
  name: string;
  category: 'Encryption' | 'DNS Privacy' | 'Network Integrity' | 'Signal & Speed' | 'Transport';
  status: 'pass' | 'warning' | 'fail';
  metricValue: string;
  plainEnglishExplanation: string;
  technicalDetail: string;
  fixable: boolean;
}

export interface WifiNetworkSnapshot {
  ssid: string;
  bssid: string;
  securityProtocol: 'WPA3-Personal' | 'WPA2-Personal (TKIP Fallback)' | 'Open / Unencrypted';
  band: '5 GHz' | '2.4 GHz' | '6 GHz';
  channel: number;
  signalDbm: number;
  latencyMs: number;
  jitterMs: number;
  downlinkMbps: number;
  dnsResolver: string;
  dnsEncrypted: boolean;
  arpSpoofingDetected: boolean;
  rogueApCount: number;
  lastScanAt: string;
  checks: WifiCheck[];
  channelLoad: Array<{ channel: string; interference: number; current: boolean }>;
}

export interface EncryptionRule {
  id: string;
  name: string;
  category: 'Finance' | 'Credentials' | 'Health' | 'Messaging' | 'Public WiFi';
  description: string;
  enabled: boolean;
  packetsEncryptedCount: number;
  cipher: 'AES-256-GCM';
}

export interface EncryptedPacketRecord {
  id: string;
  timestamp: string;
  app: string;
  category: string;
  destination: string;
  protocol: string;
  originalSizeBytes: number;
  cipherSuite: 'AES-256-GCM';
  ivHex: string;
  ciphertextPreview: string;
  encryptionTimeMs: number;
  plainSummary: string;
}

export interface SensitiveVaultLog {
  id: string;
  timestamp: string;
  classification: 'Raw Packet Forensics' | 'Credential Intercept' | 'DNS Query Audit' | 'Auth Token Shield';
  severity: Severity;
  app: string;
  endpoint: string;
  payloadExcerpt: string;
  sha256Fingerprint: string;
  actionTaken: string;
}

export interface WeeklyDailyMetric {
  day: string;
  threatsBlocked: number;
  packetsEncrypted: number;
  trackersStopped: number;
  privacyScore: number;
}

export interface TrackerExposure {
  id: string;
  company: string;
  category: string;
  attempts: number;
  blocked: boolean;
  dataRequested: string;
}

export interface PrivacyReportHighlight {
  title: string;
  summary: string;
  outcome: string;
}

export interface PrivacyReportFinding {
  id: string;
  title: string;
  category: string;
  severity: string;
  plainLanguageExplanation: string;
  technicalDetail: string;
  suggestedFix: string;
  autoFixable: boolean;
  targetActionType:
    | 'block_threats'
    | 'harden_wifi_dns'
    | 'enable_encryption_rules'
    | 'quarantine_trackers'
    | 'rotate_session_keys'
    | string;
  resolved?: boolean;
}

export interface AiPrivacyReport {
  generatedAt: string;
  reportTitle: string;
  executiveSummary: string;
  riskPosture: string;
  plainEnglishHighlights: PrivacyReportHighlight[];
  inDepthFindings: PrivacyReportFinding[];
  autoFixCommandSummary: string;
}

export interface AppliedFixRecord {
  findingId: string;
  actionLabel: string;
  targetActionType: string;
  technicalChange: string;
  plainEnglishResult: string;
  scoreGain: number;
}

export interface AiRemediationExecution {
  executedAt: string;
  executionHeadline: string;
  verificationSummary: string;
  appliedFixes: AppliedFixRecord[];
}

export interface DriveSavedFile {
  id: string;
  name: string;
  webViewLink?: string;
  createdTime?: string;
  size?: string;
  mimeType?: string;
}

export type ActiveView = 'overview' | 'threats' | 'wifi' | 'encryption' | 'report' | 'vault';
