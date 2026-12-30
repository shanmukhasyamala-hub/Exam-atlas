import React from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ExternalLink,
  IndianRupee,
  Landmark,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  AppliedNote,
  CareerRole,
  EligibilityResult,
  ExamRecord,
  UserProfile,
} from '../types/atlas';
import type { ByokSyncController } from '../services/byokNoticeCheck';
import { getAttemptsPolicyForExam } from '../utils/attempts';
import { computeExamCountdown } from '../utils/countdown';
import { AppliedNotePanel } from './AppliedNotePanel';
import { AttemptsCalculatorTable, AttemptsCompactBadge } from './AttemptsSection';
import { ExamFlowchart, type ActiveRealityCheck } from './ExamFlowchart';
import { OfficialSyncBadge } from './OfficialSyncBadge';
import { SampleQuestionsPanel } from './SampleQuestionsPanel';

interface ExamDrillDownViewProps {
  career: CareerRole;
  exam: ExamRecord;
  profile: UserProfile;
  eligibility: EligibilityResult;
  appliedNote?: AppliedNote;
  isInCart: boolean;
  usedAttempts: Record<string, number>;
  byokSync: ByokSyncController;
  onBackToRoadmap: () => void;
  onToggleExamCart: (examId: string, triggerEl?: HTMLElement | null) => void;
  onSaveNote: (note: AppliedNote) => void;
  onDeleteNote: (itemId: string) => void;
  onChangeUsedAttempts: (itemKey: string, nextUsed: number, label: string) => void;
  onFlowchartNodeInspect?: (check: ActiveRealityCheck, el?: HTMLElement | null) => void;
  onExpandFlowchart?: (expanded: boolean, triggerEl?: HTMLElement | null) => void;
}

