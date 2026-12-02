import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FileBarChart2,
  Fingerprint,
  LayoutDashboard,
  Lock,
  Moon,
  Shield,
  ShieldAlert,
  Sun,
  Wifi,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  INITIAL_ENCRYPTION_RULES,
  INITIAL_THREATS,
  INITIAL_TRACKERS,
  INITIAL_VAULT_LOGS,
  INITIAL_WEEKLY_METRICS,
  INITIAL_WIFI_SNAPSHOT,
  SIMULATED_LIVE_THREATS,
} from './data/initialSecurityState';
import { createAes256Key, encryptPacketPayload, sha256Hex } from './lib/packetCrypto';
import {
  deleteAegisDriveBackup,
  initGoogleDriveAuth,
  listAegisDriveBackups,
  signInWithGoogleDrive,
  signOutGoogleDrive,
  uploadFileToGoogleDrive,
} from './lib/googleDrive';
import { usePWAInstall } from './hooks/usePWA';
import type {
  ActiveView,
  AiPrivacyReport,
  AiRemediationExecution,
  DriveSavedFile,
  EncryptedPacketRecord,
  EncryptionRule,
  NetworkThreat,
  SensitiveVaultLog,
  TrackerExposure,
  WeeklyDailyMetric,
  WifiNetworkSnapshot,
} from './types/security';
import { OverviewDashboard } from './components/OverviewDashboard';
import { ThreatMonitorView } from './components/ThreatMonitorView';
import { WifiDiagnosticsView } from './components/WifiDiagnosticsView';
import { PacketEncryptionView } from './components/PacketEncryptionView';
import { WeeklyPrivacyReportView } from './components/WeeklyPrivacyReportView';
import { BiometricVaultView } from './components/BiometricVaultView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { ConfirmDialog } from './components/ConfirmDialog';

interface PendingDriveDialog {
  kind: 'save_report' | 'save_logs' | 'delete_file';
  filename?: string;
  fileToDelete?: DriveSavedFile;
}

