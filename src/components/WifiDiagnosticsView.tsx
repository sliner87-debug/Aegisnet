import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  Wifi,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { WifiNetworkSnapshot } from '../types/security';

interface WifiDiagnosticsViewProps {
  wifi: WifiNetworkSnapshot;
  isScanning: boolean;
  onRunDiagnostic: () => void;
  onFixWifiCheck: (checkId: string) => void;
  onHardenAllWifi: () => void;
}

export const WifiDiagnosticsView: React.FC<WifiDiagnosticsViewProps> = ({
  wifi,
  isScanning,
  onRunDiagnostic,
  onFixWifiCheck,
  onHardenAllWifi,
}) => {
  const unresolvedChecks = wifi.checks.filter((c) => c.status !== 'pass' && c.fixable);

  const renderStatus = (status: 'pass' | 'warning' | 'fail') => {
    if (status === 'pass') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" />
          Pass
        </span>
      );
    }
    if (status === 'warning') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
          <AlertTriangle className="h-4 w-4" />
          Warning
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400">
        <XCircle className="h-4 w-4" />
        Action Needed
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            WiFi Security &amp; Diagnostics
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Live latency telemetry, DNS privacy checks, rogue access point detection, and channel interference analysis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRunDiagnostic}
            disabled={isScanning}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${isScanning ? 'animate-spin' : ''}`} />
            {isScanning ? 'Running Live Probes…' : 'Run Full Diagnostic'}
          </button>

          {unresolvedChecks.length > 0 && (
            <button
              type="button"
              onClick={onHardenAllWifi}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="h-4 w-4" />
              Harden WiFi ({unresolvedChecks.length})
            </button>
          )}
        </div>
      </div>

      {/* Live Network Snapshot Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Connected SSID</p>
          <p className="mt-2 text-lg font-bold text-slate-900 dark:text-slate-50 truncate">
            {wifi.ssid}
          </p>
          <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
            {wifi.band} · Ch {wifi.channel}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Live Round-Trip Latency</p>
          <p className="mt-2 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {wifi.latencyMs} ms
          </p>
          <p className="mt-1 font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
            Jitter {wifi.jitterMs} ms · {wifi.signalDbm} dBm
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">DNS Transport</p>
          <p className="mt-2 text-lg font-bold text-slate-900 dark:text-slate-50">
            {wifi.dnsEncrypted ? 'DoH Protected' : 'Unencrypted'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
            {wifi.dnsResolver}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Router Security</p>
          <p className="mt-2 text-lg font-bold text-slate-900 dark:text-slate-50 truncate">
            {wifi.securityProtocol}
          </p>
          <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400 truncate">
            BSSID {wifi.bssid}
          </p>
        </div>
      </section>

      {/* Diagnostic Audit Checks + Channel Interference Graph */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
          <div className="px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wifi className="h-4 w-4 text-blue-700 dark:text-blue-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Security &amp; Integrity Checks
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {wifi.checks.filter((c) => c.status === 'pass').length}/{wifi.checks.length} passed
            </span>
          </div>

          {wifi.checks.map((check) => (
            <div key={check.id} className="p-6 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {check.name}
                  </h3>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{check.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{check.metricValue}</span>
                  </div>
                </div>
                {renderStatus(check.status)}
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {check.plainEnglishExplanation}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {check.technicalDetail}
                </p>
                {check.status !== 'pass' && check.fixable && (
                  <button
                    type="button"
                    onClick={() => onFixWifiCheck(check.id)}
                    className="min-h-[38px] rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/50 px-3.5 py-1.5 text-xs font-medium text-blue-800 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors whitespace-nowrap shrink-0"
                  >
                    Apply Fix
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              5 GHz Channel Congestion
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Lower interference scores deliver faster throughput and lower jitter. Highlighted bar marks your active channel.
            </p>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={wifi.channelLoad} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" className="dark:opacity-15" />
                <XAxis
                  dataKey="channel"
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  unit="%"
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: unknown) => [`${value}% load`, 'Congestion']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="interference" radius={[6, 6, 0, 0]}>
                  {wifi.channelLoad.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={entry.current ? '#1D4ED8' : entry.interference > 70 ? '#D97706' : '#94A3B8'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
            <p className="font-medium text-slate-900 dark:text-slate-100">
              Optimization Recommendation
            </p>
            <p className="leading-relaxed">
              Channel 149 shows only 18% interference compared to 68% on Channel {wifi.channel}. If you control this router, switching to Channel 149 can cut WiFi latency jitter by up to 40%.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
