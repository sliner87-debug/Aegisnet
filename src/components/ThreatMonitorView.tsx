import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Lock,
  Pause,
  Play,
  PlusCircle,
  Search,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
} from 'lucide-react';
import type { NetworkThreat, Severity } from '../types/security';

interface ThreatMonitorViewProps {
  threats: NetworkThreat[];
  monitoringActive: boolean;
  onToggleMonitoring: () => void;
  onSimulateThreat: () => void;
  onBlockThreat: (id: string) => void;
  onEncryptThreat: (id: string) => void;
  onBlockAllActive: () => void;
}

export const ThreatMonitorView: React.FC<ThreatMonitorViewProps> = ({
  threats,
  monitoringActive,
  onToggleMonitoring,
  onSimulateThreat,
  onBlockThreat,
  onEncryptThreat,
  onBlockAllActive,
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | Severity>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(threats[0]?.id ?? '');

  const filteredThreats = useMemo(() => {
    const q = search.trim().toLowerCase();
    return threats.filter((t) => {
      if (filter === 'active' && t.status !== 'active') return false;
      if (filter !== 'all' && filter !== 'active' && t.severity !== filter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.sourceApp.toLowerCase().includes(q) ||
        t.destinationDomain.toLowerCase().includes(q) ||
        t.destinationIp.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [threats, filter, search]);

  const selectedThreat =
    threats.find((t) => t.id === selectedId) ?? filteredThreats[0] ?? null;

  const activeCount = threats.filter((t) => t.status === 'active').length;

  const severityLabel = (sev: Severity) => {
    switch (sev) {
      case 'critical':
        return <span className="font-semibold text-red-600 dark:text-red-400">Critical</span>;
      case 'high':
        return <span className="font-semibold text-amber-700 dark:text-amber-400">High</span>;
      case 'medium':
        return <span className="font-medium text-slate-700 dark:text-slate-300">Medium</span>;
      default:
        return <span className="text-slate-500 dark:text-slate-400">Low</span>;
    }
  };

  const statusLabel = (status: NetworkThreat['status']) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400 font-medium">
            <ShieldAlert className="h-3.5 w-3.5" />
            Active
          </span>
        );
      case 'blocked':
        return (
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
            <ShieldCheck className="h-3.5 w-3.5" />
            Blocked
          </span>
        );
      case 'quarantined':
        return (
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Quarantined
          </span>
        );
      case 'encrypted':
        return (
          <span className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-400 font-medium">
            <Lock className="h-3.5 w-3.5" />
            Encrypted
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Section Header & Live Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Real-Time Threat Monitor
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Inspect live network anomalies, block hostile endpoints, or wrap unencrypted traffic in AES-256-GCM.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleMonitoring}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            {monitoringActive ? (
              <>
                <Pause className="h-4 w-4 text-slate-600 dark:text-slate-300" />
                Pause Live Feed
              </>
            ) : (
              <>
                <Play className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Resume Live Feed
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onSimulateThreat}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <PlusCircle className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            Test Detection
          </button>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={onBlockAllActive}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <ShieldBan className="h-4 w-4" />
              Neutralise All ({activeCount})
            </button>
          )}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          {(
            [
              { id: 'all', label: 'All Events' },
              { id: 'active', label: `Active (${activeCount})` },
              { id: 'critical', label: 'Critical' },
              { id: 'high', label: 'High' },
              { id: 'medium', label: 'Medium' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by app, domain, or IP…"
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Main Split: Threat List + Forensic Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
              <Activity className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
              {monitoringActive ? 'Inspecting live packets' : 'Feed paused'}
            </span>
            <span className="font-mono tabular-nums">{filteredThreats.length} events</span>
          </div>

          {filteredThreats.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                No matching network events
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Try clearing your search filter or click Test Detection to verify alert rules.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredThreats.map((threat) => {
                const isSelected = selectedThreat?.id === threat.id;
                return (
                  <li key={threat.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(threat.id)}
                      className={`w-full text-left px-5 py-4 transition-colors ${
                        isSelected
                          ? 'bg-blue-50/60 dark:bg-blue-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {threat.title}
                        </p>
                        <div className="text-xs shrink-0">{statusLabel(threat.status)}</div>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        {severityLabel(threat.severity)}
                        <span aria-hidden="true">·</span>
                        <span>{threat.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{threat.sourceApp}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{threat.destinationIp}</span>
                        <span aria-hidden="true">·</span>
                        <span>{threat.timestamp}</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Forensic Detail Panel */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          {selectedThreat ? (
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{selectedThreat.category}</span>
                  <span>{selectedThreat.timestamp}</span>
                </div>
                <h2 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-slate-50">
                  {selectedThreat.title}
                </h2>
                <div className="mt-2 flex items-center gap-2 text-xs">
                  {severityLabel(selectedThreat.severity)}
                  <span aria-hidden="true" className="text-slate-400">
                    ·
                  </span>
                  {statusLabel(selectedThreat.status)}
                </div>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  What this means in plain language
                </h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {selectedThreat.plainEnglishSummary}
                </p>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5 text-xs">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Source App</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 text-right">
                    {selectedThreat.sourceApp}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Destination</span>
                  <span className="font-mono text-slate-900 dark:text-slate-100 text-right break-all">
                    {selectedThreat.destinationDomain}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">IP &amp; Protocol</span>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100 text-right">
                    {selectedThreat.destinationIp} · {selectedThreat.protocol}
                    {selectedThreat.port > 0 ? `:${selectedThreat.port}` : ''}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Payload Volume</span>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {selectedThreat.bytesTransferred.toLocaleString()} bytes
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Technical Signature
                </p>
                <p className="mt-1 font-mono text-xs text-slate-800 dark:text-slate-200 break-words">
                  {selectedThreat.technicalSignature}
                </p>
              </div>

              <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => onBlockThreat(selectedThreat.id)}
                  disabled={selectedThreat.status === 'blocked'}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-100 px-4 py-2.5 text-sm font-medium text-white dark:text-slate-900 hover:opacity-90 transition-opacity disabled:opacity-45 whitespace-nowrap"
                >
                  <ShieldBan className="h-4 w-4" />
                  {selectedThreat.status === 'blocked' ? 'Endpoint Blocked' : 'Block Endpoint'}
                </button>
                <button
                  type="button"
                  onClick={() => onEncryptThreat(selectedThreat.id)}
                  disabled={selectedThreat.status === 'encrypted'}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-45 whitespace-nowrap"
                >
                  <Lock className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                  {selectedThreat.status === 'encrypted' ? 'Encrypted' : 'Encrypt Tunnel'}
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Select a network event to inspect packet telemetry and take action.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
