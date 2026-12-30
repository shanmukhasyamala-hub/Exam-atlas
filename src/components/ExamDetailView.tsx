import React from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import type {
  AppliedNote,
  CareerRole,
  DecisionStatus,
  EligibilityResult,
  ExamRecord,
  UserProfile,
} from '../types/atlas';
import type { ByokSyncController } from '../services/byokNoticeCheck';
import { getAttemptsPolicyForExam } from '../utils/attempts';
import { computeExamCountdown, formatReadableDate } from '../utils/countdown';
import { AppliedNotePanel } from './AppliedNotePanel';
import { AttemptsCalculatorTable, AttemptsCompactBadge } from './AttemptsSection';
import { ExamFlowchart, type ActiveRealityCheck } from './ExamFlowchart';
import { OfficialSyncBadge } from './OfficialSyncBadge';
import { SampleQuestionsPanel } from './SampleQuestionsPanel';

interface ExamDetailViewProps {
  exam: ExamRecord;
  profile: UserProfile;
  eligibility: EligibilityResult;
  unlockedCareers: CareerRole[];
  decision?: DecisionStatus;
  appliedNote?: AppliedNote;
  inCart: boolean;
  usedAttempts: number;
  byokSync: ByokSyncController;
  onSetDecision: (itemId: string, status: DecisionStatus | undefined) => void;
  onSaveNote: (note: AppliedNote) => void;
  onDeleteNote: (itemId: string) => void;
  onToggleExamCart: (examId: string, triggerEl?: HTMLElement | null) => void;
  onSelectUnlockedCareer: (career: CareerRole) => void;
  onChangeUsedAttempts: (itemKey: string, nextUsed: number, label: string) => void;
  onHoverIneligible?: (suggestion: string) => void;
  onFlowchartNodeInspect?: (check: ActiveRealityCheck, el?: HTMLElement | null) => void;
  onExpandFlowchart?: (expanded: boolean, triggerEl?: HTMLElement | null) => void;
}

const DECISION_OPTIONS: DecisionStatus[] = ['Considering', 'Target 2027', 'Ruled Out'];

