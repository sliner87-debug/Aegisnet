import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Fingerprint,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Wifi,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  ActiveView,
  EncryptionRule,
  NetworkThreat,
  WeeklyDailyMetric,
  WifiNetworkSnapshot,
} from '../types/security';

interface OverviewDashboardProps {
  privacyScore: number;
  threats: NetworkThreat[];
  wifi: WifiNetworkSnapshot;
  encryptionRules: EncryptionRule[];
  weeklyMetrics: WeeklyDailyMetric[];
  monitoringActive: boolean;
  platformName: string;
  vaultUnlocked: boolean;
  onNavigate: (view: ActiveView) => void;
  onRunQuickScan: () => void;
  isScanning: boolean;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  privacyScore,
  threats,
  wifi,
  encryptionRules,
  weeklyMetrics,
  monitoringActive,
  platformName,
  vaultUnlocked,
  onNavigate,
  onRunQuickScan,
  isScanning,
}) => {
  const activeThreats = threats.filter((t) => t.status === 'active');
  const blockedOrHandled = threats.filter((t) => t.status !== 'active').length;
  const enabledRulesCount = encryptionRules.filter((r) => r.enabled).length;
  const totalEncryptedPackets = encryptionRules.reduce(
    (sum, r) => sum + r.packetsEncryptedCount,
    0
  );
  const wifiIssuesCount = wifi.checks.filter((c) => c.status !== 'pass').length;

  const scoreCircumference = 2 * Math.PI * 44;
  const scoreOffset = scoreCircumference - (privacyScore / 100) * scoreCircumference;

  const postureLabel =
    privacyScore >= 90
      ? 'Strong Protection'
      : privacyScore >= 75
        ? 'Attention Recommended'
        : 'Action Needed';

  const postureTone =
    privacyScore >= 90
      ? 'text-emerald-700 dark:text-emerald-400'
      : privacyScore >= 75
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-red-700 dark:text-red-400';

  const strokeColor =
    privacyScore >= 90 ? '#16A34A' : privacyScore >= 75 ? '#D97706' : '#DC2626';

  return (
    <div className="space-y-8">
      {/* Primary Focal Anchor: Protection Summary Hero */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{monitoringActive ? 'Real-Time Shield Active' : 'Monitor Paused'}</span>
              <span aria-hidden="true">·</span>
              <span>WiFi: {wifi.ssid}</span>
              <span aria-hidden="true">·</span>
              <span>{platformName}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {activeThreats.length === 0 && wifiIssuesCount === 0
                ? 'Your connection and private data are hardened.'
                : `${activeThreats.length} active network ${activeThreats.length === 1 ? 'risk' : 'risks'} and ${wifiIssuesCount} WiFi ${wifiIssuesCount === 1 ? 'issue' : 'issues'} ready to fix.`}
            </h1>

            <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
              AegisNet continuously inspects outgoing packets, shields sensitive payloads with
              hardware-backed AES-256-GCM encryption, and compiles your weekly privacy report with
              one-click AI remediation.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('report')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
              >
                Open Weekly Report &amp; AI Fix
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onRunQuickScan}
                disabled={isScanning}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {isScanning ? 'Scanning Network…' : 'Run Network & WiFi Scan'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-row lg:flex-col items-center justify-start lg:justify-center gap-5 lg:border-l lg:border-slate-100 lg:dark:border-slate-800 lg:pl-8">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
              <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-slate-100 dark:text-slate-800"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={scoreCircumference}
                  strokeDashoffset={scoreOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
                  {privacyScore}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">of 100</span>
              </div>
            </div>

            <div className="lg:text-center">
              <p className={`text-sm font-semibold ${postureTone}`}>{postureLabel}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Weekly Privacy Health Index
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Full-Width KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('threats')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Active Threats
            </span>
            <ShieldAlert
              className={`h-4 w-4 ${
                activeThreats.length > 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            />
          </div>
          <p className="mt-3 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {activeThreats.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {blockedOrHandled} threats neutralised today
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('wifi')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              WiFi Diagnostics
            </span>
            <Wifi
              className={`h-4 w-4 ${
                wifiIssuesCount > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            />
          </div>
          <p className="mt-3 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {wifi.latencyMs} ms
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {wifi.dnsEncrypted ? 'DoH Encrypted DNS' : 'Plaintext DNS · Fix available'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('encryption')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Auto-Encrypted Packets
            </span>
            <Lock className="h-4 w-4 text-blue-700 dark:text-blue-400" />
          </div>
          <p className="mt-3 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {totalEncryptedPackets.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {enabledRulesCount} of {encryptionRules.length} AES-256 rules active
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('vault')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Biometric Log Vault
            </span>
            <Fingerprint className="h-4 w-4 text-slate-700 dark:text-slate-300" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-slate-50">
            {vaultUnlocked ? 'Unlocked' : 'Locked'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            WebAuthn &amp; Passcode protected
          </p>
        </button>
      </section>

      {/* Main Content Split: 7-Day Visualization + Priority Attention Queue */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                7-Day Protection Activity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Sensitive packets encrypted and trackers stopped across the past week
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span>Encrypted Packets</span>
              <span aria-hidden="true">/</span>
              <span>Trackers Blocked</span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyMetrics} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="encGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" className="dark:opacity-15" />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="packetsEncrypted"
                  name="Packets Encrypted"
                  stroke="#1D4ED8"
                  strokeWidth={2}
                  fill="url(#encGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Needs Your Attention
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('threats')}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                View all
              </button>
            </div>

            {activeThreats.length === 0 ? (
              <div className="py-8 text-center">
                <ShieldCheck className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" />
                <p className="mt-3 text-sm font-medium text-slate-900 dark:text-slate-100">
                  Zero active threats detected
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  All active alerts have been blocked or encrypted.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeThreats.slice(0, 3).map((threat) => (
                  <li key={threat.id} className="py-3.5 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => onNavigate('threats')}
                      className="w-full text-left group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                          {threat.title}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span
                          className={
                            threat.severity === 'critical'
                              ? 'font-medium text-red-600 dark:text-red-400'
                              : threat.severity === 'high'
                                ? 'font-medium text-amber-600 dark:text-amber-400'
                                : 'text-slate-600 dark:text-slate-300'
                          }
                        >
                          {threat.severity.charAt(0).toUpperCase() + threat.severity.slice(1)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{threat.sourceApp}</span>
                        <span aria-hidden="true">·</span>
                        <span>{threat.timestamp}</span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <Smartphone className="h-4 w-4 text-slate-400" />
                <span>Cross-Platform Ready · iOS, Android, macOS, Windows</span>
              </div>
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
