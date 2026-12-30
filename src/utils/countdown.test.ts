import test from 'node:test';
import assert from 'node:assert/strict';
import { computeExamCountdown, generateExamAlerts, getNotificationThreshold } from './countdown';
import type { ExamRecord } from '../types/atlas';

const refDate = new Date(Date.UTC(2026, 11, 30)); // 2026-12-30

const sampleExams: ExamRecord[] = [
  {
    id: 'cds-1',
    shortName: 'UPSC CDS',
    name: 'Combined Defence Services Examination',
    conductingBody: 'UPSC',
    categoryIds: ['defence'],
    sector: 'Government',
    frequency: 'Twice a year',
    registrationDeadline: '2027-01-05', // 6 days left -> critical (<=7)
    examDate: '2027-04-11',
    applicationFee: '₹200',
    eligibility: {
      minAge: 19,
      maxAge: 25,
      obcRelaxation: 0,
      scStRelaxation: 0,
      minQualification: 'Graduate (Any)',
      allowsFinalYear: true,
      qualificationNote: 'Any degree',
    },
    syllabusSummary: 'English, GK, Elementary Math',
    attemptsLimit: 'No cap within age limit',
    officialWebsite: 'https://upsc.gov.in',
    lastVerified: '2026-12-20',
    overview: 'Officer entry into IMA, INA, AFA, OTA.',
    unlockedJobIds: [],
    unlockedJobLabels: ['Army Officer'],
    flowchart: [],
    sampleQuestions: [],
  },
  {
    id: 'afcat-1',
    shortName: 'AFCAT',
    name: 'Air Force Common Admission Test',
    conductingBody: 'Indian Air Force',
    categoryIds: ['defence'],
    sector: 'Government',
    frequency: 'Twice a year',
    registrationDeadline: '2026-12-20', // passed
    examDate: '2027-01-22', // 23 days left -> soon (<=30)
    applicationFee: '₹550',
    eligibility: {
      minAge: 20,
      maxAge: 26,
      obcRelaxation: 0,
      scStRelaxation: 0,
      minQualification: 'Graduate (Any)',
      allowsFinalYear: true,
      qualificationNote: '60% in Graduation',
    },
    syllabusSummary: 'GA, Verbal, Numerical, Reasoning',
    attemptsLimit: 'Within age limit',
    officialWebsite: 'https://afcat.cdac.in',
    lastVerified: '2026-12-20',
    overview: 'IAF Flying and Ground Duty branches.',
    unlockedJobIds: [],
    unlockedJobLabels: ['IAF Officer'],
    flowchart: [],
    sampleQuestions: [],
  },
];

test('notification threshold classifies 1, 7, and 30 day windows accurately', () => {
  assert.equal(getNotificationThreshold(0), 1);
  assert.equal(getNotificationThreshold(1), 1);
  assert.equal(getNotificationThreshold(6), 7);
  assert.equal(getNotificationThreshold(25), 30);
  assert.equal(getNotificationThreshold(31), null);
  assert.equal(getNotificationThreshold(-2), null);
});

test('computeExamCountdown selects registration deadline when upcoming and marks urgency', () => {
  const cds = computeExamCountdown(sampleExams[0], refDate);
  assert.equal(cds.registrationDaysLeft, 6);
  assert.equal(cds.nextMilestoneLabel, 'Registration Closes');
  assert.equal(cds.urgency, 'critical');

  const afcat = computeExamCountdown(sampleExams[1], refDate);
  assert.equal(afcat.nextMilestoneLabel, 'Exam Date');
  assert.equal(afcat.nextMilestoneDays, 23);
  assert.equal(afcat.urgency, 'soon');
});

test('generateExamAlerts fires alerts only for tracked exams and skips reg alert once applied', () => {
  const alerts = generateExamAlerts({
    exams: sampleExams,
    examCart: ['cds-1'],
    decisions: { 'afcat-1': 'Target 2027' },
    appliedNotes: {},
    readAlertIds: [],
    dismissedAlertIds: [],
    referenceDate: refDate,
  });

  assert.equal(alerts.length, 2);
  assert.equal(alerts[0].examId, 'cds-1');
  assert.equal(alerts[0].threshold, 7);
  assert.equal(alerts[1].examId, 'afcat-1');
  assert.equal(alerts[1].threshold, 30);

  // Marking cds-1 as applied suppresses the registration deadline alert
  const afterApplied = generateExamAlerts({
    exams: sampleExams,
    examCart: ['cds-1'],
    decisions: { 'afcat-1': 'Target 2027' },
    appliedNotes: {
      'cds-1': {
        itemId: 'cds-1',
        itemType: 'exam',
        itemTitle: 'UPSC CDS',
        hasApplied: true,
        applicationId: 'CDS2027-001',
        appliedDate: '2026-12-28',
        examCenter: 'Bengaluru',
        notes: 'Fee paid',
        updatedAt: '2026-12-28',
      },
    },
    readAlertIds: [],
    dismissedAlertIds: [],
    referenceDate: refDate,
  });
  assert.equal(afterApplied.length, 1);
  assert.equal(afterApplied[0].examId, 'afcat-1');
});
