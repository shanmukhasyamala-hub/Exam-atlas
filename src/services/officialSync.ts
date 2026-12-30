import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type {
  AlertNotification,
  AttemptCategoryKey,
  AttemptsPolicy,
  CategoryAttemptRule,
  ExamOfficialSyncRecord,
  ExamRecord,
  OfficialSyncChange,
} from '../types/atlas';
import { ALL_ATTEMPT_CATEGORIES, getAttemptsPolicyForExam } from '../utils/attempts';

export const SYNC_STALE_HOURS = 24;
export const SYNC_STALE_MS = SYNC_STALE_HOURS * 60 * 60 * 1000;
const LOCAL_OFFICIAL_SYNC_STORAGE_KEY = 'exam_atlas_official_updates_v1';

export interface OfficialSyncApiChangeItem {
  field:
    | 'registrationDeadline'
    | 'examDate'
    | 'applicationFee'
    | 'ageLimit'
    | 'attemptsPolicy'
    | 'syllabusOrPatternChanges';
  label?: string;
  oldValue?: string;
  newValue?: string;
  summary?: string;
}

export interface OfficialSyncApiResponse {
  examId: string;
  checkedDate: string;
  hasChanges: boolean;
  noticeTitle: string;
  officialSourceUrl: string;
  registrationDeadline: string | null;
  examDate: string | null;
  applicationFee: string | null;
  ageLimit: {
    minAge?: number;
    maxAge?: number;
    obcRelaxation?: number;
    scStRelaxation?: number;
  } | null;
  attemptsPolicy: Partial<AttemptsPolicy> | null;
  syllabusOrPatternChanges: string | null;
  changesSummary: OfficialSyncApiChangeItem[];
  sources?: Array<{ url: string; title?: string }>;
}

export interface OfficialSyncExecutionResult {
  ok: boolean;
  examId: string;
  patch?: Partial<ExamRecord>;
  changes: OfficialSyncChange[];
  syncRecord?: ExamOfficialSyncRecord;
  error?: string;
}

