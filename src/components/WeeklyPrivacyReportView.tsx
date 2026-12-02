import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  ExternalLink,
  FileText,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { User } from 'firebase/auth';
import type {
  AiPrivacyReport,
  AiRemediationExecution,
  DriveSavedFile,
  TrackerExposure,
  WeeklyDailyMetric,
} from '../types/security';
import { GoogleSignInButton } from './GoogleSignInButton';

interface WeeklyPrivacyReportViewProps {
  privacyScore: number;
  weeklyMetrics: WeeklyDailyMetric[];
  trackers: TrackerExposure[];
  report: AiPrivacyReport | null;
  isGeneratingReport: boolean;
  reportError: string | null;
  remediation: AiRemediationExecution | null;
  isApplyingFixes: boolean;
  remediationError: string | null;
  unresolvedIssuesCount: number;
  driveUser: User | null;
  driveConnected: boolean;
  isDriveLoggingIn: boolean;
  driveFiles: DriveSavedFile[];
  driveStatusMessage: string | null;
  onGenerateReport: () => void;
  onApplyAllFixes: (customCommand: string) => void;
  onToggleTrackerBlock: (trackerId: string) => void;
  onConnectDrive: () => void;
  onDisconnectDrive: () => void;
  onRequestSaveReportToDrive: () => void;
  onRequestDeleteDriveFile: (file: DriveSavedFile) => void;
}