export const ExamDrillDownView: React.FC<ExamDrillDownViewProps> = ({
  career,
  exam,
  profile,
  eligibility,
  appliedNote,
  isInCart,
  usedAttempts,
  byokSync,
  onBackToRoadmap,
  onToggleExamCart,
  onSaveNote,
  onDeleteNote,
  onChangeUsedAttempts,
  onFlowchartNodeInspect,
  onExpandFlowchart,
}) => {
  const countdown = computeExamCountdown(exam);
  const attemptsPolicy = getAttemptsPolicyForExam(exam);
  const usedCount = usedAttempts[exam.id] ?? 0;

  return (
    <div data-testid="exam-drilldown-view" className="space-y-6">
      {/* Breadcrumb & Primary Actions Card */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2DDD3]">
          <button
            type="button"
            data-testid="back-to-roadmap-btn"
            onClick={onBackToRoadmap}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] hover:bg-[#FFFFFF] hover:border-[#1C2A39] text-xs font-medium text-[#1C2A39] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {career.title} Roadmap</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded ${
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

            <AttemptsCompactBadge
              policy={attemptsPolicy}
              profile={profile}
              usedAttempts={usedCount}
              examOrRoleName={exam.shortName}
              size="sm"
            />

            <button
              type="button"
              onClick={(e) => onToggleExamCart(exam.id, e.currentTarget)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isInCart
                  ? 'bg-[#E3EADD] border-[#9BB693] text-[#2C4A2E]'
                  : 'bg-[#1C2A39] border-[#1C2A39] text-[#FFFFFF] hover:bg-[#2A3D52]'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{isInCart ? 'In Exam Cart' : 'Add to Exam Cart'}</span>
            </button>
          </div>
        </div>

        {/* Exam Heading + Optional BYOK Official Notice Check */}
        <div className="mt-4 space-y-2.5">
          <p className="text-xs text-[#52606D] tabular-nums">
            Drill-Down Exam Blueprint · {exam.conductingBody}
          </p>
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
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#1C2A39]">
            {exam.name}
          </h2>
          <p className="text-xs sm:text-sm text-[#52606D] leading-relaxed max-w-3xl">
            {exam.overview}
          </p>
        </div>

        {/* Key Snapshot Bar */}
        <div
          data-testid="exam-snapshot-bar"
          className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
        >
          <div className="rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] p-3">
            <p className="text-[11px] font-semibold text-[#52606D] flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5 text-[#1C2A39]" />
              <span>Managing Body</span>
            </p>
            <p className="text-xs font-semibold text-[#1C2A39] mt-1 leading-snug">
              {exam.conductingBody}
            </p>
          </div>

          <div className="rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] p-3">
            <p className="text-[11px] font-semibold text-[#52606D] flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#1C2A39]" />
              <span>Registration Deadline &amp; Exam Window</span>
            </p>
            <p className="text-xs font-semibold text-[#1C2A39] mt-1 tabular-nums">
              Reg: {exam.registrationDeadline} · Exam: {exam.examDate}
            </p>
            <p className="text-[11px] text-[#52606D] mt-0.5 tabular-nums">
              {exam.frequency} · {countdown.nextMilestoneLabel} ({Math.max(0, countdown.nextMilestoneDays)}d)
            </p>
          </div>

          <div className="rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] p-3">
            <p className="text-[11px] font-semibold text-[#52606D] flex items-center gap-1.5">
              <IndianRupee className="w-3.5 h-3.5 text-[#1C2A39]" />
              <span>Application Fee</span>
            </p>
            <p className="text-xs font-semibold text-[#1C2A39] mt-1 leading-snug">
              {exam.applicationFee}
            </p>
          </div>

          <div className="rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] p-3">
            <p className="text-[11px] font-semibold text-[#52606D] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1C2A39]" />
              <span>Eligibility</span>
            </p>
            <p className="text-xs font-semibold text-[#1C2A39] mt-1 leading-snug">
              {exam.eligibility.qualificationNote}
            </p>
            <p className="text-[11px] text-[#52606D] mt-0.5 tabular-nums">
              Age: {exam.eligibility.minAge}–{exam.eligibility.maxAge} yrs (Gen) · Attempts: {exam.attemptsLimit}
            </p>
          </div>

          <div className="rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] p-3">
            <p className="text-[11px] font-semibold text-[#52606D] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#1C2A39]" />
              <span>Passing Criteria</span>
            </p>
            <p className="text-xs font-semibold text-[#1C2A39] mt-1 leading-snug">
              {exam.passingCriteria ??
                'Clear official stage-wise qualifying cutoffs & final merit rank.'}
            </p>
          </div>

          <div className="rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] p-3 flex flex-col justify-between">
            <p className="text-[11px] font-semibold text-[#52606D]">Official Portal</p>
            <a
              href={exam.officialWebsite}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C2A39] underline underline-offset-2 hover:text-[#2C4A2E] break-all"
            >
              <span>{exam.officialWebsite}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          </div>
        </div>
      </div>

      {/* Category-Wise Attempts & Personal Calculator */}
      <AttemptsCalculatorTable
        itemKey={exam.id}
        examOrRoleName={exam.shortName}
        policy={attemptsPolicy}
        profile={profile}
        usedAttempts={usedCount}
        onChangeUsedAttempts={onChangeUsedAttempts}
      />

      {/* Complete Hierarchical Exam Flowchart Tree (with Expand to Full Page & Reality Checks) */}
      <ExamFlowchart
        exam={exam}
        onNodeInspect={onFlowchartNodeInspect}
        onExpandToggle={onExpandFlowchart}
      />

      {/* Personal Applied Note Form */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 sm:p-6">
        <AppliedNotePanel
          itemId={exam.id}
          itemType="exam"
          itemTitle={exam.shortName}
          existingNote={appliedNote}
          onSave={onSaveNote}
          onDelete={onDeleteNote}
        />
      </div>

      {/* Sample Questions */}
      {exam.sampleQuestions.length > 0 && (
        <SampleQuestionsPanel
          examShortName={exam.shortName}
          questions={exam.sampleQuestions}
        />
      )}
    </div>
  );
};