export function isSafeHttpUrl(url: string | undefined | null): boolean {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isExamSyncStale(
  lastSyncedAt: string | undefined | null,
  nowMs: number = Date.now(),
): boolean {
  if (!lastSyncedAt) return true;
  const parsed = Date.parse(lastSyncedAt);
  if (Number.isNaN(parsed)) return true;
  return nowMs - parsed >= SYNC_STALE_MS;
}

function summarizeAttemptsPolicyCompact(policy: AttemptsPolicy): string {
  const g = policy.byCategory.General;
  const obc = policy.byCategory.OBC;
  const sc = policy.byCategory.SC;
  const fmt = (n: number | null) => (n === null ? 'Unlimited' : String(n));
  if (policy.type === 'capped') {
    return `General/EWS: ${fmt(g.maxAttempts)} · OBC: ${fmt(obc.maxAttempts)} · SC/ST: ${fmt(sc.maxAttempts)}`;
  }
  if (g.upperAge !== null) {
    return `No fixed limit (Up to age ${g.upperAge} General)`;
  }
  return 'No fixed limit · No upper age limit';
}

function normalizeIncomingAttemptsPolicy(
  basePolicy: AttemptsPolicy,
  incoming: Partial<AttemptsPolicy> | null | undefined,
): AttemptsPolicy | null {
  if (!incoming || typeof incoming !== 'object') return null;

  const validTypes = new Set(['capped', 'age-only', 'unlimited']);
  const nextType =
    typeof incoming.type === 'string' && validTypes.has(incoming.type)
      ? (incoming.type as AttemptsPolicy['type'])
      : basePolicy.type;

  const nextWhatCounts =
    typeof incoming.whatCountsAsAttempt === 'string' && incoming.whatCountsAsAttempt.trim()
      ? incoming.whatCountsAsAttempt.trim()
      : basePolicy.whatCountsAsAttempt;

  const nextByCategory = { ...basePolicy.byCategory } as Record<
    AttemptCategoryKey,
    CategoryAttemptRule
  >;

  let anyCategoryChanged = false;
  if (incoming.byCategory && typeof incoming.byCategory === 'object') {
    for (const key of ALL_ATTEMPT_CATEGORIES) {
      const candidate = incoming.byCategory[key];
      if (!candidate || typeof candidate !== 'object') continue;
      const baseRule = basePolicy.byCategory[key];

      const nextMax =
        candidate.maxAttempts === null
          ? null
          : typeof candidate.maxAttempts === 'number' &&
              Number.isFinite(candidate.maxAttempts) &&
              candidate.maxAttempts >= 0 &&
              candidate.maxAttempts <= 50
            ? Math.floor(candidate.maxAttempts)
            : baseRule.maxAttempts;

      const nextAge =
        candidate.upperAge === null
          ? null
          : typeof candidate.upperAge === 'number' &&
              Number.isFinite(candidate.upperAge) &&
              candidate.upperAge >= 18 &&
              candidate.upperAge <= 65
            ? Math.floor(candidate.upperAge)
            : baseRule.upperAge;

      if (nextMax !== baseRule.maxAttempts || nextAge !== baseRule.upperAge) {
        anyCategoryChanged = true;
      }

      nextByCategory[key] = {
        ...baseRule,
        maxAttempts: nextMax,
        upperAge: nextAge,
      };
    }
  }

  if (
    !anyCategoryChanged &&
    nextType === basePolicy.type &&
    nextWhatCounts === basePolicy.whatCountsAsAttempt
  ) {
    return null;
  }

  return {
    ...basePolicy,
    type: nextType,
    whatCountsAsAttempt: nextWhatCounts,
    byCategory: nextByCategory,
  };
}

/**
 * Pure diff-and-merge engine: compares live official API response against stored ExamRecord,
 * returning auto-apply overrides, structured change logs, and sync metadata.
 */
export function mergeOfficialSyncPayload(
  exam: ExamRecord,
  payload: OfficialSyncApiResponse,
  existingRecord?: ExamOfficialSyncRecord,
  nowIso: string = new Date().toISOString(),
): {
  patch: Partial<ExamRecord>;
  changes: OfficialSyncChange[];
  syncRecord: ExamOfficialSyncRecord;
} {
  const verifiedDate = payload.checkedDate || nowIso.slice(0, 10);
  const safeUrl = isSafeHttpUrl(payload.officialSourceUrl)
    ? payload.officialSourceUrl
    : exam.officialWebsite;
  const noticeTitle = payload.noticeTitle || `${exam.shortName} Official Notice`;

  const patch: Partial<ExamRecord> = {
    lastVerified: verifiedDate,
    lastSyncedAt: nowIso,
  };

  const changes: OfficialSyncChange[] = [];
  const summaryByField = new Map<string, OfficialSyncApiChangeItem>();
  for (const item of payload.changesSummary ?? []) {
    if (item && item.field) summaryByField.set(item.field, item);
  }

  const pushChange = (
    field: OfficialSyncChange['field'],
    label: string,
    oldValue: string,
    newValue: string,
    defaultSummary: string,
  ) => {
    const custom = summaryByField.get(field);
    changes.push({
      id: `sync-${exam.id}-${field}-${verifiedDate}-${changes.length}`,
      examId: exam.id,
      examShortName: exam.shortName,
      field,
      label: custom?.label || label,
      oldValue,
      newValue,
      summary: custom?.summary || defaultSummary,
      officialSourceUrl: safeUrl,
      noticeTitle,
      detectedAt: verifiedDate,
    });
  };

  // 1. Registration Deadline
  if (
    payload.registrationDeadline &&
    /^\d{4}-\d{2}-\d{2}$/.test(payload.registrationDeadline) &&
    payload.registrationDeadline !== exam.registrationDeadline
  ) {
    patch.registrationDeadline = payload.registrationDeadline;
    pushChange(
      'registrationDeadline',
      'Registration Deadline',
      exam.registrationDeadline,
      payload.registrationDeadline,
      `${exam.shortName}: Registration deadline updated from ${exam.registrationDeadline} to ${payload.registrationDeadline}`,
    );
  }

  // 2. Exam Date
  if (
    payload.examDate &&
    /^\d{4}-\d{2}-\d{2}$/.test(payload.examDate) &&
    payload.examDate !== exam.examDate
  ) {
    patch.examDate = payload.examDate;
    pushChange(
      'examDate',
      'Exam Date',
      exam.examDate,
      payload.examDate,
      `${exam.shortName}: Exam date updated from ${exam.examDate} to ${payload.examDate}`,
    );
  }

  // 3. Application Fee
  if (
    payload.applicationFee &&
    payload.applicationFee.trim() &&
    payload.applicationFee.trim() !== exam.applicationFee.trim()
  ) {
    const nextFee = payload.applicationFee.trim();
    patch.applicationFee = nextFee;
    pushChange(
      'applicationFee',
      'Application Fee',
      exam.applicationFee,
      nextFee,
      `${exam.shortName}: Application fee updated to ${nextFee}`,
    );
  }

  // 4. Age Limit
  if (payload.ageLimit && typeof payload.ageLimit === 'object') {
    const nextMin =
      typeof payload.ageLimit.minAge === 'number' &&
      payload.ageLimit.minAge >= 16 &&
      payload.ageLimit.minAge <= 35
        ? Math.floor(payload.ageLimit.minAge)
        : exam.eligibility.minAge;
    const nextMax =
      typeof payload.ageLimit.maxAge === 'number' &&
      payload.ageLimit.maxAge >= nextMin &&
      payload.ageLimit.maxAge <= 65
        ? Math.floor(payload.ageLimit.maxAge)
        : exam.eligibility.maxAge;
    const nextObc =
      typeof payload.ageLimit.obcRelaxation === 'number' &&
      payload.ageLimit.obcRelaxation >= 0 &&
      payload.ageLimit.obcRelaxation <= 10
        ? Math.floor(payload.ageLimit.obcRelaxation)
        : exam.eligibility.obcRelaxation;
    const nextScSt =
      typeof payload.ageLimit.scStRelaxation === 'number' &&
      payload.ageLimit.scStRelaxation >= 0 &&
      payload.ageLimit.scStRelaxation <= 15
        ? Math.floor(payload.ageLimit.scStRelaxation)
        : exam.eligibility.scStRelaxation;

    if (
      nextMin !== exam.eligibility.minAge ||
      nextMax !== exam.eligibility.maxAge ||
      nextObc !== exam.eligibility.obcRelaxation ||
      nextScSt !== exam.eligibility.scStRelaxation
    ) {
      patch.eligibility = {
        ...exam.eligibility,
        minAge: nextMin,
        maxAge: nextMax,
        obcRelaxation: nextObc,
        scStRelaxation: nextScSt,
      };
      pushChange(
        'ageLimit',
        'Age Limit (General)',
        `${exam.eligibility.minAge}–${exam.eligibility.maxAge} yrs`,
        `${nextMin}–${nextMax} yrs`,
        `${exam.shortName}: Age limit updated from ${exam.eligibility.minAge}–${exam.eligibility.maxAge} to ${nextMin}–${nextMax} yrs`,
      );
    }
  }

  // 5. Category-Wise Attempts Policy
  const basePolicy = getAttemptsPolicyForExam(exam);
  const nextPolicy = normalizeIncomingAttemptsPolicy(basePolicy, payload.attemptsPolicy);
  if (nextPolicy) {
    const oldSummary = summarizeAttemptsPolicyCompact(basePolicy);
    const newSummary = summarizeAttemptsPolicyCompact(nextPolicy);
    patch.attemptsPolicy = nextPolicy;
    patch.attemptsLimit = newSummary;
    pushChange(
      'attemptsPolicy',
      'Attempts & Age Policy',
      oldSummary,
      newSummary,
      `${exam.shortName}: Attempts policy updated (${newSummary})`,
    );
  }

  // 6. Syllabus or Pattern Change Note
  if (
    payload.syllabusOrPatternChanges &&
    payload.syllabusOrPatternChanges.trim() &&
    !exam.syllabusSummary.includes(payload.syllabusOrPatternChanges.trim())
  ) {
    const note = payload.syllabusOrPatternChanges.trim();
    patch.syllabusSummary = `${exam.syllabusSummary} • Official update (${verifiedDate}): ${note}`;
    pushChange(
      'syllabusOrPatternChanges',
      'Syllabus / Pattern Update',
      'Previous cycle pattern',
      note,
      `${exam.shortName}: ${note}`,
    );
  }

  const priorChanges = existingRecord?.recentOfficialChanges ?? exam.recentOfficialChanges ?? [];
  const mergedChanges = [...changes, ...priorChanges].slice(0, 8);

  if (mergedChanges.length > 0) {
    patch.recentOfficialChanges = mergedChanges;
  }

  const syncRecord: ExamOfficialSyncRecord = {
    examId: exam.id,
    lastSyncedAt: nowIso,
    lastVerifiedDate: verifiedDate,
    officialSourceUrl: safeUrl,
    noticeTitle,
    syllabusOrPatternNote:
      payload.syllabusOrPatternChanges ?? existingRecord?.syllabusOrPatternNote,
    recentOfficialChanges: mergedChanges,
  };

  return { patch, changes, syncRecord };
}

export function buildOfficialUpdateAlert(
  exam: ExamRecord,
  changes: OfficialSyncChange[],
  nowIso: string = new Date().toISOString(),
): AlertNotification {
  const first = changes[0];
  const extraCount = changes.length > 1 ? ` (+${changes.length - 1} more)` : '';
  return {
    id: `official-update-${exam.id}-${first?.detectedAt ?? nowIso.slice(0, 10)}-${changes.length}`,
    examId: exam.id,
    examShortName: exam.shortName,
    milestoneType: 'official-update',
    daysLeft: 0,
    threshold: 0,
    title: `Official Notice Update — ${exam.shortName}${extraCount}`,
    message: first?.summary ?? `${exam.shortName} details were updated from the official portal.`,
    sourceUrl: first?.officialSourceUrl ?? exam.officialWebsite,
    createdAt: nowIso,
    read: false,
    dismissed: false,
  };
}

interface StoredLocalOfficialMap {
  syncRecords: Record<string, ExamOfficialSyncRecord>;
  overrides: Record<string, Partial<ExamRecord>>;
}

function readLocalOfficialMap(): StoredLocalOfficialMap {
  if (typeof window === 'undefined') return { syncRecords: {}, overrides: {} };
  try {
    const raw = window.localStorage.getItem(LOCAL_OFFICIAL_SYNC_STORAGE_KEY);
    if (!raw) return { syncRecords: {}, overrides: {} };
    const parsed = JSON.parse(raw) as Partial<StoredLocalOfficialMap>;
    return {
      syncRecords: parsed.syncRecords ?? {},
      overrides: parsed.overrides ?? {},
    };
  } catch {
    return { syncRecords: {}, overrides: {} };
  }
}

function writeLocalOfficialMap(map: StoredLocalOfficialMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_OFFICIAL_SYNC_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota issues
  }
}

