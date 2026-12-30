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

interface CheckUpdatesRequestBody {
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
    syllabusSummary: string;
    officialWebsite: string;
  };
}

interface ProposedFieldDiff {
  field:
    | 'registrationDeadline'
    | 'examDate'
    | 'applicationFee'
    | 'ageRange'
    | 'syllabusSummary'
    | 'officialWebsite';
  label: string;
  oldValue: string;
  proposedValue: string;
  reason: string;
  sourceUrl?: string;
  sourceTitle?: string;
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

function extractJsonBlock(rawText: string): unknown {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error('Could not parse structured JSON from official update response.');
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'exam-atlas' });
  });

  // Self-Updating Official Check Layer powered by Gemini Interactions API + Google Search Grounding
  app.post('/api/check-official-updates', async (req, res) => {
    try {
      const body = req.body as Partial<CheckUpdatesRequestBody>;
      const exam = body?.exam;

      if (!exam || typeof exam.name !== 'string' || !exam.name.trim()) {
        res.status(400).json({ error: 'A valid exam record is required to check official updates.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to run live official scans.',
        });
        return;
      }

      const todayIso = new Date().toISOString().slice(0, 10);
      const currentAgeRange = `${exam.minAge}-${exam.maxAge}`;

      const prompt = [
        `Today's date is ${todayIso}.`,
        `Check the latest official Indian recruitment notification and exam calendar for "${exam.name}" (${exam.shortName}), conducted by ${exam.conductingBody}.`,
        `Official portal on record: ${exam.officialWebsite}.`,
        ``,
        `Current stored values in Exam Atlas:`,
        `- registrationDeadline (YYYY-MM-DD): ${exam.registrationDeadline}`,
        `- examDate (YYYY-MM-DD): ${exam.examDate}`,
        `- applicationFee: ${exam.applicationFee}`,
        `- ageRange (General min-max): ${currentAgeRange}`,
        `- syllabusSummary: ${exam.syllabusSummary}`,
        `- officialWebsite: ${exam.officialWebsite}`,
        ``,
        `Search official Indian government / conducting body portals for the latest cycle updates (dates, registration deadlines, age limits, fee revisions, or pattern/syllabus notices).`,
        `Return ONLY a valid JSON object matching this exact schema (no markdown commentary outside the JSON):`,
        `{`,
        `  "summary": "1-2 sentence plain-English audit summary",`,
        `  "checkedDate": "${todayIso}",`,
        `  "diffs": [`,
        `    {`,
        `      "field": "registrationDeadline" | "examDate" | "applicationFee" | "ageRange" | "syllabusSummary" | "officialWebsite",`,
        `      "label": "Human readable field label",`,
        `      "oldValue": "Current value from record",`,
        `      "proposedValue": "Updated value (use YYYY-MM-DD for dates, or 'min-max' like '21-32' for ageRange)",`,
        `      "reason": "Concise explanation citing the latest official notice or calendar",`,
        `      "sourceUrl": "Official URL if available",`,
        `      "sourceTitle": "Official source title"`,
        `    }`,
        `  ]`,
        `}`,
        `If all fields appear consistent with the latest official calendar, return an empty "diffs" array and note that in "summary".`,
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You are an accurate Indian competitive exam notification auditor for Exam Atlas. Rely strictly on official government portals (upsc.gov.in, ssc.gov.in, ibps.in, rbi.org.in, rrbcdg.gov.in, gate, nta.ac.in, etc.) via Google Search grounding. Never invent unofficial coaching dates. Return strictly valid JSON.',
        tools: [{ type: 'google_search' }],
        store: false,
      });

      const sources: Array<{ url: string; title?: string }> = [];
      const seenUrls = new Set<string>();
      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url && !seenUrls.has(ann.url)) {
                  seenUrls.add(ann.url);
                  sources.push({ url: ann.url, title: ann.title });
                }
              }
            }
          }
        }
      }

      const rawText = interaction.output_text?.trim() ?? '';
      if (!rawText) {
        res.status(502).json({ error: 'The official update check returned an empty response.' });
        return;
      }

      const parsed = extractJsonBlock(rawText) as {
        summary?: string;
        checkedDate?: string;
        diffs?: ProposedFieldDiff[];
      };

      const validFields = new Set([
        'registrationDeadline',
        'examDate',
        'applicationFee',
        'ageRange',
        'syllabusSummary',
        'officialWebsite',
      ]);

      const diffs: ProposedFieldDiff[] = Array.isArray(parsed.diffs)
        ? parsed.diffs
            .filter(
              (d) =>
                d &&
                typeof d.field === 'string' &&
                validFields.has(d.field) &&
                typeof d.proposedValue === 'string' &&
                d.proposedValue.trim().length > 0 &&
                d.proposedValue.trim() !== String(d.oldValue ?? '').trim(),
            )
            .map((d) => ({
              field: d.field,
              label: d.label || d.field,
              oldValue: String(d.oldValue ?? ''),
              proposedValue: d.proposedValue.trim(),
              reason: d.reason || 'Updated per latest official exam notification.',
              sourceUrl: d.sourceUrl || sources[0]?.url || exam.officialWebsite,
              sourceTitle: d.sourceTitle || sources[0]?.title || exam.conductingBody,
            }))
        : [];

      res.json({
        examId: exam.id,
        checkedDate: parsed.checkedDate || todayIso,
        summary:
          parsed.summary ||
          (diffs.length > 0
            ? `Found ${diffs.length} potential official update(s) for ${exam.shortName}.`
            : `No conflicting official updates detected for ${exam.shortName} against current records.`),
        diffs,
        sources,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected server error while checking official updates.';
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
