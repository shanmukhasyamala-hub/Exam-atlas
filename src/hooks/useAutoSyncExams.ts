import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ExamOfficialSyncRecord,
  ExamRecord,
  OfficialSyncChange,
} from '../types/atlas';
import {
  isExamSyncStale,
  loadCachedOfficialUpdate,
  syncExamFromOfficialNotice,
} from '../services/officialSync';

export type ExamSyncUiState = 'idle' | 'syncing' | 'verified' | 'updated' | 'error';

interface UseAutoSyncExamsParams {
  exams: ExamRecord[];
  officialSyncCache: Record<string, ExamOfficialSyncRecord>;
  enabled: boolean;
  priorityExamIds: string[];
  onApplyOfficialSync: (params: {
    exam: ExamRecord;
    patch: Partial<ExamRecord>;
    changes: OfficialSyncChange[];
    syncRecord: ExamOfficialSyncRecord;
    isBackground: boolean;
  }) => void;
  onSyncError?: (exam: ExamRecord, errorMessage: string, isBackground: boolean) => void;
}

export function useAutoSyncExams({
  exams,
  officialSyncCache,
  enabled,
  priorityExamIds,
  onApplyOfficialSync,
  onSyncError,
}: UseAutoSyncExamsParams) {
  const [syncStates, setSyncStates] = useState<Record<string, ExamSyncUiState>>({});
  const [syncErrors, setSyncErrors] = useState<Record<string, string>>({});
  const inFlightRef = useRef<Set<string>>(new Set());
  const backgroundCheckedRef = useRef<Set<string>>(new Set());
  const bootSyncDoneRef = useRef<boolean>(false);

  const examsRef = useRef(exams);
  examsRef.current = exams;
  const cacheRef = useRef(officialSyncCache);
  cacheRef.current = officialSyncCache;
  const onApplyRef = useRef(onApplyOfficialSync);
  onApplyRef.current = onApplyOfficialSync;
  const onErrorRef = useRef(onSyncError);
  onErrorRef.current = onSyncError;

  const syncExam = useCallback(async (examId: string, options?: { isBackground?: boolean }) => {
    const isBackground = Boolean(options?.isBackground);
    const exam = examsRef.current.find((e) => e.id === examId);
    if (!exam) return;
    if (inFlightRef.current.has(examId)) return;

    inFlightRef.current.add(examId);
    setSyncStates((prev) => ({ ...prev, [examId]: 'syncing' }));
    setSyncErrors((prev) => {
      if (!prev[examId]) return prev;
      const next = { ...prev };
      delete next[examId];
      return next;
    });

    try {
      const existing = cacheRef.current[examId];
      const result = await syncExamFromOfficialNotice(exam, existing);

      if (result.ok && result.patch && result.syncRecord) {
        onApplyRef.current({
          exam,
          patch: result.patch,
          changes: result.changes,
          syncRecord: result.syncRecord,
          isBackground,
        });
        setSyncStates((prev) => ({
          ...prev,
          [examId]: result.changes.length > 0 ? 'updated' : 'verified',
        }));
      } else {
        const msg = result.error || 'Could not reach official notice source. Cached data kept.';
        setSyncStates((prev) => ({ ...prev, [examId]: 'error' }));
        setSyncErrors((prev) => ({ ...prev, [examId]: msg }));
        onErrorRef.current?.(exam, msg, isBackground);
      }
    } finally {
      inFlightRef.current.delete(examId);
    }
  }, []);

  /**
   * Checks Firestore/localStorage first; if the exam's official data is older than 24 hours,
   * runs a silent background check without interrupting the user.
   */
  const checkExamIfStale = useCallback(
    async (examId: string | undefined) => {
      if (!examId || !enabled) return;
      if (backgroundCheckedRef.current.has(examId) || inFlightRef.current.has(examId)) return;
      backgroundCheckedRef.current.add(examId);

      const exam = examsRef.current.find((e) => e.id === examId);
      if (!exam) return;

      // Hydrate from Firestore / localStorage cache first
      const cached = await loadCachedOfficialUpdate(examId);
      const effectiveRecord = cached.syncRecord ?? cacheRef.current[examId];

      if (cached.syncRecord && cached.override && !cacheRef.current[examId]) {
        onApplyRef.current({
          exam,
          patch: cached.override,
          changes: [],
          syncRecord: cached.syncRecord,
          isBackground: true,
        });
      }

      if (isExamSyncStale(effectiveRecord?.lastSyncedAt ?? exam.lastSyncedAt)) {
        await syncExam(examId, { isBackground: true });
      }
    },
    [enabled, syncExam],
  );

  // Polite app-load stale check for the top tracked exam (older than 24h)
  useEffect(() => {
    if (!enabled || bootSyncDoneRef.current) return;
    bootSyncDoneRef.current = true;

    const firstStaleId = priorityExamIds.find((id) => {
      const rec = cacheRef.current[id];
      return isExamSyncStale(rec?.lastSyncedAt);
    });

    if (firstStaleId) {
      const timer = setTimeout(() => {
        void checkExamIfStale(firstStaleId);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [enabled, priorityExamIds, checkExamIfStale]);

  const syncExamNow = useCallback(
    (examId: string) => {
      backgroundCheckedRef.current.add(examId);
      return syncExam(examId, { isBackground: false });
    },
    [syncExam],
  );

  return {
    syncStates,
    syncErrors,
    syncExamNow,
    checkExamIfStale,
  };
}