/**
 * Reads cached official update metadata from Firestore (`official_updates/{examId}`)
 * with seamless localStorage fallback so offline / guest users never break.
 */
export async function loadCachedOfficialUpdate(examId: string): Promise<{
  syncRecord?: ExamOfficialSyncRecord;
  override?: Partial<ExamRecord>;
}> {
  const local = readLocalOfficialMap();
  if (db) {
    try {
      const snap = await getDoc(doc(db, 'official_updates', examId));
      if (snap.exists()) {
        const data = snap.data() as {
          syncRecord?: ExamOfficialSyncRecord;
          override?: Partial<ExamRecord>;
        };
        if (data.syncRecord) {
          local.syncRecords[examId] = data.syncRecord;
          if (data.override) local.overrides[examId] = data.override;
          writeLocalOfficialMap(local);
          return { syncRecord: data.syncRecord, override: data.override };
        }
      }
    } catch {
      // Gracefully fall back to local cache if offline or Firestore rules disallow read
    }
  }
  return {
    syncRecord: local.syncRecords[examId],
    override: local.overrides[examId],
  };
}

/**
 * Persists auto-applied official updates into both localStorage and Firestore (`official_updates/{examId}`).
 */
export async function persistOfficialUpdate(
  examId: string,
  syncRecord: ExamOfficialSyncRecord,
  overridePatch: Partial<ExamRecord>,
): Promise<void> {
  const local = readLocalOfficialMap();
  local.syncRecords[examId] = syncRecord;
  local.overrides[examId] = {
    ...(local.overrides[examId] ?? {}),
    ...overridePatch,
  };
  writeLocalOfficialMap(local);

  if (db) {
    try {
      await setDoc(
        doc(db, 'official_updates', examId),
        {
          examId,
          lastSyncedAt: syncRecord.lastSyncedAt,
          lastVerifiedDate: syncRecord.lastVerifiedDate,
          syncRecord,
          override: local.overrides[examId],
        },
        { merge: true },
      );
    } catch {
      // Keep localStorage cache intact even if Firestore rules block guest writes
    }
  }
}