export const ExamDetailView: React.FC<ExamDetailViewProps> = ({
  exam,
  profile,
  eligibility,
  unlockedCareers,
  decision,
  appliedNote,
  inCart,
  usedAttempts,
  byokSync,
  onSetDecision,
  onSaveNote,
  onDeleteNote,
  onToggleExamCart,
  onSelectUnlockedCareer,
  onChangeUsedAttempts,
  onHoverIneligible,
  onFlowchartNodeInspect,
  onExpandFlowchart,
}) => {
  const countdown = computeExamCountdown(exam);
  const attemptsPolicy = getAttemptsPolicyForExam(exam);

  return (
    <article className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 sm:p-7">
        {/* Top Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52606D] mb-2">
          <div className="flex flex-wrap items-center gap-2">
            <span>{exam.conductingBody}</span>
            <span aria-hidden="true">·</span>
            <span>{exam.frequency}</span>
          </div>

          <div className="flex items-center gap-2">
            {appliedNote?.hasApplied && (
              <span className="inline-flex items-center gap-1 bg-[#E3EADD] text-[#2C4A2E] text-xs font-medium px-2.5 py-0.5 rounded">
                <BookmarkCheck className="w-3.5 h-3.5" />
                Applied
              </span>
            )}
            <span
              onMouseEnter={() => {
                if (!eligibility.eligible && eligibility.suggestion) {
                  onHoverIneligible?.(eligibility.suggestion);
                }
              }}
              className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded ${
                eligibility.eligible
                  ? 'bg-[#E3EADD] text-[#2C4A2E]'
                  : 'bg-[#F5E6E6] text-[#8C2D32]'
              }`}
            >
              {eligibility.eligible ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <XCircle className="w-3.5 h-3.5" />
              )}
              <span>{eligibility.statusLabel}</span>
            </span>
          </div>
        </div>

        {/* Official Verified Source & Optional BYOK Notice Check + Personalized Attempts Pill */}
        <div className="space-y-2 mb-3">
          <OfficialSyncBadge
            exam={exam}
            hasByokKey={byokSync.hasByokKey}
            isChecking={Boolean(byokSync.checkingExamIds[exam.id])}
            checkResult={byokSync.checkResults[exam.id]}
            personalOverride={byokSync.personalOverrides[exam.id]}
            onCheckLatestNotice={byokSync.onCheckLatestNotice}
            onOpenAiSyncSettings={byokSync.onOpenAiSyncSettings}
            onSaveToPersonalView={byokSync.onSaveToPersonalView}
            onResetPersonalView={byokSync.onResetPersonalView}
            onDismissCheckResult={byokSync.onDismissCheckResult}
          />
          <div>
            <AttemptsCompactBadge
              policy={attemptsPolicy}
              profile={profile}
              usedAttempts={usedAttempts}
              examOrRoleName={exam.shortName}
              size="sm"
            />
          </div>
        </div>

        <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#1C2A39]">{exam.name}</h2>
        <p className="mt-2 text-sm sm:text-[15px] text-[#52606D] leading-relaxed max-w-3xl">
          {exam.overview}
        </p>

        {/* Key Date & Fee Strip */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[#52606D]">
              <Calendar className="w-3.5 h-3.5 text-[#1C2A39]" />
              <span>Registration Deadline</span>
            </div>
            <p className="text-sm font-semibold text-[#1C2A39] mt-1 tabular-nums">
              {formatReadableDate(exam.registrationDeadline)}
            </p>
            <p
              className={`text-[11px] font-medium mt-0.5 tabular-nums ${
                countdown.registrationDaysLeft >= 0 && countdown.registrationDaysLeft <= 30
                  ? 'text-[#8C2D32]'
                  : 'text-[#52606D]'
              }`}
            >
              {countdown.registrationDaysLeft >= 0
                ? `${countdown.registrationDaysLeft} days remaining`
                : 'Window closed for current cycle'}
            </p>
          </div>

          <div className="rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[#52606D]">
              <Clock className="w-3.5 h-3.5 text-[#1C2A39]" />
              <span>Exam Date</span>
            </div>
            <p className="text-sm font-semibold text-[#1C2A39] mt-1 tabular-nums">
              {formatReadableDate(exam.examDate)}
            </p>
            <p
              className={`text-[11px] font-medium mt-0.5 tabular-nums ${
                countdown.examDaysLeft >= 0 && countdown.examDaysLeft <= 30
                  ? 'text-[#8C2D32]'
                  : 'text-[#2C4A2E]'
              }`}
            >
              {countdown.examDaysLeft >= 0
                ? `${countdown.examDaysLeft} days away`
                : 'Cycle completed'}
            </p>
          </div>

          <div className="rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] p-3.5">
            <p className="text-xs text-[#52606D]">Age Limit &amp; Application Fee</p>
            <p className="text-sm font-semibold text-[#1C2A39] mt-1 tabular-nums">
              {exam.eligibility.minAge}–{eligibility.effectiveMaxAge} yrs (Your Category)
            </p>
            <p className="text-[11px] text-[#52606D] mt-0.5 truncate" title={exam.applicationFee}>
              {exam.applicationFee}
            </p>
          </div>
        </div>

        {/* Ineligibility Explanation */}
        {!eligibility.eligible && eligibility.reasons.length > 0 && (
          <div
            onMouseEnter={() => {
              if (eligibility.suggestion) onHoverIneligible?.(eligibility.suggestion);
            }}
            className="mt-4 rounded-lg bg-[#F5E6E6] border border-[#E5CACA] px-4 py-3 text-xs text-[#8C2D32]"
          >
            <p className="font-semibold">Eligibility Check Notice:</p>
            <ul className="mt-1 space-y-0.5 list-disc list-inside">
              {eligibility.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            {eligibility.suggestion && (
              <p className="mt-1.5 text-[#1C2A39] font-medium">{eligibility.suggestion}</p>
            )}
          </div>
        )}

        {/* Reverse Match: Every Job Unlocked by Clearing This Exam */}
        <div className="mt-6 pt-5 border-t border-[#E2DDD3]">
          <p className="text-xs font-semibold text-[#52606D] mb-2.5">
            Jobs Unlocked by Clearing {exam.shortName} (Click any role to inspect its 20-point
            profile)
          </p>
          <div className="flex flex-wrap gap-2">
            {unlockedCareers.map((career) => (
              <button
                key={career.id}
                type="button"
                onClick={() => onSelectUnlockedCareer(career)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] hover:bg-[#FFFFFF] hover:border-[#1C2A39] text-xs font-medium text-[#1C2A39] transition-colors cursor-pointer"
              >
                <span>{career.title}</span>
                <ArrowRight className="w-3 h-3 text-[#52606D]" />
              </button>
            ))}
            {unlockedCareers.length === 0 &&
              exam.unlockedJobLabels.map((lbl) => (
                <span
                  key={lbl}
                  className="text-xs text-[#1C2A39] bg-[#F9F7F2] border border-[#E2DDD3] px-3 py-1.5 rounded-lg"
                >
                  {lbl}
                </span>
              ))}
          </div>
        </div>

        {/* Decision Tags + Exam Cart + Official Link */}
        <div className="mt-5 pt-5 border-t border-[#E2DDD3] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#52606D] mr-1">Decision:</span>
            {DECISION_OPTIONS.map((tag) => {
              const active = decision === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onSetDecision(exam.id, active ? undefined : tag)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? tag === 'Target 2027'
                        ? 'bg-[#E3EADD] border-[#9BB693] text-[#2C4A2E]'
                        : tag === 'Ruled Out'
                          ? 'bg-[#F5E6E6] border-[#DDB8B9] text-[#8C2D32]'
                          : 'bg-[#1C2A39] border-[#1C2A39] text-[#FFFFFF]'
                      : 'bg-[#FFFFFF] border-[#E2DDD3] text-[#1C2A39] hover:border-[#1C2A39]'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={(e) => onToggleExamCart(exam.id, e.currentTarget)}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                inCart
                  ? 'bg-[#E3EADD] border-[#9BB693] text-[#2C4A2E]'
                  : 'bg-[#1C2A39] border-[#1C2A39] text-[#FFFFFF] hover:bg-[#2A3D52]'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{inCart ? 'In Exam Cart' : 'Add to Exam Cart'}</span>
            </button>

            <a
              href={exam.officialWebsite}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] hover:border-[#1C2A39] text-xs font-medium text-[#1C2A39] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Official Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Core Rules & Syllabus Summary */}
        <div className="mt-5 pt-5 border-t border-[#E2DDD3] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
          <div>
            <p className="text-xs font-semibold text-[#52606D]">Qualification &amp; Attempts</p>
            <p className="mt-1 text-[#1C2A39] leading-relaxed">
              {exam.eligibility.qualificationNote}
            </p>
            <p className="mt-1 text-xs text-[#52606D]">Attempts: {exam.attemptsLimit}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#52606D]">Pattern &amp; Syllabus Snapshot</p>
            <p className="mt-1 text-[#1C2A39] leading-relaxed">{exam.syllabusSummary}</p>
          </div>
        </div>

        {/* Personal Applied Notes */}
        <div className="mt-6">
          <AppliedNotePanel
            itemId={exam.id}
            itemType="exam"
            itemTitle={exam.name}
            existingNote={appliedNote}
            onSave={onSaveNote}
            onDelete={onDeleteNote}
          />
        </div>
      </div>

      {/* Category-Wise Attempt Limits & Personal Attempts Calculator */}
      <AttemptsCalculatorTable
        itemKey={exam.id}
        examOrRoleName={exam.shortName}
        policy={attemptsPolicy}
        profile={profile}
        usedAttempts={usedAttempts}
        onChangeUsedAttempts={onChangeUsedAttempts}
      />

      {/* Notebook-Tree Flowchart */}
      <ExamFlowchart
        exam={exam}
        onNodeInspect={onFlowchartNodeInspect}
        onExpandToggle={onExpandFlowchart}
      />

      {/* Sample Questions */}
      <SampleQuestionsPanel
        examShortName={exam.shortName}
        questions={exam.sampleQuestions}
      />
    </article>
  );
};
