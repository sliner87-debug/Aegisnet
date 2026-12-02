import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CloudUpload,
  Fingerprint,
  KeyRound,
  Lock,
  Search,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import {
  checkBiometricCapability,
  clearBiometricEnrollment,
  enrollBiometricPasskey,
  setVaultPasscode,
  verifyBiometricPasskey,
  verifyVaultPasscode,
  type BiometricCapability,
} from '../lib/biometricAuth';
import type { SensitiveVaultLog } from '../types/security';

interface BiometricVaultViewProps {
  logs: SensitiveVaultLog[];
  unlocked: boolean;
  onUnlock: (method: string) => void;
  onLock: () => void;
  unlockMethod: string | null;
  driveConnected: boolean;
  onConnectDrive: () => void;
  onRequestSaveLogsToDrive: () => void;
}

export const BiometricVaultView: React.FC<BiometricVaultViewProps> = ({
  logs,
  unlocked,
  onUnlock,
  onLock,
  unlockMethod,
  driveConnected,
  onConnectDrive,
  onRequestSaveLogsToDrive,
}) => {
  const [capability, setCapability] = useState<BiometricCapability | null>(null);
  const [authMode, setAuthMode] = useState<'biometric' | 'passcode'>('biometric');
  const [pinInput, setPinInput] = useState('');
  const [newPinMode, setNewPinMode] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>('all');

  const refreshCapability = async () => {
    const cap = await checkBiometricCapability();
    setCapability(cap);
  };

  useEffect(() => {
    refreshCapability();
  }, []);

  const handleEnrollBiometrics = async () => {
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await enrollBiometricPasskey('AegisNet Device Owner');
      if (res.ok) {
        setStatusMessage('Device biometric passkey registered. Unlocking vault…');
        await refreshCapability();
        onUnlock('WebAuthn Biometric Passkey');
      } else {
        setErrorMessage(
          `${res.error ?? 'Biometric prompt unavailable in this preview frame.'} Switch to Device Passcode below to unlock.`
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyBiometrics = async () => {
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await verifyBiometricPasskey();
      if (res.ok) {
        onUnlock('WebAuthn Biometric Verification');
      } else {
        setErrorMessage(
          `${res.error ?? 'Biometric verification did not complete.'} You can retry or use your Device Passcode.`
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    if (pinInput.trim().length < 4) {
      setErrorMessage('Enter at least 4 digits for the vault passcode.');
      return;
    }

    setBusy(true);
    try {
      if (newPinMode) {
        await setVaultPasscode(pinInput);
        await refreshCapability();
        setNewPinMode(false);
        setPinInput('');
        setStatusMessage('Custom vault passcode saved with SHA-256 verification.');
        onUnlock('Device Vault Passcode');
      } else {
        const valid = await verifyVaultPasscode(pinInput);
        if (valid) {
          setPinInput('');
          onUnlock('Device Vault Passcode');
        } else {
          setErrorMessage('Incorrect passcode. Default demo passcode is 246810, or set a custom PIN.');
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResetBiometric = async () => {
    clearBiometricEnrollment();
    await refreshCapability();
    setStatusMessage('Stored biometric credential cleared from this browser.');
  };

  const filteredLogs = logs.filter((log) => {
    if (selectedClass !== 'all' && log.classification !== selectedClass) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      log.app.toLowerCase().includes(q) ||
      log.endpoint.toLowerCase().includes(q) ||
      log.payloadExcerpt.toLowerCase().includes(q) ||
      log.actionTaken.toLowerCase().includes(q)
    );
  });

  if (!unlocked) {
    return (
      <div className="max-w-xl mx-auto py-4 space-y-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8 space-y-6">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400">
              <Lock className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                Sensitive Logs Vault Locked
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Authenticate with Face ID, Touch ID, Windows Hello, or your SHA-256 device passcode to inspect raw packet forensics and credential intercepts.
              </p>
            </div>
          </div>

          {/* Auth Mode Switcher */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setAuthMode('biometric');
                setErrorMessage(null);
              }}
              className={`flex-1 min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                authMode === 'biometric'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Biometric Passkey (WebAuthn)
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('passcode');
                setErrorMessage(null);
              }}
              className={`flex-1 min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                authMode === 'passcode'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Device Passcode
            </button>
          </div>

          {authMode === 'biometric' ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
                <div className="flex justify-between">
                  <span>WebAuthn API</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                    {capability?.webAuthnSupported ? 'Available' : 'Unsupported'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Platform Biometrics (Touch ID / Face ID / Hello)</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                    {capability?.platformAuthenticatorAvailable ? 'Detected' : 'Hardware fallback ready'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Enrolled Credential</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                    {capability?.hasEnrolledBiometric ? 'Registered' : 'Not enrolled yet'}
                  </span>
                </div>
              </div>

              {capability?.inSandboxedFrame && (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Note: Embedded preview iframes may restrict hardware biometric prompts by browser policy. If your browser blocks the biometric prompt, open the app directly or use Device Passcode mode.
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                {capability?.hasEnrolledBiometric ? (
                  <>
                    <button
                      type="button"
                      onClick={handleVerifyBiometrics}
                      disabled={busy}
                      className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 transition-colors disabled:opacity-60"
                    >
                      <Fingerprint className="h-5 w-5" />
                      {busy ? 'Verifying…' : 'Unlock with Biometrics'}
                    </button>
                    <button
                      type="button"
                      onClick={handleResetBiometric}
                      disabled={busy}
                      className="min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      Re-enroll
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleEnrollBiometrics}
                    disabled={busy}
                    className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 transition-colors disabled:opacity-60"
                  >
                    <Fingerprint className="h-5 w-5" />
                    {busy ? 'Waiting for Device Biometrics…' : 'Enroll & Unlock with Biometrics'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handlePasscodeSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="vault-pin"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {newPinMode
                    ? 'Create a New Device Passcode (4–8 digits)'
                    : 'Enter Vault Passcode'}
                </label>
                <input
                  id="vault-pin"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder={newPinMode ? 'Enter new PIN…' : 'Default demo PIN: 246810'}
                  className="w-full min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 font-mono text-base tracking-widest text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-100 px-5 py-3 text-sm font-semibold text-white dark:text-slate-900 hover:opacity-90 transition-opacity disabled:opacity-60"
                >
                  <KeyRound className="h-4 w-4" />
                  {newPinMode ? 'Save Passcode & Unlock' : 'Unlock Sensitive Logs'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewPinMode((prev) => !prev);
                    setErrorMessage(null);
                  }}
                  className="min-h-[44px] px-3 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                >
                  {newPinMode ? 'Use existing PIN' : 'Set custom PIN'}
                </button>
              </div>
            </form>
          )}

          {statusMessage && (
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {statusMessage}
            </p>
          )}

          {errorMessage && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
            <Unlock className="h-3.5 w-3.5" />
            <span>Vault Unlocked · Verified via {unlockMethod ?? 'Biometrics'}</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Sensitive Forensic Logs
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Raw packet intercepts, redacted credential leaks, and SHA-256 verified network audit records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {driveConnected ? (
            <button
              type="button"
              onClick={onRequestSaveLogsToDrive}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <CloudUpload className="h-4 w-4 text-blue-700 dark:text-blue-400" />
              Backup Logs to Drive
            </button>
          ) : (
            <button
              type="button"
              onClick={onConnectDrive}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <CloudUpload className="h-4 w-4 text-blue-700 dark:text-blue-400" />
              Connect Google Drive
            </button>
          )}

          <button
            type="button"
            onClick={onLock}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-100 px-4 py-2 text-sm font-medium text-white dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <Lock className="h-4 w-4" />
            Lock Vault
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          {[
            'all',
            'Credential Intercept',
            'DNS Query Audit',
            'Raw Packet Forensics',
            'Auth Token Shield',
          ].map((cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => setSelectedClass(cls)}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                selectedClass === cls
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {cls === 'all' ? 'All Records' : cls}
            </button>
          ))}
        </div>

        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search forensic records…"
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Forensic Log Records */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
        {filteredLogs.length === 0 ? (
          <div className="p-10 text-center">
            <ShieldCheck className="mx-auto h-9 w-9 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
              No forensic logs match your current filter
            </p>
          </div>
        ) : (
          filteredLogs.map((log) => (
            <article key={log.id} className="p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span
                    className={
                      log.severity === 'critical'
                        ? 'font-semibold text-red-600 dark:text-red-400'
                        : log.severity === 'high'
                          ? 'font-semibold text-amber-700 dark:text-amber-400'
                          : 'font-medium text-slate-700 dark:text-slate-300'
                    }
                  >
                    {log.severity.toUpperCase()}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {log.classification}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{log.app}</span>
                </div>
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {log.timestamp}
                </span>
              </div>

              <p className="font-mono text-xs text-slate-800 dark:text-slate-200 break-all">
                {log.endpoint}
              </p>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 font-mono text-xs text-slate-700 dark:text-slate-300 break-words">
                {log.payloadExcerpt}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Action: {log.actionTaken}</span>
                <span className="font-mono">SHA-256 {log.sha256Fingerprint.slice(0, 16)}…</span>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
};