/**
 * Calls our server-side Official Sync Engine (`/api/official-sync` powered by Gemini 2.5 Flash + Google Search)
 * and returns merged auto-apply patch + change log. Never throws away cached data on network/API failure.
 */
export async function syncExamFromOfficialNotice(
  exam: ExamRecord,
  existingRecord?: ExamOfficialSyncRecord,
): Promise<OfficialSyncExecutionResult> {
  try {
    const policy = getAttemptsPolicyForExam(exam);
    const response = await fetch('/api/official-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        exam: {
          id: exam.id,
          name: exam.name,
          shortName: exam.shortName,
          conductingBody: exam.conductingBody,
          registrationDeadline: exam.registrationDeadline,
          examDate: exam.examDate,
          applicationFee: exam.applicationFee,
          minAge: exam.eligibility.minAge,
          maxAge: exam.eligibility.maxAge,
          obcRelaxation: exam.eligibility.obcRelaxation,
          scStRelaxation: exam.eligibility.scStRelaxation,
          attemptsLimit: exam.attemptsLimit,
          attemptsSummary: summarizeAttemptsPolicyCompact(policy),
          syllabusSummary: exam.syllabusSummary,
          officialWebsite: exam.officialWebsite,
        },
      }),
    });

    const data = (await response.json()) as OfficialSyncApiResponse & { error?: string };
    if (!response.ok || data.error) {
      return {
        ok: false,
        examId: exam.id,
        changes: [],
        error: data.error || `Official sync check failed (${response.status}). Showing last verified data.`,
      };
    }

    const { patch, changes, syncRecord } = mergeOfficialSyncPayload(exam, data, existingRecord);
    await persistOfficialUpdate(exam.id, syncRecord, patch);

    return {
      ok: true,
      examId: exam.id,
      patch,
      changes,
      syncRecord,
    };
  } catch (err: unknown) {
    return {
      ok: false,
      examId: exam.id,
      changes: [],
      error:
        err instanceof Error
          ? `${err.message} Showing last verified cached data.`
          : 'Network error during official sync. Showing last verified cached data.',
    };
  }
}
