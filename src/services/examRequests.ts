import { addDoc, collection } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { ExamRequestRecord } from '../types/atlas';

export const EXAM_REQUESTS_STORAGE_KEY = 'exam_atlas_exam_requests_v1';

export function buildExamRequestKey(sectorId: string, label: string): string {
  const slug = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${sectorId}::${slug || 'sector'}`;
}

export function loadRequestedExams(): Record<string, ExamRequestRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(EXAM_REQUESTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, ExamRequestRecord>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveRequestedExamsMap(map: Record<string, ExamRequestRecord>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(EXAM_REQUESTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota issues
  }
}

/**
 * Records a user's Tier 2 "Request this exam" vote immediately in localStorage AND mirrors it
 * non-blockingly to Firestore `exam_requests` collection so popular exams are prioritized next.
 */
export function submitExamRequest(params: {
  sectorId: string;
  sectorName: string;
  label: string;
  userId?: string | null;
}): ExamRequestRecord {
  const key = buildExamRequestKey(params.sectorId, params.label);
  const record: ExamRequestRecord = {
    key,
    label: params.label.trim().slice(0, 120),
    sectorId: params.sectorId,
    sectorName: params.sectorName,
    requestedAt: new Date().toISOString(),
  };

  const existing = loadRequestedExams();
  existing[key] = record;
  saveRequestedExamsMap(existing);

  if (db) {
    void addDoc(collection(db, 'exam_requests'), {
      key: record.key,
      examOrSectorLabel: record.label,
      sectorId: record.sectorId,
      sectorName: record.sectorName,
      requestedAt: record.requestedAt,
      userId: params.userId ?? 'guest',
    }).catch(() => {
      // Local request is already persisted; ignore offline / Firestore permission errors cleanly
    });
  }

  return record;
}
