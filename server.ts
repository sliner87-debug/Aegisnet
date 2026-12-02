import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Live network latency & transport probe endpoint for WiFi Diagnostics
  app.get('/api/network/ping', (req, res) => {
    const forwardedProto = req.headers['x-forwarded-proto'];
    const isHttps =
      req.secure ||
      forwardedProto === 'https' ||
      (Array.isArray(forwardedProto) && forwardedProto.includes('https'));
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      serverTimestamp: Date.now(),
      transportSecure: isHttps,
      protocol: isHttps ? 'HTTPS / TLS 1.3' : 'HTTP (Local Dev Loopback)',
      httpVersion: req.httpVersion,
    });
  });

  // Generate comprehensive weekly privacy report with non-technical overview & in-depth technical findings
  app.post('/api/ai/privacy-report', async (req, res) => {
    try {
      const { snapshot } = req.body ?? {};
      if (!snapshot || typeof snapshot !== 'object') {
        res.status(400).json({ error: 'Missing security snapshot payload.' });
        return;
      }

      const ai = getGeminiClient();

      const prompt = `You are a senior mobile network security & privacy analyst for AegisNet.
Analyze the following 7-day device security telemetry snapshot and produce a comprehensive weekly privacy report.
Write clear, non-technical plain-English explanations for everyday mobile users alongside accurate technical details and concrete, actionable remediation steps.

Telemetry Snapshot (JSON):
${JSON.stringify(snapshot, null, 2)}

Requirements:
- Reference the exact threats, WiFi findings, disabled encryption rules, and tracker exposures present in the snapshot.
- Provide 3 to 5 prioritized findings in inDepthFindings. Every unresolved risk should be marked autoFixable: true with an appropriate targetActionType from: "block_threats", "harden_wifi_dns", "enable_encryption_rules", "quarantine_trackers", or "rotate_session_keys".
- Provide a concise autoFixCommandSummary describing the exact combined outcome if the user commands the AI to implement all fixes.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reportTitle: { type: Type.STRING },
              executiveSummary: { type: Type.STRING },
              riskPosture: { type: Type.STRING },
              plainEnglishHighlights: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    summary: { type: Type.STRING },
                    outcome: { type: Type.STRING },
                  },
                  required: ['title', 'summary', 'outcome'],
                },
              },
              inDepthFindings: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    category: { type: Type.STRING },
                    severity: { type: Type.STRING },
                    plainLanguageExplanation: { type: Type.STRING },
                    technicalDetail: { type: Type.STRING },
                    suggestedFix: { type: Type.STRING },
                    autoFixable: { type: Type.BOOLEAN },
                    targetActionType: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'title',
                    'category',
                    'severity',
                    'plainLanguageExplanation',
                    'technicalDetail',
                    'suggestedFix',
                    'autoFixable',
                    'targetActionType',
                  ],
                },
              },
              autoFixCommandSummary: { type: Type.STRING },
            },
            required: [
              'reportTitle',
              'executiveSummary',
              'riskPosture',
              'plainEnglishHighlights',
              'inDepthFindings',
              'autoFixCommandSummary',
            ],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json({
        generatedAt: new Date().toISOString(),
        report: parsed,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to generate AI privacy report.';
      console.error('AI privacy report error:', err);
      const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  // AI Auto-Fix Command Execution Plan
  app.post('/api/ai/apply-fixes', async (req, res) => {
    try {
      const { findings, userCommand, currentState } = req.body ?? {};
      if (!Array.isArray(findings)) {
        res.status(400).json({ error: 'Missing findings list for AI remediation.' });
        return;
      }

      const ai = getGeminiClient();

      const prompt = `You are the AegisNet automated security remediation engine.
The user issued the following remediation command at the end of their weekly privacy report:
Command: "${typeof userCommand === 'string' && userCommand.trim() ? userCommand.trim() : 'Implement all recommended security and privacy fixes immediately.'}"

Current open findings:
${JSON.stringify(findings, null, 2)}

Current system security configuration:
${JSON.stringify(currentState ?? {}, null, 2)}

Generate a concrete, step-by-step remediation execution manifest for AegisNet to apply immediately.
Each item in appliedFixes must specify a valid targetActionType from:
- "block_threats" (blocks active network threats and malicious endpoints)
- "harden_wifi_dns" (enables DNS-over-HTTPS, resolves WiFi security issues, isolates rogue APs)
- "enable_encryption_rules" (enables all automatic AES-256-GCM packet encryption rules)
- "quarantine_trackers" (blocks third-party tracking domains and telemetry beacons)
- "rotate_session_keys" (rotates AES-256-GCM encryption keys and hardens vault session)

Return structured JSON describing every fix executed and the plain-English verification outcome.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executionHeadline: { type: Type.STRING },
              verificationSummary: { type: Type.STRING },
              appliedFixes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    findingId: { type: Type.STRING },
                    actionLabel: { type: Type.STRING },
                    targetActionType: { type: Type.STRING },
                    technicalChange: { type: Type.STRING },
                    plainEnglishResult: { type: Type.STRING },
                    scoreGain: { type: Type.INTEGER },
                  },
                  required: [
                    'findingId',
                    'actionLabel',
                    'targetActionType',
                    'technicalChange',
                    'plainEnglishResult',
                    'scoreGain',
                  ],
                },
              },
            },
            required: ['executionHeadline', 'verificationSummary', 'appliedFixes'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json({
        executedAt: new Date().toISOString(),
        plan: parsed,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to execute AI remediation plan.';
      console.error('AI apply fixes error:', err);
      const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        watch: hmrDisabled ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`AegisNet server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