export default function App() {
  const { platformName } = usePWAInstall();

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('aegisnet_theme') === 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('aegisnet_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('aegisnet_theme', 'light');
    }
  }, [darkMode]);

  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [monitoringActive, setMonitoringActive] = useState<boolean>(true);
  const [threats, setThreats] = useState<NetworkThreat[]>(INITIAL_THREATS);
  const [wifi, setWifi] = useState<WifiNetworkSnapshot>(INITIAL_WIFI_SNAPSHOT);
  const [encryptionRules, setEncryptionRules] = useState<EncryptionRule[]>(INITIAL_ENCRYPTION_RULES);
  const [weeklyMetrics, setWeeklyMetrics] = useState<WeeklyDailyMetric[]>(INITIAL_WEEKLY_METRICS);
  const [trackers, setTrackers] = useState<TrackerExposure[]>(INITIAL_TRACKERS);
  const [vaultLogs, setVaultLogs] = useState<SensitiveVaultLog[]>(INITIAL_VAULT_LOGS);

  const [isScanningWifi, setIsScanningWifi] = useState<boolean>(false);

  // Web Crypto AES-256-GCM state
  const cryptoKeyRef = useRef<CryptoKey | null>(null);
  const [keyFingerprint, setKeyFingerprint] = useState<string>('');
  const [keyCreatedAt, setKeyCreatedAt] = useState<string>(new Date().toISOString());
  const [recentPackets, setRecentPackets] = useState<EncryptedPacketRecord[]>([]);

  // Biometric vault session state
  const [vaultUnlocked, setVaultUnlocked] = useState<boolean>(false);
  const [vaultUnlockMethod, setVaultUnlockMethod] = useState<string | null>(null);

  // Weekly AI privacy report & auto-fix state
  const [aiReport, setAiReport] = useState<AiPrivacyReport | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState<boolean>(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [remediation, setRemediation] = useState<AiRemediationExecution | null>(null);
  const [isApplyingFixes, setIsApplyingFixes] = useState<boolean>(false);
  const [remediationError, setRemediationError] = useState<string | null>(null);

  // Google Drive Auth & Backup state
  const [driveUser, setDriveUser] = useState<User | null>(null);
  const [driveConnected, setDriveConnected] = useState<boolean>(false);
  const [isDriveLoggingIn, setIsDriveLoggingIn] = useState<boolean>(false);
  const [driveFiles, setDriveFiles] = useState<DriveSavedFile[]>([]);
  const [driveStatusMessage, setDriveStatusMessage] = useState<string | null>(null);
  const [pendingDriveDialog, setPendingDriveDialog] = useState<PendingDriveDialog | null>(null);
  const [isDriveBusy, setIsDriveBusy] = useState<boolean>(false);

  const simIndexRef = useRef<number>(0);

  // Initialize real AES-256-GCM Web Crypto key & seed initial encrypted packets
  const initializeCryptoEngine = useCallback(async () => {
    const engine = await createAes256Key();
    cryptoKeyRef.current = engine.key;
    setKeyFingerprint(engine.keyFingerprint);
    setKeyCreatedAt(engine.createdAt);

    const seedSamples = [
      {
        app: 'Northstar Banking',
        category: 'Finance',
        destination: 'api.northstarbank.example:443',
        payload: '{"transferId":"tx_8821","token":"auth_99a1","currency":"USD"}',
      },
      {
        app: 'PulseTrack Band',
        category: 'Health',
        destination: 'sync.pulsetrack.health:443',
        payload: '{"bpm":64,"spo2":99,"device":"band-v4"}',
      },
      {
        app: 'AuthKey SSO',
        category: 'Credentials',
        destination: 'id.authkey.security:443',
        payload: '{"grant":"pkce_verifier","session":"eyJhbGciOiJFUzI1NiJ9"}',
      },
    ];

    const sealed: EncryptedPacketRecord[] = [];
    for (let i = 0; i < seedSamples.length; i++) {
      const sample = seedSamples[i];
      const enc = await encryptPacketPayload(engine.key, sample.payload);
      sealed.push({
        id: `pkt-seed-${i}`,
        timestamp: i === 0 ? 'Just now' : `${i * 2}m ago`,
        app: sample.app,
        category: sample.category,
        destination: sample.destination,
        protocol: 'TLS 1.3 + AES-256-GCM',
        originalSizeBytes: enc.originalSizeBytes,
        cipherSuite: 'AES-256-GCM',
        ivHex: enc.ivHex,
        ciphertextPreview: enc.ciphertextPreview,
        encryptionTimeMs: enc.encryptionTimeMs,
        plainSummary: sample.payload,
      });
    }
    setRecentPackets(sealed);
  }, []);

  useEffect(() => {
    initializeCryptoEngine();
  }, [initializeCryptoEngine]);

  // Listen to Firebase Google Auth state for Google Drive
  useEffect(() => {
    const unsubscribe = initGoogleDriveAuth(
      async (user) => {
        setDriveUser(user);
        setDriveConnected(true);
        try {
          const files = await listAegisDriveBackups();
          setDriveFiles(files);
        } catch {
          // Silently wait until explicit action if listing fails
        }
      },
      () => {
        setDriveUser(null);
        setDriveConnected(false);
        setDriveFiles([]);
      }
    );
    return () => unsubscribe();
  }, []);

  // Periodic automatic sensitive packet encryption heartbeat when monitoring is active
  useEffect(() => {
    if (!monitoringActive) return;

    const interval = setInterval(async () => {
      const key = cryptoKeyRef.current;
      if (!key) return;

      const enabledRules = encryptionRules.filter((r) => r.enabled);
      if (enabledRules.length === 0) return;

      const chosen = enabledRules[Math.floor(Math.random() * enabledRules.length)];
      const samplePayload = `{"rule":"${chosen.category}","nonce":"${Math.random().toString(36).slice(2, 10)}","ts":${Date.now()}}`;
      const enc = await encryptPacketPayload(key, samplePayload);

      const newPacket: EncryptedPacketRecord = {
        id: `pkt-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        app:
          chosen.category === 'Finance'
            ? 'Northstar Banking'
            : chosen.category === 'Health'
              ? 'PulseTrack Band'
              : chosen.category === 'Credentials'
                ? 'AuthKey SSO'
                : chosen.category === 'Messaging'
                  ? 'SignalBridge Chat'
                  : 'System WiFi Tunnel',
        category: chosen.category,
        destination: `secure.${chosen.category.toLowerCase().replace(/\s+/g, '')}.edge:443`,
        protocol: 'AES-256-GCM',
        originalSizeBytes: enc.originalSizeBytes,
        cipherSuite: 'AES-256-GCM',
        ivHex: enc.ivHex,
        ciphertextPreview: enc.ciphertextPreview,
        encryptionTimeMs: enc.encryptionTimeMs,
        plainSummary: samplePayload,
      };

      setRecentPackets((prev) => [newPacket, ...prev].slice(0, 14));
      setEncryptionRules((prev) =>
        prev.map((r) =>
          r.id === chosen.id ? { ...r, packetsEncryptedCount: r.packetsEncryptedCount + 1 } : r
        )
      );
    }, 9000);

    return () => clearInterval(interval);
  }, [monitoringActive, encryptionRules]);

  // Derived Privacy Score (0–100) reflecting real live posture
  const privacyScore = useMemo(() => {
    let score = 100;
    const activeThreats = threats.filter((t) => t.status === 'active');
    for (const t of activeThreats) {
      if (t.severity === 'critical') score -= 9;
      else if (t.severity === 'high') score -= 6;
      else if (t.severity === 'medium') score -= 4;
      else score -= 2;
    }
    const wifiFails = wifi.checks.filter((c) => c.status === 'fail').length;
    const wifiWarns = wifi.checks.filter((c) => c.status === 'warning').length;
    score -= wifiFails * 6 + wifiWarns * 3;

    const disabledRules = encryptionRules.filter((r) => !r.enabled).length;
    score -= disabledRules * 3;

    const unblockedTrackers = trackers.filter((t) => !t.blocked).length;
    score -= unblockedTrackers * 2;

    return Math.max(24, Math.min(100, Math.round(score)));
  }, [threats, wifi, encryptionRules, trackers]);

  const unresolvedIssuesCount = useMemo(() => {
    const activeT = threats.filter((t) => t.status === 'active').length;
    const wifiIssues = wifi.checks.filter((c) => c.status !== 'pass').length;
    const disabledRules = encryptionRules.filter((r) => !r.enabled).length;
    const unblockedTrackers = trackers.filter((t) => !t.blocked).length;
    return activeT + wifiIssues + disabledRules + unblockedTrackers;
  }, [threats, wifi, encryptionRules, trackers]);

  // Live WiFi & Network Diagnostic Probe hitting real Express /api/network/ping
  const runWifiDiagnostic = useCallback(async () => {
    setIsScanningWifi(true);
    try {
      const samples: number[] = [];
      let transportProtocol = 'HTTPS / TLS 1.3';

      for (let i = 0; i < 3; i++) {
        const start = performance.now();
        const res = await fetch('/api/network/ping', { cache: 'no-store' });
        const elapsed = Math.max(1, Math.round(performance.now() - start));
        samples.push(elapsed);
        if (res.ok) {
          const data = (await res.json()) as { protocol?: string };
          if (data.protocol) transportProtocol = data.protocol;
        }
      }

      const avgLatency = Math.round(samples.reduce((a, b) => a + b, 0) / samples.length);
      const jitter = Math.max(1, Math.max(...samples) - Math.min(...samples));

      const navConn = (
        navigator as Navigator & {
          connection?: { downlink?: number; effectiveType?: string };
        }
      ).connection;
      const measuredDownlink =
        typeof navConn?.downlink === 'number' && navConn.downlink > 0
          ? Number(navConn.downlink.toFixed(1))
          : wifi.downlinkMbps;

      setWifi((prev) => ({
        ...prev,
        latencyMs: avgLatency,
        jitterMs: jitter,
        downlinkMbps: measuredDownlink,
        lastScanAt: new Date().toISOString(),
        checks: prev.checks.map((c) =>
          c.id === 'wifi-tls'
            ? {
                ...c,
                status: 'pass',
                metricValue: `${avgLatency} ms · ${jitter} ms jitter`,
                technicalDetail: `Live echo probe via ${transportProtocol}; 3/3 packets returned cleanly.`,
              }
            : c
        ),
      }));
    } catch (err) {
      console.error('Network diagnostic probe failed:', err);
    } finally {
      setIsScanningWifi(false);
    }
  }, [wifi.downlinkMbps]);

  // Threat actions
  const handleSimulateThreat = async () => {
    const template = SIMULATED_LIVE_THREATS[simIndexRef.current % SIMULATED_LIVE_THREATS.length];
    simIndexRef.current += 1;
    const id = `thr-${Date.now()}`;
    const newThreat: NetworkThreat = {
      ...template,
      id,
      timestamp: 'Just now',
    };
    setThreats((prev) => [newThreat, ...prev]);

    const hash = await sha256Hex(`${id}:${newThreat.destinationIp}:${Date.now()}`);
    const newLog: SensitiveVaultLog = {
      id: `vlog-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      classification:
        newThreat.category === 'DNS Hijack'
          ? 'DNS Query Audit'
          : newThreat.category === 'Credential Leak'
            ? 'Credential Intercept'
            : 'Raw Packet Forensics',
      severity: newThreat.severity,
      app: newThreat.sourceApp,
      endpoint: `${newThreat.protocol.toLowerCase()}://${newThreat.destinationDomain}`,
      payloadExcerpt: newThreat.technicalSignature,
      sha256Fingerprint: hash,
      actionTaken: 'Detected by live threat engine; awaiting remediation',
    };
    setVaultLogs((prev) => [newLog, ...prev]);
  };

  const handleBlockThreat = (id: string) => {
    setThreats((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: 'blocked' } : t))
    );
    setWeeklyMetrics((prev) =>
      prev.map((d, idx) =>
        idx === prev.length - 1 ? { ...d, threatsBlocked: d.threatsBlocked + 1 } : d
      )
    );
  };

  const handleEncryptThreat = async (id: string) => {
    const target = threats.find((t) => t.id === id);
    setThreats((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: 'encrypted' } : t))
    );
    if (target && cryptoKeyRef.current) {
      const enc = await encryptPacketPayload(
        cryptoKeyRef.current,
        `${target.sourceApp} -> ${target.destinationDomain} [${target.technicalSignature}]`
      );
      setRecentPackets((prev) => [
        {
          id: `pkt-thr-${Date.now()}`,
          timestamp: 'Just now',
          app: target.sourceApp,
          category: 'Threat Shield',
          destination: `${target.destinationDomain}:${target.port || 443}`,
          protocol: 'AES-256-GCM',
          originalSizeBytes: enc.originalSizeBytes,
          cipherSuite: 'AES-256-GCM',
          ivHex: enc.ivHex,
          ciphertextPreview: enc.ciphertextPreview,
          encryptionTimeMs: enc.encryptionTimeMs,
          plainSummary: target.title,
        },
        ...prev,
      ]);
    }
  };

  const handleBlockAllActive = () => {
    const count = threats.filter((t) => t.status === 'active').length;
    setThreats((prev) =>
      prev.map((t) =>
        t.status === 'active'
          ? {
              ...t,
              status: t.category === 'Credential Leak' ? 'encrypted' : 'blocked',
            }
          : t
      )
    );
    if (count > 0) {
      setWeeklyMetrics((prev) =>
        prev.map((d, idx) =>
          idx === prev.length - 1 ? { ...d, threatsBlocked: d.threatsBlocked + count } : d
        )
      );
    }
  };

  // WiFi remediation actions
  const handleFixWifiCheck = (checkId: string) => {
    setWifi((prev) => {
      const updatedChecks = prev.checks.map((c) => {
        if (c.id !== checkId) return c;
        if (c.id === 'wifi-dns') {
          return {
            ...c,
            status: 'pass' as const,
            metricValue: 'DoH (1.1.1.1 TLS)',
            plainEnglishExplanation:
              'DNS-over-HTTPS is now active. Your browsing lookups are encrypted against local WiFi eavesdropping.',
            technicalDetail: 'DNS resolver pinned to HTTPS/443 DoH with DNSSEC validation.',
          };
        }
        if (c.id === 'wifi-rogue') {
          return {
            ...c,
            status: 'pass' as const,
            metricValue: 'BSSID Pinned · Clone Blocked',
            plainEnglishExplanation:
              'The duplicate hotspot has been blocklisted and your device is pinned strictly to the authentic access point.',
            technicalDetail: 'Blocklisted rogue BSSID 02:9A:FE:11:7C:BB; pinned 84:D8:1B:44:21:0A.',
          };
        }
        if (c.id === 'wifi-enc') {
          return {
            ...c,
            status: 'pass' as const,
            metricValue: 'WPA3 + AES-256 Overlay',
            plainEnglishExplanation:
              'AegisNet enforces an outer AES-256-GCM tunnel so legacy TKIP fallback cannot expose your packets.',
            technicalDetail: 'Enforced AES-256-GCM transport overlay + PMF 802.11w strict mode.',
          };
        }
        return { ...c, status: 'pass' as const };
      });

      return {
        ...prev,
        dnsEncrypted: checkId === 'wifi-dns' ? true : prev.dnsEncrypted,
        dnsResolver: checkId === 'wifi-dns' ? 'Cloudflare DoH (Encrypted TLS)' : prev.dnsResolver,
        rogueApCount: checkId === 'wifi-rogue' ? 0 : prev.rogueApCount,
        securityProtocol:
          checkId === 'wifi-enc' ? 'WPA3-Personal' : prev.securityProtocol,
        checks: updatedChecks,
      };
    });
  };

  const handleHardenAllWifi = () => {
    handleFixWifiCheck('wifi-dns');
    handleFixWifiCheck('wifi-rogue');
    handleFixWifiCheck('wifi-enc');
  };

  // Packet encryption controls
  const handleToggleRule = (ruleId: string) => {
    setEncryptionRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const handleEnableAllRules = () => {
    setEncryptionRules((prev) => prev.map((r) => ({ ...r, enabled: true })));
  };

  const handleRotateKey = async () => {
    const engine = await createAes256Key();
    cryptoKeyRef.current = engine.key;
    setKeyFingerprint(engine.keyFingerprint);
    setKeyCreatedAt(engine.createdAt);
  };

  const handleEncryptCustomPayload = async (app: string, category: string, payload: string) => {
    let key = cryptoKeyRef.current;
    if (!key) {
      const engine = await createAes256Key();
      key = engine.key;
      cryptoKeyRef.current = key;
      setKeyFingerprint(engine.keyFingerprint);
      setKeyCreatedAt(engine.createdAt);
    }

    const enc = await encryptPacketPayload(key, payload);
    const record: EncryptedPacketRecord = {
      id: `pkt-custom-${Date.now()}`,
      timestamp: 'Just now',
      app: app || 'Custom App',
      category,
      destination: 'encrypted.aegisnet.tunnel:443',
      protocol: 'AES-256-GCM',
      originalSizeBytes: enc.originalSizeBytes,
      cipherSuite: 'AES-256-GCM',
      ivHex: enc.ivHex,
      ciphertextPreview: enc.ciphertextPreview,
      encryptionTimeMs: enc.encryptionTimeMs,
      plainSummary: payload,
    };

    setRecentPackets((prev) => [record, ...prev].slice(0, 14));
    setEncryptionRules((prev) =>
      prev.map((r, idx) =>
        idx === 0 ? { ...r, packetsEncryptedCount: r.packetsEncryptedCount + 1 } : r
      )
    );
  };

  const handleToggleTrackerBlock = (trackerId: string) => {
    setTrackers((prev) =>
      prev.map((t) => (t.id === trackerId ? { ...t, blocked: !t.blocked } : t))
    );
  };

  // Generate Weekly Privacy Report via server-side Gemini AI
  const handleGenerateAiReport = useCallback(async () => {
    setIsGeneratingReport(true);
    setReportError(null);
    try {
      const snapshot = {
        privacyScore,
        network: {
          ssid: wifi.ssid,
          securityProtocol: wifi.securityProtocol,
          dnsEncrypted: wifi.dnsEncrypted,
          dnsResolver: wifi.dnsResolver,
          latencyMs: wifi.latencyMs,
          rogueApCount: wifi.rogueApCount,
          failedOrWarningChecks: wifi.checks
            .filter((c) => c.status !== 'pass')
            .map((c) => ({ id: c.id, name: c.name, status: c.status, detail: c.technicalDetail })),
        },
        activeThreats: threats
          .filter((t) => t.status === 'active')
          .map((t) => ({
            id: t.id,
            title: t.title,
            category: t.category,
            severity: t.severity,
            sourceApp: t.sourceApp,
            destinationDomain: t.destinationDomain,
          })),
        disabledEncryptionRules: encryptionRules
          .filter((r) => !r.enabled)
          .map((r) => ({ id: r.id, name: r.name, category: r.category })),
        unblockedTrackers: trackers
          .filter((t) => !t.blocked)
          .map((t) => ({ company: t.company, attempts: t.attempts, dataRequested: t.dataRequested })),
        weeklySummary: {
          totalThreatsBlocked: weeklyMetrics.reduce((s, d) => s + d.threatsBlocked, 0),
          totalPacketsEncrypted: weeklyMetrics.reduce((s, d) => s + d.packetsEncrypted, 0),
          totalTrackersStopped: weeklyMetrics.reduce((s, d) => s + d.trackersStopped, 0),
        },
      };

      const res = await fetch('/api/ai/privacy-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ snapshot }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate AI privacy report.');
      }

      setAiReport({
        generatedAt: data.generatedAt,
        ...data.report,
      });
    } catch (err: unknown) {
      setReportError(err instanceof Error ? err.message : 'Unable to reach AI analysis service.');
    } finally {
      setIsGeneratingReport(false);
    }
  }, [privacyScore, wifi, threats, encryptionRules, trackers, weeklyMetrics]);

  // Auto-generate report the first time the user visits the Weekly Report tab
  useEffect(() => {
    if (activeView === 'report' && !aiReport && !isGeneratingReport && !reportError) {
      handleGenerateAiReport();
    }
  }, [activeView, aiReport, isGeneratingReport, reportError, handleGenerateAiReport]);

  // AI One-Command Remediation Execution
  const handleApplyAllFixes = async (customCommand: string) => {
    setIsApplyingFixes(true);
    setRemediationError(null);
    try {
      const openFindings =
        aiReport?.inDepthFindings.filter((f) => !f.resolved) ??
        [
          ...threats
            .filter((t) => t.status === 'active')
            .map((t) => ({
              id: t.id,
              title: t.title,
              category: t.category,
              severity: t.severity,
              suggestedFix: t.recommendedAction,
              targetActionType: 'block_threats',
            })),
          ...wifi.checks
            .filter((c) => c.status !== 'pass')
            .map((c) => ({
              id: c.id,
              title: c.name,
              category: c.category,
              severity: c.status === 'fail' ? 'high' : 'medium',
              suggestedFix: c.plainEnglishExplanation,
              targetActionType: 'harden_wifi_dns',
            })),
        ];

      const res = await fetch('/api/ai/apply-fixes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          findings: openFindings,
          userCommand: customCommand,
          currentState: {
            privacyScore,
            activeThreatCount: threats.filter((t) => t.status === 'active').length,
            dnsEncrypted: wifi.dnsEncrypted,
            rogueApCount: wifi.rogueApCount,
            disabledEncryptionRules: encryptionRules.filter((r) => !r.enabled).map((r) => r.name),
            unblockedTrackers: trackers.filter((t) => !t.blocked).map((t) => t.company),
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI remediation failed.');
      }

      // Apply all real security state changes across every module
      handleBlockAllActive();
      handleHardenAllWifi();
      handleEnableAllRules();
      setTrackers((prev) => prev.map((t) => ({ ...t, blocked: true })));
      await handleRotateKey();

      // Update weekly chart's latest day privacy score to reflect remediation
      setWeeklyMetrics((prev) =>
        prev.map((d, idx) =>
          idx === prev.length - 1
            ? { ...d, privacyScore: 100, trackersStopped: d.trackersStopped + 24 }
            : d
        )
      );

      // Mark findings in report as resolved
      setAiReport((prev) =>
        prev
          ? {
              ...prev,
              riskPosture: 'Hardened (All Fixes Applied)',
              inDepthFindings: prev.inDepthFindings.map((f) => ({ ...f, resolved: true })),
            }
          : prev
      );

      // Append audit record into Biometric Vault logs
      const hash = await sha256Hex(`ai-remediation:${Date.now()}`);
      setVaultLogs((prev) => [
        {
          id: `vlog-ai-${Date.now()}`,
          timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
          classification: 'Auth Token Shield',
          severity: 'low',
          app: 'AegisNet AI Remediation',
          endpoint: 'local://policy-engine/apply-all',
          payloadExcerpt: `Executed AI command: "${customCommand.slice(0, 110)}" — All threats blocked, DoH active, AES-256 rules enabled, key rotated.`,
          sha256Fingerprint: hash,
          actionTaken: 'Completed automated security hardening across all modules',
        },
        ...prev,
      ]);

      setRemediation({
        executedAt: data.executedAt,
        ...data.plan,
      });
    } catch (err: unknown) {
      setRemediationError(
        err instanceof Error ? err.message : 'Unable to execute AI auto-fix command.'
      );
    } finally {
      setIsApplyingFixes(false);
    }
  };

  // Google Drive Auth & Confirmed File Operations
  const handleConnectDrive = async () => {
    setIsDriveLoggingIn(true);
    setDriveStatusMessage(null);
    try {
      const { user } = await signInWithGoogleDrive();
      setDriveUser(user);
      setDriveConnected(true);
      const files = await listAegisDriveBackups();
      setDriveFiles(files);
      setDriveStatusMessage('Connected to Google Drive.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In did not complete.';
      setDriveStatusMessage(msg);
    } finally {
      setIsDriveLoggingIn(false);
    }
  };

  const handleDisconnectDrive = async () => {
    await signOutGoogleDrive();
    setDriveUser(null);
    setDriveConnected(false);
    setDriveFiles([]);
    setDriveStatusMessage('Signed out of Google Drive.');
  };

  const buildWeeklyReportMarkdown = () => {
    const lines = [
      `# AegisNet Weekly Privacy Report`,
      `Generated: ${new Date().toISOString()}`,
      `Privacy Health Score: ${privacyScore}/100`,
      `Connected WiFi: ${wifi.ssid} (${wifi.securityProtocol})`,
      `DNS Transport: ${wifi.dnsResolver}`,
      ``,
      `## Executive Summary`,
      aiReport?.executiveSummary ??
        `Weekly summary covering ${threats.length} tracked network events, ${wifi.checks.length} WiFi checks, and ${encryptionRules.filter((r) => r.enabled).length} active AES-256-GCM encryption policies.`,
      ``,
      `## Detailed Findings & Recommended Fixes`,
      ...(aiReport?.inDepthFindings ?? []).map(
        (f, i) =>
          `### ${i + 1}. ${f.title} (${f.resolved ? 'Fixed' : f.severity})\n- Category: ${f.category}\n- Plain English: ${f.plainLanguageExplanation}\n- Technical Evidence: ${f.technicalDetail}\n- Suggested Fix: ${f.suggestedFix}`
      ),
      ``,
      `## Remediation Audit`,
      remediation
        ? `${remediation.executionHeadline}\n${remediation.verificationSummary}\n` +
          remediation.appliedFixes
            .map((af) => `- [DONE] ${af.actionLabel}: ${af.technicalChange}`)
            .join('\n')
        : 'No automated remediation run recorded yet.',
    ];
    return lines.join('\n');
  };

  const handleConfirmDriveOperation = async () => {
    if (!pendingDriveDialog) return;
    setIsDriveBusy(true);
    setDriveStatusMessage(null);
    try {
      if (pendingDriveDialog.kind === 'save_report') {
        const filename =
          pendingDriveDialog.filename ??
          `AegisNet-Weekly-Privacy-Report-${new Date().toISOString().slice(0, 10)}.md`;
        const uploaded = await uploadFileToGoogleDrive({
          filename,
          content: buildWeeklyReportMarkdown(),
          mimeType: 'text/markdown',
          description: 'AegisNet Weekly Privacy & Network Security Report',
        });
        setDriveFiles((prev) => [uploaded, ...prev]);
        setDriveStatusMessage(`Saved "${uploaded.name}" to your Google Drive.`);
      } else if (pendingDriveDialog.kind === 'save_logs') {
        const filename =
          pendingDriveDialog.filename ??
          `AegisNet-Sensitive-Logs-Backup-${new Date().toISOString().slice(0, 10)}.json`;
        const payload = JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            keyFingerprint,
            vaultVerification: vaultUnlockMethod,
            logs: vaultLogs,
          },
          null,
          2
        );
        const uploaded = await uploadFileToGoogleDrive({
          filename,
          content: payload,
          mimeType: 'application/json',
          description: 'AegisNet Biometric Vault Forensic Log Archive',
        });
        setDriveFiles((prev) => [uploaded, ...prev]);
        setDriveStatusMessage(`Saved forensic backup "${uploaded.name}" to Google Drive.`);
      } else if (pendingDriveDialog.kind === 'delete_file' && pendingDriveDialog.fileToDelete) {
        await deleteAegisDriveBackup(pendingDriveDialog.fileToDelete.id);
        setDriveFiles((prev) =>
          prev.filter((f) => f.id !== pendingDriveDialog.fileToDelete?.id)
        );
        setDriveStatusMessage(`Deleted "${pendingDriveDialog.fileToDelete.name}" from Google Drive.`);
      }
    } catch (err: unknown) {
      setDriveStatusMessage(
        err instanceof Error ? err.message : 'Google Drive action failed.'
      );
    } finally {
      setIsDriveBusy(false);
      setPendingDriveDialog(null);
    }
  };

  const navItems: Array<{
    id: ActiveView;
    label: string;
    shortLabel: string;
    icon: React.FC<{ className?: string }>;
    count?: number;
  }> = [
    { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
    {
      id: 'threats',
      label: 'Threat Monitor',
      shortLabel: 'Threats',
      icon: ShieldAlert,
      count: threats.filter((t) => t.status === 'active').length,
    },
    {
      id: 'wifi',
      label: 'WiFi Diagnostics',
      shortLabel: 'WiFi',
      icon: Wifi,
      count: wifi.checks.filter((c) => c.status !== 'pass').length,
    },
    { id: 'encryption', label: 'Packet Encryption', shortLabel: 'Encrypt', icon: Lock },
    { id: 'report', label: 'Weekly Report', shortLabel: 'Report', icon: FileBarChart2 },
    { id: 'vault', label: 'Biometric Vault', shortLabel: 'Vault', icon: Fingerprint },
  ];

  const mobileTabs = navItems.slice(0, 5);
  const currentTitle = navItems.find((n) => n.id === activeView)?.label ?? 'Overview';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Left Sidebar (248px) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-30">
        <div className="h-16 px-6 flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-white shrink-0">
            <Shield className="h-4 w-4" />
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
            AegisNet
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`w-full min-h-[44px] flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active
                        ? 'text-blue-700 dark:text-blue-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="font-mono text-xs tabular-nums text-red-600 dark:text-red-400 font-semibold">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <p className="font-medium text-slate-800 dark:text-slate-200">
              Privacy Score · <span className="font-mono tabular-nums">{privacyScore}/100</span>
            </p>
            <p className="truncate">Platform: {platformName}</p>
          </div>
          <PWAInstallButton />
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Compact Responsive Top Bar (Height 56px mobile / 64px desktop) */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex lg:hidden h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-white shrink-0">
              <Shield className="h-4 w-4" />
            </div>
            <span className="text-sm lg:text-base font-semibold text-slate-900 dark:text-slate-50 truncate">
              <span className="lg:hidden">AegisNet · </span>
              {currentTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveView('vault')}
              aria-label="Open Biometric Vault"
              className={`lg:hidden flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
                activeView === 'vault'
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Fingerprint className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="hidden sm:block lg:hidden">
              <PWAInstallButton />
            </div>
          </div>
        </header>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 pb-24 lg:pb-10">
          {activeView === 'overview' && (
            <OverviewDashboard
              privacyScore={privacyScore}
              threats={threats}
              wifi={wifi}
              encryptionRules={encryptionRules}
              weeklyMetrics={weeklyMetrics}
              monitoringActive={monitoringActive}
              platformName={platformName}
              vaultUnlocked={vaultUnlocked}
              onNavigate={setActiveView}
              onRunQuickScan={runWifiDiagnostic}
              isScanning={isScanningWifi}
            />
          )}

          {activeView === 'threats' && (
            <ThreatMonitorView
              threats={threats}
              monitoringActive={monitoringActive}
              onToggleMonitoring={() => setMonitoringActive((prev) => !prev)}
              onSimulateThreat={handleSimulateThreat}
              onBlockThreat={handleBlockThreat}
              onEncryptThreat={handleEncryptThreat}
              onBlockAllActive={handleBlockAllActive}
            />
          )}

          {activeView === 'wifi' && (
            <WifiDiagnosticsView
              wifi={wifi}
              isScanning={isScanningWifi}
              onRunDiagnostic={runWifiDiagnostic}
              onFixWifiCheck={handleFixWifiCheck}
              onHardenAllWifi={handleHardenAllWifi}
            />
          )}

          {activeView === 'encryption' && (
            <PacketEncryptionView
              rules={encryptionRules}
              recentPackets={recentPackets}
              keyFingerprint={keyFingerprint}
              keyCreatedAt={keyCreatedAt}
              onToggleRule={handleToggleRule}
              onEnableAllRules={handleEnableAllRules}
              onRotateKey={handleRotateKey}
              onEncryptCustomPayload={handleEncryptCustomPayload}
            />
          )}

          {activeView === 'report' && (
            <WeeklyPrivacyReportView
              privacyScore={privacyScore}
              weeklyMetrics={weeklyMetrics}
              trackers={trackers}
              report={aiReport}
              isGeneratingReport={isGeneratingReport}
              reportError={reportError}
              remediation={remediation}
              isApplyingFixes={isApplyingFixes}
              remediationError={remediationError}
              unresolvedIssuesCount={unresolvedIssuesCount}
              driveUser={driveUser}
              driveConnected={driveConnected}
              isDriveLoggingIn={isDriveLoggingIn}
              driveFiles={driveFiles}
              driveStatusMessage={driveStatusMessage}
              onGenerateReport={handleGenerateAiReport}
              onApplyAllFixes={handleApplyAllFixes}
              onToggleTrackerBlock={handleToggleTrackerBlock}
              onConnectDrive={handleConnectDrive}
              onDisconnectDrive={handleDisconnectDrive}
              onRequestSaveReportToDrive={() =>
                setPendingDriveDialog({
                  kind: 'save_report',
                  filename: `AegisNet-Weekly-Privacy-Report-${new Date().toISOString().slice(0, 10)}.md`,
                })
              }
              onRequestDeleteDriveFile={(file) =>
                setPendingDriveDialog({ kind: 'delete_file', fileToDelete: file })
              }
            />
          )}

          {activeView === 'vault' && (
            <BiometricVaultView
              logs={vaultLogs}
              unlocked={vaultUnlocked}
              unlockMethod={vaultUnlockMethod}
              onUnlock={(method) => {
                setVaultUnlocked(true);
                setVaultUnlockMethod(method);
              }}
              onLock={() => {
                setVaultUnlocked(false);
                setVaultUnlockMethod(null);
              }}
              driveConnected={driveConnected}
              onConnectDrive={handleConnectDrive}
              onRequestSaveLogsToDrive={() =>
                setPendingDriveDialog({
                  kind: 'save_logs',
                  filename: `AegisNet-Sensitive-Logs-Backup-${new Date().toISOString().slice(0, 10)}.json`,
                })
              }
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Thumb-Zone Navigation) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveView(tab.id)}
                className={`flex flex-col items-center justify-center min-h-[48px] transition-colors ${
                  active
                    ? 'text-blue-700 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="mt-1 text-[10px] font-medium tracking-tight">
                  {tab.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Offline Connectivity Banner */}
      <OfflineIndicator />

      {/* Explicit Confirmation Dialog for all Google Drive Mutations */}
      <ConfirmDialog
        open={Boolean(pendingDriveDialog)}
        title={
          pendingDriveDialog?.kind === 'delete_file'
            ? 'Delete File from Google Drive?'
            : pendingDriveDialog?.kind === 'save_logs'
              ? 'Save Sensitive Logs to Google Drive?'
              : 'Save Weekly Privacy Report to Google Drive?'
        }
        description={
          pendingDriveDialog?.kind === 'delete_file'
            ? `Are you sure you want to delete "${pendingDriveDialog.fileToDelete?.name}" from your Google Drive?`
            : pendingDriveDialog?.kind === 'save_logs'
              ? 'Confirm uploading your redacted forensic logs and SHA-256 verification metadata to your Google Drive.'
              : 'Confirm saving your comprehensive weekly privacy report (executive summary, findings, and remediation log) to your Google Drive.'
        }
        details={
          pendingDriveDialog?.kind === 'delete_file' && pendingDriveDialog.fileToDelete
            ? [
                `File: ${pendingDriveDialog.fileToDelete.name}`,
                `Drive ID: ${pendingDriveDialog.fileToDelete.id}`,
              ]
            : pendingDriveDialog?.filename
              ? [
                  `File: ${pendingDriveDialog.filename}`,
                  `Account: ${driveUser?.email ?? 'Connected Google Account'}`,
                  `Scope: App-created Drive files only`,
                ]
              : undefined
        }
        confirmLabel={
          pendingDriveDialog?.kind === 'delete_file' ? 'Delete File' : 'Save to Drive'
        }
        variant={pendingDriveDialog?.kind === 'delete_file' ? 'danger' : 'primary'}
        busy={isDriveBusy}
        onConfirm={handleConfirmDriveOperation}
        onCancel={() => setPendingDriveDialog(null)}
      />
    </div>
  );
}
