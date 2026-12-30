import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_EXAMS } from '../data/exams';
import {
  SYNC_STALE_MS,
  buildOfficialUpdateAlert,
  isExamSyncStale,
  isSafeHttpUrl,
  mergeOfficialSyncPayload,
  type OfficialSyncApiResponse,
} from './officialSync';

test('isExamSyncStale detects missing, malformed, and >24h timestamps accurately', () => {
  const now = Date.UTC(2026, 11, 30, 12, 0, 0);
  assert.equal(isExamSyncStale(undefined, now), true);
  assert.equal(isExamSyncStale('not-a-date', now), true);

  const freshIso = new Date(now - 2 * 60 * 60 * 1000).toISOString();
  assert.equal(isExamSyncStale(freshIso, now), false);

  const staleIso = new Date(now - SYNC_STALE_MS - 1000).toISOString();
  assert.equal(isExamSyncStale(staleIso, now), true);
});

test('isSafeHttpUrl allows https/http and blocks javascript/data schemes', () => {
  assert.equal(isSafeHttpUrl('https://upsc.gov.in/notice.pdf'), true);
  assert.equal(isSafeHttpUrl('http://sbi.co.in/careers'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHttpUrl(''), false);
});

test('mergeOfficialSyncPayload auto-applies official date, fee, and attemptsPolicy changes with crisp change log', () => {
  const sbiExam = INITIAL_EXAMS.find((e) => e.id === 'sbi-po')!;
  assert.ok(sbiExam);

  const apiResponse: OfficialSyncApiResponse = {
    examId: 'sbi-po',
    checkedDate: '2026-12-30',
    hasChanges: true,
    noticeTitle: 'SBI PO 2027 Official Recruitment Notification',
    officialSourceUrl: 'https://sbi.co.in/web/careers/sbi-po-2027.pdf',
    registrationDeadline: '2027-07-28',
    examDate: null,
    applicationFee: '₹850 (General/EWS/OBC) · Nil (SC/ST/PwBD)',
    ageLimit: null,
    attemptsPolicy: {
      type: 'capped',
      whatCountsAsAttempt: 'Appearing in SBI PO Mains counts as an attempt.',
      byCategory: {
        General: { maxAttempts: 7, upperAge: 30 },
        EWS: { maxAttempts: 7, upperAge: 30 },
        OBC: { maxAttempts: 9, upperAge: 33 },
        SC: { maxAttempts: null, upperAge: 35 },
        ST: { maxAttempts: null, upperAge: 35 },
        PwBD_UR_EWS: { maxAttempts: 7, upperAge: 40 },
        PwBD_OBC: { maxAttempts: 9, upperAge: 43 },
        PwBD_SC_ST: { maxAttempts: null, upperAge: 45 },
      },
    },
    syllabusOrPatternChanges: null,
    changesSummary: [
      {
        field: 'attemptsPolicy',
        label: 'Attempts Policy',
        oldValue: 'General/EWS: 6',
        newValue: 'General/EWS: 7',
        summary: 'SBI PO 2027: General/EWS attempts updated from 6 to 7',
      },
    ],
  };

  const { patch, changes, syncRecord } = mergeOfficialSyncPayload(
    sbiExam,
    apiResponse,
    undefined,
    '2026-12-30T10:00:00.000Z',
  );

  assert.equal(patch.registrationDeadline, '2027-07-28');
  assert.equal(patch.applicationFee, '₹850 (General/EWS/OBC) · Nil (SC/ST/PwBD)');
  assert.equal(patch.attemptsPolicy?.byCategory.General.maxAttempts, 7);
  assert.equal(patch.lastVerified, '2026-12-30');
  assert.equal(changes.length, 3);
  assert.equal(syncRecord.recentOfficialChanges.length, 3);

  const alert = buildOfficialUpdateAlert(sbiExam, changes);
  assert.equal(alert.milestoneType, 'official-update');
  assert.equal(alert.examId, 'sbi-po');
  assert.match(alert.title, /SBI PO/);
});
