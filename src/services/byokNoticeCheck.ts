import type {
  AttemptsPolicy,
  ByokNoticeCheckResult,
  ExamRecord,
  OfficialSyncChange,
} from '../types/atlas';
import { getAttemptsPolicyForExam } from '../utils/attempts';
import {
  isSafeHttpUrl,
  mergeOfficialSyncPayload,
  type OfficialSyncApiResponse,
} from './officialSync';

/**
 * Strictly local-only browser storage keys.
 * The user's BYOK Gemini API key is NEVER sent to Firestore or any backend route.
 */
export const BYOK_API_KEY_STORAGE_KEY = 'exam_atlas_byok_gemini_key_v1';
export const PERSONAL_OVERRIDES_STORAGE_KEY = 'exam_atlas_personal_exam_overrides_v1';

export interface PersonalExamOverrideEntry {
  patch: Partial<ExamRecord>;
  savedAt: string; // ISO timestamp
  savedDate: string; // YYYY-MM-DD
  noticeTitle: string;
  officialSourceUrl: string;
  changes: OfficialSyncChange[];
}

export interface ByokSyncController {
  hasByokKey: boolean;
  checkingExamIds: Record<string, boolean>;
  checkResults: Record<string, ByokNoticeCheckResult>;
  personalOverrides: Record<string, PersonalExamOverrideEntry>;
  onCheckLatestNotice: (examId: string) => void;
  onOpenAiSyncSettings: () => void;
  onSaveToPersonalView: (examId: string, result: ByokNoticeCheckResult) => void;
  onResetPersonalView: (examId: string) => void;
  onDismissCheckResult: (examId: string) => void;
}

export function loadByokApiKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (window.localStorage.getItem(BYOK_API_KEY_STORAGE_KEY) ?? '').trim();
  } catch {
    return '';
  }
}

export function saveByokApiKey(rawKey: string): string {
  const cleaned = rawKey.trim();
  if (typeof window !== 'undefined') {
    try {
      if (cleaned) {
        window.localStorage.setItem(BYOK_API_KEY_STORAGE_KEY, cleaned);
      } else {
        window.localStorage.removeItem(BYOK_API_KEY_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota issues
    }
  }
  return cleaned;
}

export function clearByokApiKey(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(BYOK_API_KEY_STORAGE_KEY);
  } catch {
    // Ignore storage issues
  }
}

export function loadPersonalExamOverrides(): Record<string, PersonalExamOverrideEntry> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PERSONAL_OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, PersonalExamOverrideEntry>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function savePersonalExamOverride(
  examId: string,
  entry: PersonalExamOverrideEntry,
): Record<string, PersonalExamOverrideEntry> {
  const existing = loadPersonalExamOverrides();
  const next = { ...existing, [examId]: entry };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PERSONAL_OVERRIDES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
  }
  return next;
}

export function removePersonalExamOverride(
  examId: string,
): Record<string, PersonalExamOverrideEntry> {
  const existing = loadPersonalExamOverrides();
  const next = { ...existing };
  delete next[examId];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PERSONAL_OVERRIDES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage issues
    }
  }
  return next;
}

export function getDisplayDomain(url: string | undefined): string {
  if (!url) return 'official portal';
  try {
    const parsed = new URL(url.trim());
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return url;
  }
}

