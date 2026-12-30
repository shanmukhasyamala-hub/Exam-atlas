import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_EXAMS } from '../data/exams';
import {
  getDisplayDomain,
  isSafePublicOfficialUrl,
  parseByokGeminiResponse,
} from './byokNoticeCheck';
import { buildExamRequestKey } from './examRequests';

const upsc = INITIAL_EXAMS.find((e) => e.id === 'upsc-cse')!;

test('parseByokGeminiResponse detects official notice updates without mutating base verified exam', () => {
  const originalDeadline = upsc.registrationDeadline;
  const originalExamDate = upsc.examDate;

  const rawGeminiJson = JSON.stringify({
    hasChanges: true,
    noticeTitle: 'UPSC CSE 2027 Examination Notice',
    officialSourceUrl: 'https://upsc.gov.in/examinations/cse-2027-notice.pdf',
    registrationDeadline: '2027-02-25',
    examDate: '2027-05-30',
    applicationFee: null,
    ageLimit: null,
    attemptsPolicy: null,
    syllabusOrPatternChanges: null,
    changesSummary: [],
  });

  const result = parseByokGeminiResponse(upsc, rawGeminiJson, [], '2027-01-22T09:00:00.000Z');

  assert.equal(result.status, 'changes-detected');
  assert.equal(result.officialSourceUrl, 'https://upsc.gov.in/examinations/cse-2027-notice.pdf');
  assert.equal(result.detectedChanges.length, 2);
  assert.equal(result.proposedPatch?.registrationDeadline, '2027-02-25');
  assert.equal(result.proposedPatch?.examDate, '2027-05-30');

  // Critical safety invariant: original verified exam object is never mutated in place
  assert.equal(upsc.registrationDeadline, originalDeadline);
  assert.equal(upsc.examDate, originalExamDate);
});

test('parseByokGeminiResponse returns no-changes when AI confirms stored dates match', () => {
  const raw = '```json\n' + JSON.stringify({
    hasChanges: false,
    noticeTitle: 'UPSC CSE Verified',
    officialSourceUrl: 'https://upsc.gov.in',
    registrationDeadline: null,
    examDate: null,
    applicationFee: null,
    ageLimit: null,
    attemptsPolicy: null,
    syllabusOrPatternChanges: null,
    changesSummary: [],
  }) + '\n```';

  const result = parseByokGeminiResponse(upsc, raw, [], '2027-01-22T09:00:00.000Z');
  assert.equal(result.status, 'no-changes');
  assert.equal(result.detectedChanges.length, 0);
  assert.equal(result.proposedPatch, undefined);
});

test('parseByokGeminiResponse rejects unsafe or localhost URLs and falls back to official portal', () => {
  const maliciousPayload = JSON.stringify({
    hasChanges: true,
    noticeTitle: 'Test Notice',
    officialSourceUrl: 'javascript:alert(1)',
    registrationDeadline: '2027-03-01',
  });

  const result = parseByokGeminiResponse(upsc, maliciousPayload, [
    { web: { uri: 'http://127.0.0.1:8080/internal' } },
  ]);

  assert.equal(result.officialSourceUrl, upsc.officialWebsite);
  assert.equal(isSafePublicOfficialUrl('https://upsc.gov.in'), true);
  assert.equal(isSafePublicOfficialUrl('javascript:alert(1)'), false);
  assert.equal(isSafePublicOfficialUrl('http://127.0.0.1/admin'), false);
  assert.equal(isSafePublicOfficialUrl('http://192.168.1.10/pdf'), false);
  assert.equal(getDisplayDomain('https://www.upsc.gov.in/examinations'), 'upsc.gov.in');
});

test('buildExamRequestKey produces deterministic normalized storage keys', () => {
  assert.equal(
    buildExamRequestKey('police-intelligence', 'CAPF / IB ACIO / SI'),
    'police-intelligence::capf-ib-acio-si',
  );
  assert.equal(
    buildExamRequestKey('ai-ml-data-science', '  AI & ML Roles  '),
    'ai-ml-data-science::ai-ml-roles',
  );
});
