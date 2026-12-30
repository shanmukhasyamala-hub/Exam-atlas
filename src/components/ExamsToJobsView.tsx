import React, { useMemo, useState } from 'react';
import { BookmarkCheck, Search } from 'lucide-react';
import type {
  AppliedNote,
  CareerRole,
  DecisionStatus,
  ExamOfficialSyncRecord,
  ExamRecord,
  UserProfile,
} from '../types/atlas';
import type { ExamSyncUiState } from '../hooks/useAutoSyncExams';
import { getAttemptsPolicyForExam } from '../utils/attempts';
import { evaluateEligibility } from '../utils/eligibility';
import { computeExamCountdown } from '../utils/countdown';
import { AttemptsCompactBadge } from './AttemptsSection';
import { ExamDetailView } from './ExamDetailView';
import type { ActiveRealityCheck } from './ExamFlowchart';

interface ExamsToJobsViewProps {
  exams: ExamRecord[];
  careers: CareerRole[];
  profile: UserProfile;
  selectedExamId: string;
  decisions: Record<string, DecisionStatus>;
  appliedNotes: Record<string, AppliedNote>;
  examCart: string[];
  usedAttempts: Record<string, number>;
  officialSyncCache: Record<string, ExamOfficialSyncRecord>;
  syncStates: Record<string, ExamSyncUiState>;
  syncErrors: Record<string, string>;
  onSelectExam: (exam: ExamRecord) => void;
  onSearchActive?: (query: string) => void;
  onSetDecision: (itemId: string, status: DecisionStatus | undefined) => void;
  onSaveNote: (note: AppliedNote) => void;
  onDeleteNote: (itemId: string) => void;
  onToggleExamCart: (examId: string, triggerEl?: HTMLElement | null) => void;
  onSelectUnlockedCareer: (career: CareerRole) => void;
  onChangeUsedAttempts: (itemKey: string, nextUsed: number, label: string) => void;
  onSyncExamNow: (examId: string) => void;
  onHoverIneligible?: (suggestion: string) => void;
  onFlowchartNodeInspect?: (check: ActiveRealityCheck, el?: HTMLElement | null) => void;
  onExpandFlowchart?: (expanded: boolean, triggerEl?: HTMLElement | null) => void;
}