export function isSafePublicOfficialUrl(url: string | undefined | null): boolean {
  if (!isSafeHttpUrl(url)) return false;
  try {
    const host = new URL(url!.trim()).hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function extractJsonBlock(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(candidate.slice(start, end + 1));
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export interface GroundingChunkLike {
  web?: {
    uri?: string;
    title?: string;
  };
}

/**
 * Pure parser for client-side BYOK Gemini 2.5 Flash + Google Search responses.
 * Produces a non-destructive review payload (`Unverified AI Notice — Check Official PDF`)
 * without ever mutating shared data.
 */
export function parseByokGeminiResponse(
  exam: ExamRecord,
  rawText: string,
  groundingChunks: GroundingChunkLike[] = [],
  nowIso: string = new Date().toISOString(),
): ByokNoticeCheckResult {
  const checkedDate = nowIso.slice(0, 10);
  const fallbackUrl = isSafePublicOfficialUrl(exam.officialWebsite)
    ? exam.officialWebsite
    : 'https://www.india.gov.in';

  const parsed = extractJsonBlock(rawText);
  if (!parsed) {
    return {
      examId: exam.id,
      status: 'error',
      checkedAt: nowIso,
      checkedDate,
      noticeTitle: `${exam.shortName} Official Notice Check`,
      officialSourceUrl: fallbackUrl,
      detectedChanges: [],
      error:
        'Could not parse a structured notice response. Please check the official portal directly.',
    };
  }

  const groundedUrl = groundingChunks
    .map((c) => c.web?.uri)
    .find((uri) => isSafePublicOfficialUrl(uri));

  const candidateUrl =
    typeof parsed.officialSourceUrl === 'string' && isSafePublicOfficialUrl(parsed.officialSourceUrl)
      ? parsed.officialSourceUrl.trim()
      : groundedUrl ?? fallbackUrl;

  const payload: OfficialSyncApiResponse = {
    examId: exam.id,
    checkedDate,
    hasChanges: Boolean(parsed.hasChanges),
    noticeTitle:
      typeof parsed.noticeTitle === 'string' && parsed.noticeTitle.trim()
        ? parsed.noticeTitle.trim().slice(0, 160)
        : `${exam.shortName} Official Notice (${checkedDate})`,
    officialSourceUrl: candidateUrl,
    registrationDeadline:
      typeof parsed.registrationDeadline === 'string' ? parsed.registrationDeadline.trim() : null,
    examDate: typeof parsed.examDate === 'string' ? parsed.examDate.trim() : null,
    applicationFee:
      typeof parsed.applicationFee === 'string' ? parsed.applicationFee.trim() : null,
    ageLimit:
      parsed.ageLimit && typeof parsed.ageLimit === 'object'
        ? (parsed.ageLimit as OfficialSyncApiResponse['ageLimit'])
        : null,
    attemptsPolicy:
      parsed.attemptsPolicy && typeof parsed.attemptsPolicy === 'object'
        ? (parsed.attemptsPolicy as Partial<AttemptsPolicy>)
        : null,
    syllabusOrPatternChanges:
      typeof parsed.syllabusOrPatternChanges === 'string'
        ? parsed.syllabusOrPatternChanges.trim()
        : null,
    changesSummary: Array.isArray(parsed.changesSummary)
      ? (parsed.changesSummary as OfficialSyncApiResponse['changesSummary'])
      : [],
  };

  const merged = mergeOfficialSyncPayload(exam, payload, undefined, nowIso);

  if (merged.changes.length === 0) {
    return {
      examId: exam.id,
      status: 'no-changes',
      checkedAt: nowIso,
      checkedDate,
      noticeTitle: payload.noticeTitle,
      officialSourceUrl: candidateUrl,
      detectedChanges: [],
    };
  }

  return {
    examId: exam.id,
    status: 'changes-detected',
    checkedAt: nowIso,
    checkedDate,
    noticeTitle: payload.noticeTitle,
    officialSourceUrl: candidateUrl,
    detectedChanges: merged.changes,
    proposedPatch: merged.patch,
  };
}

/**
 * Calls `gemini-2.5-flash` with `tools: [{ googleSearch: {} }]` directly from the browser
 * using ONLY the user's own BYOK key stored in localStorage. Never writes to shared Firestore.
 */
export async function runByokOfficialNoticeCheck(
  exam: ExamRecord,
  userApiKey: string,
): Promise<ByokNoticeCheckResult> {
  const trimmedKey = userApiKey.trim();
  const nowIso = new Date().toISOString();
  const checkedDate = nowIso.slice(0, 10);
  const officialDomain = getDisplayDomain(exam.officialWebsite);

  if (!trimmedKey) {
    return {
      examId: exam.id,
      status: 'error',
      checkedAt: nowIso,
      checkedDate,
      noticeTitle: `${exam.shortName} Official Portal`,
      officialSourceUrl: exam.officialWebsite,
      detectedChanges: [],
      error: 'No local Gemini API key saved. Add your key in AI Sync Settings or open the official portal link.',
    };
  }

  const policy = getAttemptsPolicyForExam(exam);
  const prompt = [
    `You are verifying the latest official Indian exam notification for "${exam.name}" (${exam.shortName}) conducted by ${exam.conductingBody}.`,
    `Search ONLY official Indian government or statutory portals (prioritizing ${officialDomain} and ${exam.officialWebsite}).`,
    `Current stored values in Exam Atlas:`,
    `- registrationDeadline: ${exam.registrationDeadline}`,
    `- examDate: ${exam.examDate}`,
    `- applicationFee: ${exam.applicationFee}`,
    `- ageLimit: minAge=${exam.eligibility.minAge}, maxAge=${exam.eligibility.maxAge}, obcRelaxation=${exam.eligibility.obcRelaxation}, scStRelaxation=${exam.eligibility.scStRelaxation}`,
    `- attemptsLimit: ${exam.attemptsLimit} (General=${policy.byCategory.General.maxAttempts ?? 'Unlimited'}, OBC=${policy.byCategory.OBC.maxAttempts ?? 'Unlimited'}, SC=${policy.byCategory.SC.maxAttempts ?? 'Unlimited'})`,
    ``,
    `Return ONLY a valid JSON object (no markdown commentary outside JSON) with these exact keys:`,
    `{`,
    `  "hasChanges": boolean,`,
    `  "noticeTitle": string,`,
    `  "officialSourceUrl": string,`,
    `  "registrationDeadline": "YYYY-MM-DD" | null,`,
    `  "examDate": "YYYY-MM-DD" | null,`,
    `  "applicationFee": string | null,`,
    `  "ageLimit": { "minAge": number, "maxAge": number, "obcRelaxation": number, "scStRelaxation": number } | null,`,
    `  "attemptsPolicy": null | { "type": "capped"|"age-only"|"unlimited", "whatCountsAsAttempt": string, "byCategory": { "General": { "maxAttempts": number|null, "upperAge": number|null }, "OBC": { "maxAttempts": number|null, "upperAge": number|null }, "SC": { "maxAttempts": number|null, "upperAge": number|null } } },`,
    `  "syllabusOrPatternChanges": string | null,`,
    `  "changesSummary": [{ "field": "registrationDeadline"|"examDate"|"applicationFee"|"ageLimit"|"attemptsPolicy"|"syllabusOrPatternChanges", "label": string, "oldValue": string, "newValue": string, "summary": string }]`,
    `}`,
    `Only return non-null fields when an official notification clearly shows a newer/different value. If everything matches or no newer official PDF is found, set hasChanges: false and all field updates to null.`,
  ].join('\n');

  try {
    const endpoint =
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': trimmedKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }],
          },
        ],
        tools: [{ googleSearch: {} }],
        generationConfig: {
          temperature: 0.1,
        },
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      error?: { message?: string; status?: string; code?: number };
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
        groundingMetadata?: { groundingChunks?: GroundingChunkLike[] };
      }>;
    };

    if (!response.ok || data.error) {
      const code = data.error?.status || response.status;
      const msg =
        data.error?.message ||
        `Gemini API request failed (${code}). Check your saved key in AI Sync Settings.`;
      return {
        examId: exam.id,
        status: 'error',
        checkedAt: nowIso,
        checkedDate,
        noticeTitle: `${exam.shortName} Official Notice Check`,
        officialSourceUrl: exam.officialWebsite,
        detectedChanges: [],
        error: `${code}: ${msg}`,
      };
    }

    const candidate = data.candidates?.[0];
    const rawText = (candidate?.content?.parts ?? [])
      .map((p) => p.text ?? '')
      .join('\n')
      .trim();
    const groundingChunks = candidate?.groundingMetadata?.groundingChunks ?? [];

    return parseByokGeminiResponse(exam, rawText, groundingChunks, nowIso);
  } catch (err: unknown) {
    return {
      examId: exam.id,
      status: 'error',
      checkedAt: nowIso,
      checkedDate,
      noticeTitle: `${exam.shortName} Official Notice Check`,
      officialSourceUrl: exam.officialWebsite,
      detectedChanges: [],
      error:
        err instanceof Error
          ? `${err.message} — Verified data remains intact.`
          : 'Network error contacting Gemini API — Verified data remains intact.',
    };
  }
}
