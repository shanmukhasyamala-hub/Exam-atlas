import type {
  AlertNotification,
  AppliedNote,
  CountdownSummary,
  DecisionStatus,
  ExamRecord,
} from '../types/atlas';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function parseIsoDateUtc(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  return Date.UTC(y || 2027, (m || 1) - 1, d || 1);
}

export function getDaysUntil(isoDate: string, referenceDate: Date = new Date()): number {
  const todayUtc = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate(),
  );
  const targetUtc = parseIsoDateUtc(isoDate);
  return Math.round((targetUtc - todayUtc) / MS_PER_DAY);
}

export function computeExamCountdown(
  exam: Pick<ExamRecord, 'registrationDeadline' | 'examDate'>,
  referenceDate: Date = new Date(),
): CountdownSummary {
  const registrationDaysLeft = getDaysUntil(exam.registrationDeadline, referenceDate);
  const examDaysLeft = getDaysUntil(exam.examDate, referenceDate);

  let nextMilestoneLabel = 'Exam Date';
  let nextMilestoneDays = examDaysLeft;

  if (registrationDaysLeft >= 0 && registrationDaysLeft <= examDaysLeft) {
    nextMilestoneLabel = 'Registration Closes';
    nextMilestoneDays = registrationDaysLeft;
  } else if (examDaysLeft >= 0) {
    nextMilestoneLabel = 'Exam Date';
    nextMilestoneDays = examDaysLeft;
  } else {
    nextMilestoneLabel = 'Cycle Completed';
    nextMilestoneDays = examDaysLeft;
  }

  let urgency: CountdownSummary['urgency'] = 'upcoming';
  if (nextMilestoneDays < 0) {
    urgency = 'passed';
  } else if (nextMilestoneDays <= 7) {
    urgency = 'critical';
  } else if (nextMilestoneDays <= 30) {
    urgency = 'soon';
  }

  return {
    registrationDaysLeft,
    examDaysLeft,
    nextMilestoneLabel,
    nextMilestoneDays,
    urgency,
  };
}

export function getNotificationThreshold(daysLeft: number): 1 | 7 | 30 | null {
  if (daysLeft < 0 || daysLeft > 30) return null;
  if (daysLeft <= 1) return 1;
  if (daysLeft <= 7) return 7;
  return 30;
}

export function generateExamAlerts(params: {
  exams: ExamRecord[];
  examCart: string[];
  decisions: Record<string, DecisionStatus>;
  appliedNotes: Record<string, AppliedNote>;
  readAlertIds: string[];
  dismissedAlertIds: string[];
  referenceDate?: Date;
}): AlertNotification[] {
  const {
    exams,
    examCart,
    decisions,
    appliedNotes,
    readAlertIds,
    dismissedAlertIds,
    referenceDate = new Date(),
  } = params;

  const cartSet = new Set(examCart);
  const readSet = new Set(readAlertIds);
  const dismissedSet = new Set(dismissedAlertIds);
  const alerts: AlertNotification[] = [];

  for (const exam of exams) {
    const isTracked =
      cartSet.has(exam.id) ||
      decisions[exam.id] === 'Target 2027' ||
      Boolean(appliedNotes[exam.id]?.hasApplied);

    if (!isTracked) continue;

    const regDays = getDaysUntil(exam.registrationDeadline, referenceDate);
    const regThreshold = getNotificationThreshold(regDays);
    if (regThreshold !== null && !appliedNotes[exam.id]?.hasApplied) {
      const id = `alert-${exam.id}-reg-${regThreshold}`;
      if (!dismissedSet.has(id)) {
        const dayText =
          regDays === 0 ? 'closes today' : regDays === 1 ? 'closes tomorrow' : `closes in ${regDays} days`;
        alerts.push({
          id,
          examId: exam.id,
          examShortName: exam.shortName,
          milestoneType: 'registration',
          daysLeft: regDays,
          threshold: regThreshold,
          title: `${exam.shortName} Registration ${regDays <= 1 ? 'Final Call' : 'Approaching'}`,
          message: `Registration ${dayText} (${exam.registrationDeadline}). Complete your form and verify documents.`,
          createdAt: referenceDate.toISOString(),
          read: readSet.has(id),
          dismissed: false,
        });
      }
    }

    const examDays = getDaysUntil(exam.examDate, referenceDate);
    const examThreshold = getNotificationThreshold(examDays);
    if (examThreshold !== null) {
      const id = `alert-${exam.id}-exam-${examThreshold}`;
      if (!dismissedSet.has(id)) {
        const dayText =
          examDays === 0 ? 'is today' : examDays === 1 ? 'is tomorrow' : `is in ${examDays} days`;
        alerts.push({
          id,
          examId: exam.id,
          examShortName: exam.shortName,
          milestoneType: 'exam',
          daysLeft: examDays,
          threshold: examThreshold,
          title: `${exam.shortName} Exam Countdown`,
          message: `${exam.shortName} ${dayText} (${exam.examDate}). Download admit card and check exam center.`,
          createdAt: referenceDate.toISOString(),
          read: readSet.has(id),
          dismissed: false,
        });
      }
    }
  }

  return alerts.sort((a, b) => a.daysLeft - b.daysLeft);
}

export function formatReadableDate(isoDate: string): string {
  if (!isoDate) return 'TBA';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