export const WeeklyPrivacyReportView: React.FC<WeeklyPrivacyReportViewProps> = ({
  privacyScore,
  weeklyMetrics,
  trackers,
  report,
  isGeneratingReport,
  reportError,
  remediation,
  isApplyingFixes,
  remediationError,
  unresolvedIssuesCount,
  driveUser,
  driveConnected,
  isDriveLoggingIn,
  driveFiles,
  driveStatusMessage,
  onGenerateReport,
  onApplyAllFixes,
  onToggleTrackerBlock,
  onConnectDrive,
  onDisconnectDrive,
  onRequestSaveReportToDrive,
  onRequestDeleteDriveFile,
}) => {
  const [expandedFindingId, setExpandedFindingId] = useState<string | null>(null);
  const [commandInput, setCommandInput] = useState(
    'Implement all recommended fixes: block active threats, enable encrypted DNS-over-HTTPS, turn on all AES-256 encryption rules, and quarantine trackers.'
  );

  const totalWeeklyBlocked = weeklyMetrics.reduce((s, d) => s + d.threatsBlocked, 0);
  const totalWeeklyTrackers = weeklyMetrics.reduce((s, d) => s + d.trackersStopped, 0);
  const totalWeeklyEncrypted = weeklyMetrics.reduce((s, d) => s + d.packetsEncrypted, 0);

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onApplyAllFixes(commandInput);
  };

  return (
    <div className="space-y-8">
      {/* Header & Top Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Weekly Privacy Report
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Visual privacy summary for everyday clarity, in-depth technical findings, Google Drive backup, and one-command AI remediation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onGenerateReport}
            disabled={isGeneratingReport}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {isGeneratingReport ? (
              <Loader2 className="h-4 w-4 animate-spin text-blue-700 dark:text-blue-400" />
            ) : (
              <RefreshCw className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            )}
            {isGeneratingReport ? 'Analyzing Week…' : report ? 'Refresh AI Report' : 'Generate AI Report'}
          </button>

          {driveConnected ? (
            <button
              type="button"
              onClick={onRequestSaveReportToDrive}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <CloudUpload className="h-4 w-4" />
              Save to Google Drive
            </button>
          ) : (
            <GoogleSignInButton
              onClick={onConnectDrive}
              disabled={isDriveLoggingIn}
              label={isDriveLoggingIn ? 'Connecting…' : 'Connect Google Drive'}
            />
          )}
        </div>
      </div>

      {/* Non-Technical Visual Dashboard Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Weekly Privacy Score</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {privacyScore}
            <span className="text-base font-normal text-slate-400"> / 100</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {unresolvedIssuesCount === 0
              ? 'All weekly findings resolved'
              : `${unresolvedIssuesCount} open items can be fixed automatically`}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Threats &amp; Trackers Stopped</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {(totalWeeklyBlocked + totalWeeklyTrackers).toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {totalWeeklyBlocked} network threats · {totalWeeklyTrackers} ad/location trackers
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Sensitive Packets Shielded</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {totalWeeklyEncrypted.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Protected with AES-256-GCM over the past 7 days
          </p>
        </div>
      </section>

      {/* Intuitive Visualizations: 7-Day Threat & Tracker Chart + Tracker Exposure Table */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Daily Privacy Defense Breakdown
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Trackers stopped and network threats neutralised each day this week
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyMetrics} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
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
                <Bar
                  dataKey="trackersStopped"
                  name="Trackers Stopped"
                  fill="#1D4ED8"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="threatsBlocked"
                  name="Network Threats"
                  fill="#0F172A"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Top Data Trackers This Week
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 mb-4">
              Third-party data collectors attempting to read device identifiers
            </p>

            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {trackers.map((trk) => (
                <li key={trk.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {trk.company}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {trk.category} · <span className="font-mono tabular-nums">{trk.attempts}</span> pings
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {trk.dataRequested}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleTrackerBlock(trk.id)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      trk.blocked
                        ? 'border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                        : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {trk.blocked ? 'Blocked' : 'Block'}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* In-Depth AI Weekly Privacy Report */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <FileText className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
              <span>In-Depth Weekly Analysis</span>
              {report && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Updated {new Date(report.generatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </>
              )}
            </div>
            <h2 className="mt-1.5 text-xl font-bold text-slate-900 dark:text-slate-50">
              {report ? report.reportTitle : 'Weekly Privacy & Network Audit'}
            </h2>
          </div>

          {report && (
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Posture: <strong className="text-slate-900 dark:text-slate-100">{report.riskPosture}</strong>
            </span>
          )}
        </div>

        {reportError && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Unable to generate AI report</p>
              <p className="mt-0.5 text-xs">{reportError}</p>
            </div>
          </div>
        )}

        {isGeneratingReport && !report && (
          <div className="py-12 flex flex-col items-center justify-center text-center gap-3">
            <Loader2 className="h-7 w-7 animate-spin text-blue-700 dark:text-blue-400" />
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Synthesizing your 7-day threats, WiFi diagnostics, and encryption audit…
            </p>
          </div>
        )}

        {!report && !isGeneratingReport && (
          <div className="py-10 text-center space-y-4">
            <p className="max-w-lg mx-auto text-sm text-slate-600 dark:text-slate-300">
              Generate a tailored weekly privacy report that translates network telemetry into plain English and pairs every technical vulnerability with a concrete fix.
            </p>
            <button
              type="button"
              onClick={onGenerateReport}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors"
            >
              <Wand2 className="h-4 w-4" />
              Generate In-Depth Weekly Report
            </button>
          </div>
        )}

        {report && (
          <div className="space-y-8">
            {/* Plain-English Executive Summary */}
            <div className="space-y-4">
              <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-200">
                {report.executiveSummary}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                {report.plainEnglishHighlights.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-1.5"
                  >
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.summary}
                    </p>
                    <p className="text-xs font-medium text-blue-700 dark:text-blue-400 pt-1">
                      {item.outcome}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* In-Depth Technical Findings & Suggested Fixes */}
            <div className="space-y-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Detailed Findings &amp; Recommended Fixes
              </h3>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                {report.inDepthFindings.map((finding) => {
                  const isOpen = expandedFindingId === finding.id;
                  return (
                    <div key={finding.id} className="bg-white dark:bg-slate-900">
                      <button
                        type="button"
                        onClick={() => setExpandedFindingId(isOpen ? null : finding.id)}
                        className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span
                              className={
                                finding.resolved
                                  ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                                  : finding.severity.toLowerCase() === 'critical'
                                    ? 'font-semibold text-red-600 dark:text-red-400'
                                    : finding.severity.toLowerCase() === 'high'
                                      ? 'font-semibold text-amber-700 dark:text-amber-400'
                                      : 'font-medium text-slate-600 dark:text-slate-300'
                              }
                            >
                              {finding.resolved ? 'Fixed' : finding.severity}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{finding.category}</span>
                            {finding.autoFixable && !finding.resolved && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-blue-700 dark:text-blue-400">AI Auto-Fixable</span>
                              </>
                            )}
                          </div>
                          <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {finding.title}
                          </p>
                        </div>

                        {isOpen ? (
                          <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                        )}
                      </button>

                      {isOpen && (
                        <div className="px-5 pb-5 pt-1 space-y-3 border-t border-slate-100 dark:border-slate-800">
                          <div>
                            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                              Plain-English Impact
                            </p>
                            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                              {finding.plainLanguageExplanation}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                              Technical Evidence
                            </p>
                            <p className="mt-1 font-mono text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 rounded-lg p-3">
                              {finding.technicalDetail}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                              Suggested Fix
                            </p>
                            <p className="mt-1 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                              {finding.suggestedFix}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Google Drive Sync Panel inside Report */}
        <div className="border-t border-slate-100 dark:border-slate-800 pt-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Google Drive Report Archive
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {driveConnected && driveUser
                  ? `Connected as ${driveUser.email ?? driveUser.displayName ?? 'Google Account'} · Scoped to AegisNet files only`
                  : 'Save weekly privacy reports directly to your Google Drive for cross-device records.'}
              </p>
            </div>

            {driveConnected && (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onRequestSaveReportToDrive}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/50 px-3.5 py-1.5 text-xs font-medium text-blue-800 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors whitespace-nowrap shrink-0"
                >
                  <CloudUpload className="h-3.5 w-3.5" />
                  Save Snapshot
                </button>
                <button
                  type="button"
                  onClick={onDisconnectDrive}
                  className="min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>

          {driveStatusMessage && (
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {driveStatusMessage}
            </p>
          )}

          {driveConnected && driveFiles.length > 0 && (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
              {driveFiles.map((file) => (
                <li
                  key={file.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                      {file.name}
                    </p>
                    {file.createdTime && (
                      <p className="text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                        {new Date(file.createdTime).toLocaleString()}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {file.webViewLink && (
                      <a
                        href={file.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        Open
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onRequestDeleteDriveFile(file)}
                      aria-label={`Delete ${file.name} from Google Drive`}
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* End-of-Report AI Auto-Fix Command Bar */}
      <section className="rounded-2xl border border-blue-200 dark:border-blue-900/70 bg-slate-900 dark:bg-slate-900 text-white p-6 md:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                AI One-Command Remediation
              </h2>
              <p className="mt-0.5 text-sm text-slate-300">
                {report?.autoFixCommandSummary ||
                  'Direct the AI security engine to implement every recommended fix from this weekly report automatically.'}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleCommandSubmit} className="space-y-3">
          <label htmlFor="ai-fix-command" className="block text-xs font-medium text-slate-300">
            Remediation Command
          </label>
          <div className="flex flex-col md:flex-row gap-3">
            <input
              id="ai-fix-command"
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              className="flex-1 min-h-[48px] rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isApplyingFixes}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 px-6 py-3 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {isApplyingFixes ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Implementing Fixes…
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" />
                  Implement All Fixes
                </>
              )}
            </button>
          </div>
        </form>

        {remediationError && (
          <div className="rounded-xl border border-red-800 bg-red-950/60 p-3.5 text-xs text-red-200">
            {remediationError}
          </div>
        )}

        {remediation && (
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-400">
                <ShieldCheck className="h-5 w-5" />
                <h3 className="text-sm font-semibold">{remediation.executionHeadline}</h3>
              </div>
              <span className="font-mono text-xs text-slate-400">
                {new Date(remediation.executedAt).toLocaleTimeString()}
              </span>
            </div>

            <p className="text-xs leading-relaxed text-slate-300">
              {remediation.verificationSummary}
            </p>

            <ul className="divide-y divide-slate-800">
              {remediation.appliedFixes.map((fix, idx) => (
                <li key={idx} className="py-3 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-medium text-white">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      {fix.actionLabel}
                    </span>
                    <span className="font-mono text-xs text-emerald-400 tabular-nums shrink-0">
                      +{fix.scoreGain} pts
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 pl-6">{fix.plainEnglishResult}</p>
                  <p className="font-mono text-[11px] text-slate-400 pl-6">{fix.technicalChange}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
};
