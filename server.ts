import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

interface OfficialSyncRequestBody {
  exam: {
    id: string;
    name: string;
    shortName: string;
    conductingBody: string;
    registrationDeadline: string;
    examDate: string;
    applicationFee: string;
    minAge: number;
    maxAge: number;
    obcRelaxation?: number;
    scStRelaxation?: number;
    attemptsLimit: string;
    attemptsSummary?: string;
    syllabusSummary: string;
    officialWebsite: string;
  };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function sanitizeSafeHttpUrl(rawUrl: unknown, fallback: string): string {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return fallback;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return fallback;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return fallback;
    }
    return parsed.toString();
  } catch {
    return fallback;
  }
}

function extractDomain(urlStr: string): string {
  try {
    return new URL(urlStr).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

function sanitizeString(value: unknown, maxLen = 300): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function extractJsonBlock(rawText: string): Record<string, unknown> {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    const parsed = JSON.parse(candidate);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      const parsed = JSON.parse(candidate.slice(start, end + 1));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    }
  }
  throw new Error('Could not parse structured JSON from official sync response.');
}

async function runOfficialGroundedInteraction(
  ai: GoogleGenAI,
  prompt: string,
  systemInstruction: string,
) {
  try {
    return await ai.interactions.create({
      model: 'gemini-2.5-flash',
      input: prompt,
      system_instruction: systemInstruction,
      tools: [{ type: 'google_search' }],
      store: false,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('NOT_FOUND') || msg.includes('404') || msg.includes('not supported')) {
      return await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: systemInstruction,
        tools: [{ type: 'google_search' }],
        store: false,
      });
    }
    throw err;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'exam-atlas' });
  });

  // Self-Updating Official Sync Engine powered by Gemini API + Google Search Grounding
  app.post('/api/official-sync', async (req, res) => {
    try {
      const body = req.body as Partial<OfficialSyncRequestBody>;
      const rawExam = body?.exam;

      if (
        !rawExam ||
        typeof rawExam.id !== 'string' ||
        !rawExam.id.trim() ||
        typeof rawExam.name !== 'string' ||
        !rawExam.name.trim()
      ) {
        res.status(400).json({ error: 'A valid exam record is required for official sync.' });
        return;
      }

      const exam = {
        id: sanitizeString(rawExam.id, 80),
        name: sanitizeString(rawExam.name, 160),
        shortName: sanitizeString(rawExam.shortName || rawExam.name, 80),
        conductingBody: sanitizeString(rawExam.conductingBody, 160),
        registrationDeadline: sanitizeString(rawExam.registrationDeadline, 32),
        examDate: sanitizeString(rawExam.examDate, 32),
        applicationFee: sanitizeString(rawExam.applicationFee, 180),
        minAge: Number.isFinite(Number(rawExam.minAge)) ? Number(rawExam.minAge) : 18,
        maxAge: Number.isFinite(Number(rawExam.maxAge)) ? Number(rawExam.maxAge) : 32,
        attemptsLimit: sanitizeString(rawExam.attemptsLimit, 200),
        attemptsSummary: sanitizeString(rawExam.attemptsSummary, 300),
        syllabusSummary: sanitizeString(rawExam.syllabusSummary, 500),
        officialWebsite: sanitizeSafeHttpUrl(rawExam.officialWebsite, 'https://upsc.gov.in'),
      };

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable live official sync.',
        });
        return;
      }

      const todayIso = new Date().toISOString().slice(0, 10);
      const officialDomain = extractDomain(exam.officialWebsite);

      const prompt = [
        `Today's date is ${todayIso}.`,
        `Search the latest official Indian government / conducting body notification specifically from "${officialDomain || exam.officialWebsite}" for "${exam.name}" (${exam.shortName}), conducted by ${exam.conductingBody}.`,
        ``,
        `Current stored values in Exam Atlas:`,
        `- registrationDeadline (YYYY-MM-DD): ${exam.registrationDeadline}`,
        `- examDate (YYYY-MM-DD): ${exam.examDate}`,
        `- applicationFee: ${exam.applicationFee}`,
        `- ageLimit (General min-max): ${exam.minAge}-${exam.maxAge}`,
        `- attemptsPolicy summary: ${exam.attemptsSummary || exam.attemptsLimit}`,
        `- syllabusSummary: ${exam.syllabusSummary}`,
        `- officialWebsite: ${exam.officialWebsite}`,
        ``,
        `Compare ONLY against verified official announcements from ${officialDomain || exam.officialWebsite} or official government gazettes. Do NOT guess or fabricate dates from coaching blogs.`,
        `Return ONLY a valid JSON object matching this exact structure (no markdown outside JSON):`,
        `{`,
        `  "checkedDate": "${todayIso}",`,
        `  "hasChanges": true | false,`,
        `  "noticeTitle": "Official notification or calendar title",`,
        `  "officialSourceUrl": "Direct official portal or PDF URL",`,
        `  "registrationDeadline": "YYYY-MM-DD or null if unchanged/unannounced",`,
        `  "examDate": "YYYY-MM-DD or null if unchanged/unannounced",`,
        `  "applicationFee": "Updated category-wise fee string or null if unchanged",`,
        `  "ageLimit": { "minAge": number, "maxAge": number, "obcRelaxation": number, "scStRelaxation": number } | null,`,
        `  "attemptsPolicy": {`,
        `    "type": "capped" | "age-only" | "unlimited",`,
        `    "whatCountsAsAttempt": "Plain-English rule if changed",`,
        `    "byCategory": {`,
        `      "General": { "maxAttempts": number | null, "upperAge": number | null },`,
        `      "EWS": { "maxAttempts": number | null, "upperAge": number | null },`,
        `      "OBC": { "maxAttempts": number | null, "upperAge": number | null },`,
        `      "SC": { "maxAttempts": number | null, "upperAge": number | null },`,
        `      "ST": { "maxAttempts": number | null, "upperAge": number | null },`,
        `      "PwBD_UR_EWS": { "maxAttempts": number | null, "upperAge": number | null },`,
        `      "PwBD_OBC": { "maxAttempts": number | null, "upperAge": number | null },`,
        `      "PwBD_SC_ST": { "maxAttempts": number | null, "upperAge": number | null }`,
        `    }`,
        `  } | null,`,
        `  "syllabusOrPatternChanges": "Concise 1-sentence plain-English note if official pattern/syllabus changed, else null",`,
        `  "changesSummary": [`,
        `    {`,
        `      "field": "registrationDeadline" | "examDate" | "applicationFee" | "ageLimit" | "attemptsPolicy" | "syllabusOrPatternChanges",`,
        `      "label": "Human-readable field name",`,
        `      "oldValue": "Previous value",`,
        `      "newValue": "New verified official value",`,
        `      "summary": "Crisp 1-line official change summary (e.g. SBI PO 2026: General/EWS attempts updated from 4 to 6)"`,
        `    }`,
        `  ]`,
        `}`,
        `If all stored fields match the latest official announcement or no newer official notice is published yet, set "hasChanges": false, leave unchanged fields as null, and return an empty "changesSummary" array.`,
      ].join('\n');

      const systemInstruction = `You are the Official Sync Engine for Exam Atlas, an Indian Career & Exam Decision Guide. Rely strictly on official Indian exam portals (upsc.gov.in, ssc.gov.in, ibps.in, sbi.co.in, rbi.org.in, icai.org, rrbcdg.gov.in, nta.ac.in, etc.) via Google Search grounding. Prioritize ${officialDomain || exam.officialWebsite}. Never invent unverified dates or coaching rumors. Output strictly valid JSON.`;

      const interaction = await runOfficialGroundedInteraction(ai, prompt, systemInstruction);

      const sources: Array<{ url: string; title?: string }> = [];
      const seenUrls = new Set<string>();
      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url && !seenUrls.has(ann.url)) {
                  const safeUrl = sanitizeSafeHttpUrl(ann.url, '');
                  if (safeUrl) {
                    seenUrls.add(safeUrl);
                    sources.push({ url: safeUrl, title: ann.title });
                  }
                }
              }
            }
          }
        }
      }

      const rawText = interaction.output_text?.trim() ?? '';
      if (!rawText) {
        res.status(502).json({ error: 'Official sync returned an empty response.' });
        return;
      }

      const parsed = extractJsonBlock(rawText);
      const safeOfficialSourceUrl = sanitizeSafeHttpUrl(
        parsed.officialSourceUrl,
        sources[0]?.url || exam.officialWebsite,
      );

      res.json({
        examId: exam.id,
        checkedDate: sanitizeString(parsed.checkedDate, 20) || todayIso,
        hasChanges: Boolean(parsed.hasChanges),
        noticeTitle:
          sanitizeString(parsed.noticeTitle, 180) ||
          sources[0]?.title ||
          `${exam.shortName} Official Portal`,
        officialSourceUrl: safeOfficialSourceUrl,
        registrationDeadline:
          typeof parsed.registrationDeadline === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(parsed.registrationDeadline.trim())
            ? parsed.registrationDeadline.trim()
            : null,
        examDate:
          typeof parsed.examDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.examDate.trim())
            ? parsed.examDate.trim()
            : null,
        applicationFee:
          typeof parsed.applicationFee === 'string' && parsed.applicationFee.trim()
            ? parsed.applicationFee.trim().slice(0, 180)
            : null,
        ageLimit:
          parsed.ageLimit && typeof parsed.ageLimit === 'object' ? parsed.ageLimit : null,
        attemptsPolicy:
          parsed.attemptsPolicy && typeof parsed.attemptsPolicy === 'object'
            ? parsed.attemptsPolicy
            : null,
        syllabusOrPatternChanges:
          typeof parsed.syllabusOrPatternChanges === 'string' &&
          parsed.syllabusOrPatternChanges.trim()
            ? parsed.syllabusOrPatternChanges.trim().slice(0, 400)
            : null,
        changesSummary: Array.isArray(parsed.changesSummary) ? parsed.changesSummary : [],
        sources,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unexpected server error while syncing official notices.';
      const status =
        message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({ error: message });
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Exam Atlas server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Exam Atlas server:', err);
  process.exit(1);
});