export const ExamsToJobsView: React.FC<ExamsToJobsViewProps> = ({
  exams,
  careers,
  profile,
  selectedExamId,
  decisions,
  appliedNotes,
  examCart,
  usedAttempts,
  officialSyncCache,
  syncStates,
  syncErrors,
  onSelectExam,
  onSearchActive,
  onSetDecision,
  onSaveNote,
  onDeleteNote,
  onToggleExamCart,
  onSelectUnlockedCareer,
  onChangeUsedAttempts,
  onSyncExamNow,
  onHoverIneligible,
  onFlowchartNodeInspect,
  onExpandFlowchart,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredExams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return exams;
    return exams.filter(
      (ex) =>
        ex.shortName.toLowerCase().includes(q) ||
        ex.name.toLowerCase().includes(q) ||
        ex.conductingBody.toLowerCase().includes(q) ||
        ex.unlockedJobLabels.some((lbl) => lbl.toLowerCase().includes(q)),
    );
  }, [exams, searchQuery]);

  const activeExam =
    exams.find((e) => e.id === selectedExamId) ?? filteredExams[0] ?? exams[0];

  const activeEligibility = useMemo(
    () => evaluateEligibility(profile, activeExam.eligibility),
    [profile, activeExam],
  );

  const unlockedCareers = useMemo(() => {
    const idSet = new Set(activeExam.unlockedJobIds);
    return careers.filter((c) => idSet.has(c.id) || c.primaryExamId === activeExam.id).slice(0, 12);
  }, [careers, activeExam]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Exam Picker */}
      <aside className="lg:col-span-4 bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl overflow-hidden lg:sticky lg:top-[76px]">
        <div className="p-4 border-b border-[#E2DDD3] bg-[#F9F7F2]/60 space-y-2.5">
          <p className="text-xs font-semibold text-[#1C2A39]">
            Exams to Jobs (Reverse Match)
          </p>
          <div className="relative">
            <Search className="w-4 h-4 text-[#52606D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search competitive exams"
              placeholder="Search exam (UPSC, SSC, IBPS, GATE)..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                onSearchActive?.(e.target.value);
              }}
              className="w-full rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] pl-9 pr-3 py-2 text-xs sm:text-sm text-[#1C2A39] placeholder:text-[#52606D]"
            />
          </div>
          <p className="text-[11px] text-[#52606D]">
            Pick any exam to see every career it unlocks + its vertical process map.
          </p>
        </div>

        <div className="max-h-[420px] lg:max-h-[calc(100vh-260px)] overflow-y-auto divide-y divide-[#E2DDD3]">
          {filteredExams.map((exam) => {
            const isSelected = exam.id === activeExam.id;
            const elig = evaluateEligibility(profile, exam.eligibility);
            const cd = computeExamCountdown(exam);
            const inCart = examCart.includes(exam.id);
            const isApplied = appliedNotes[exam.id]?.hasApplied;
            const policy = getAttemptsPolicyForExam(exam);

            return (
              <button
                key={exam.id}
                type="button"
                onClick={() => onSelectExam(exam)}
                onMouseEnter={() => {
                  if (!elig.eligible && elig.suggestion) {
                    onHoverIneligible?.(elig.suggestion);
                  }
                }}
                className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                  isSelected ? 'bg-[#F9F7F2]' : 'bg-[#FFFFFF] hover:bg-[#F9F7F2]/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#1C2A39]">{exam.shortName}</p>
                    <p className="text-[11px] text-[#52606D] mt-0.5 line-clamp-1">
                      {exam.conductingBody}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded whitespace-nowrap shrink-0 ${
                      elig.eligible
                        ? 'bg-[#E3EADD] text-[#2C4A2E]'
                        : 'bg-[#F5E6E6] text-[#8C2D32]'
                    }`}
                  >
                    {elig.statusLabel}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-[#52606D] tabular-nums">
                  <span
                    className={
                      cd.urgency === 'critical' || cd.urgency === 'soon'
                        ? 'text-[#8C2D32] font-semibold'
                        : ''
                    }
                  >
                    {cd.nextMilestoneDays >= 0
                      ? `${cd.nextMilestoneLabel}: ${cd.nextMilestoneDays}d`
                      : 'Next cycle TBA'}
                  </span>
                  {inCart && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#2C4A2E] font-medium">In Cart</span>
                    </>
                  )}
                  {isApplied && (
                    <span className="inline-flex items-center gap-0.5 text-[#2C4A2E] font-semibold">
                      · <BookmarkCheck className="w-3 h-3 inline" /> Applied
                    </span>
                  )}
                </div>

                <div className="mt-1.5">
                  <AttemptsCompactBadge
                    policy={policy}
                    profile={profile}
                    usedAttempts={usedAttempts[exam.id] ?? 0}
                    examOrRoleName={exam.shortName}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Full Exam Dossier + Flowchart */}
      <div className="lg:col-span-8 min-w-0">
        <ExamDetailView
          exam={activeExam}
          profile={profile}
          eligibility={activeEligibility}
          unlockedCareers={unlockedCareers}
          decision={decisions[activeExam.id]}
          appliedNote={appliedNotes[activeExam.id]}
          inCart={examCart.includes(activeExam.id)}
          usedAttempts={usedAttempts[activeExam.id] ?? 0}
          syncState={syncStates[activeExam.id]}
          syncRecord={officialSyncCache[activeExam.id]}
          syncError={syncErrors[activeExam.id]}
          onSetDecision={onSetDecision}
          onSaveNote={onSaveNote}
          onDeleteNote={onDeleteNote}
          onToggleExamCart={onToggleExamCart}
          onSelectUnlockedCareer={onSelectUnlockedCareer}
          onChangeUsedAttempts={onChangeUsedAttempts}
          onSyncExamNow={onSyncExamNow}
          onHoverIneligible={onHoverIneligible}
          onFlowchartNodeInspect={onFlowchartNodeInspect}
          onExpandFlowchart={onExpandFlowchart}
        />
      </div>
    </div>
  );
};
