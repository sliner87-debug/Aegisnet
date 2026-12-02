import React, { useState } from 'react';
import { KeyRound, Lock, RefreshCw, Send, ShieldCheck } from 'lucide-react';
import type { EncryptedPacketRecord, EncryptionRule } from '../types/security';

interface PacketEncryptionViewProps {
  rules: EncryptionRule[];
  recentPackets: EncryptedPacketRecord[];
  keyFingerprint: string;
  keyCreatedAt: string;
  onToggleRule: (ruleId: string) => void;
  onEnableAllRules: () => void;
  onRotateKey: () => void;
  onEncryptCustomPayload: (app: string, category: string, payload: string) => Promise<void>;
}

export const PacketEncryptionView: React.FC<PacketEncryptionViewProps> = ({
  rules,
  recentPackets,
  keyFingerprint,
  keyCreatedAt,
  onToggleRule,
  onEnableAllRules,
  onRotateKey,
  onEncryptCustomPayload,
}) => {
  const [samplePayload, setSamplePayload] = useState(
    'POST /v2/transfer {"account":"****4821","token":"sess_99a1c","amount":420.00}'
  );
  const [sampleApp, setSampleApp] = useState('Northstar Banking');
  const [encrypting, setEncrypting] = useState(false);

  const disabledCount = rules.filter((r) => !r.enabled).length;

  const handleTestEncrypt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!samplePayload.trim()) return;
    setEncrypting(true);
    try {
      await onEncryptCustomPayload(sampleApp, 'Finance', samplePayload.trim());
    } finally {
      setEncrypting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Automatic Packet Encryption
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Sensitive payloads are encrypted automatically using real browser Web Crypto AES-256-GCM before leaving your device.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRotateKey}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            Rotate 256-Bit Key
          </button>

          {disabledCount > 0 && (
            <button
              type="button"
              onClick={onEnableAllRules}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="h-4 w-4" />
              Enable All Rules
            </button>
          )}
        </div>
      </div>

      {/* Active Cipher Key Summary */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Active Session Key Fingerprint · AES-256-GCM (Web Crypto)
            </p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 dark:text-slate-50">
              {keyFingerprint || 'Generating key…'}
            </p>
          </div>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
          Rotated {new Date(keyCreatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Auto-Encrypt Policies */}
        <section className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
          <div className="px-6 py-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Automatic Encryption Rules
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {rules.filter((r) => r.enabled).length}/{rules.length} active
            </span>
          </div>

          {rules.map((rule) => (
            <div key={rule.id} className="px-6 py-4 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {rule.name}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    · {rule.cipher}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {rule.description}
                </p>
                <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {rule.packetsEncryptedCount.toLocaleString()} packets shielded
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={rule.enabled}
                aria-label={`Toggle ${rule.name}`}
                onClick={() => onToggleRule(rule.id)}
                className={`relative mt-1 inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  rule.enabled ? 'bg-blue-700' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                    rule.enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </section>

        {/* Live AES-256-GCM Inspector + Test Encryptor */}
        <section className="lg:col-span-6 space-y-6">
          <form
            onSubmit={handleTestEncrypt}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Verify Live AES-256-GCM Packet Sealing
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Test the live Web Crypto engine on any sample payload to inspect the generated 96-bit IV and ciphertext envelope.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-1">
                <label
                  htmlFor="sample-app"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Source App
                </label>
                <input
                  id="sample-app"
                  type="text"
                  value={sampleApp}
                  onChange={(e) => setSampleApp(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="sample-payload"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Sensitive Outgoing Payload
                </label>
                <input
                  id="sample-payload"
                  type="text"
                  value={samplePayload}
                  onChange={(e) => setSamplePayload(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={encrypting}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-100 px-4 py-2 text-sm font-medium text-white dark:text-slate-900 hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap"
            >
              <Send className="h-4 w-4" />
              {encrypting ? 'Encrypting…' : 'Encrypt Packet Now'}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Recent Encrypted Packets
                </h2>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {recentPackets.length} sealed
              </span>
            </div>

            <ul className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto">
              {recentPackets.map((pkt) => (
                <li key={pkt.id} className="px-6 py-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {pkt.app}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      {pkt.encryptionTimeMs} ms · {pkt.originalSizeBytes} B
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{pkt.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{pkt.destination}</span>
                    <span aria-hidden="true">·</span>
                    <span>{pkt.timestamp}</span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 rounded-lg px-3 py-2 break-all">
                    IV {pkt.ivHex} · {pkt.ciphertextPreview}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
};
