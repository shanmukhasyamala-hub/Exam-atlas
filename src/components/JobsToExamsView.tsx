import React, { useMemo, useState } from 'react';
import { BookmarkCheck, Search } from 'lucide-react';
import type {
  AppliedNote,
  CareerCategory,
  CareerRole,
  DecisionStatus,
  ExamRecord,
  ExamRequestRecord,
  UserProfile,
} from '../types/atlas';
import { SECTOR_GROUPS } from '../data/sectors';
import type { ByokSyncController } from '../services/byokNoticeCheck';
import { getAttemptsPolicyForCareer } from '../utils/attempts';
import { resolveLinkedExam } from '../utils/careerJourney';
import { evaluateCareerEligibility } from '../utils/eligibility';
import { AttemptsCompactBadge } from './AttemptsSection';
import { CareerDetailView } from './CareerDetailView';
import type { ActiveRealityCheck } from './ExamFlowchart';

interface JobsToExamsViewProps {
  categories: CareerCategory[];
  careers: CareerRole[];
  exams: ExamRecord[];
  profile: UserProfile;
  selectedCategoryId: string;
  selectedCareerId: string;
  decisions: Record<string, DecisionStatus>;
  appliedNotes: Record<string, AppliedNote>;
  examCart: string[];
  usedAttempts: Record<string, number>;
  requestedExams: Record<string, ExamRequestRecord>;
  byokSync: ByokSyncController;
  onSelectCategory: (catId: string) => void;
  onSelectCareer: (career: CareerRole) => void;
  onSearchActive?: (query: string) => void;
  onSetDecision: (itemId: string, status: DecisionStatus | undefined) => void;
  onSaveNote: (note: AppliedNote) => void;
  onDeleteNote: (itemId: string) => void;
  onToggleExamCart: (examId: string, triggerEl?: HTMLElement | null) => void;
  onOpenExam: (examId: string) => void;
  onChangeUsedAttempts: (itemKey: string, nextUsed: number, label: string) => void;
  onRequestExam: (sector: CareerCategory, examLabel: string) => void;
  onHoverIneligible?: (suggestion: string) => void;
  onFlowchartNodeInspect?: (check: ActiveRealityCheck, el?: HTMLElement | null) => void;
  onExpandFlowchart?: (expanded: boolean, triggerEl?: HTMLElement | null) => void;
  onJourneyExamDrillDown?: (
    examId: string,
    stageTitle: string,
    mascotTip: string | undefined,
    triggerEl: HTMLElement | null | undefined,
    openView: () => void,
  ) => void;
}

export const JobsToExamsView: React.FC<JobsToExamsViewProps> = ({
  categories,
  careers,
  exams,
  profile,
  selectedCategoryId,
  selectedCareerId,
  decisions,
  appliedNotes,
  examCart,
  usedAttempts,
  requestedExams,
  byokSync,
  onSelectCategory,
  onSelectCareer,
  onSearchActive,
  onSetDecision,
  onSaveNote,
  onDeleteNote,
  onToggleExamCart,
  onOpenExam,
  onChangeUsedAttempts,
  onRequestExam,
  onHoverIneligible,
  onFlowchartNodeInspect,
  onExpandFlowchart,
  onJourneyExamDrillDown,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState<'All' | 'Government' | 'PSU' | 'Private'>('All');

  const filteredCareers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return careers.filter((c) => {
      if (selectedCategoryId !== 'all' && c.categoryId !== selectedCategoryId) return false;
      if (sectorFilter !== 'All' && !c.sector.toLowerCase().includes(sectorFilter.toLowerCase())) {
        return false;
      }
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.categoryName.toLowerCase().includes(q) ||
        c.competitiveExams.some((ex) => ex.toLowerCase().includes(q)) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [careers, selectedCategoryId, sectorFilter, searchQuery]);

  const activeCareer =
    careers.find((c) => c.id === selectedCareerId) ?? filteredCareers[0] ?? careers[0];

  const activeEligibility = useMemo(
    () => evaluateCareerEligibility(profile, activeCareer),
    [profile, activeCareer],
  );

  const linkedExam = useMemo(
    () => resolveLinkedExam(activeCareer, exams),
    [exams, activeCareer],
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Directory Column */}
      <aside className="lg:col-span-4 bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl overflow-hidden lg:sticky lg:top-[76px]">
        <div className="p-4 border-b border-[#E2DDD3] space-y-3 bg-[#F9F7F2]/60">
          <div className="relative">
            <Search className="w-4 h-4 text-[#52606D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search 350+ Indian careers or exams"
              placeholder="Search 360+ roles (e.g., IAS, RBI, VLSI)..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                onSearchActive?.(e.target.value);
              }}
              className="w-full rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] pl-9 pr-3 py-2 text-xs sm:text-sm text-[#1C2A39] placeholder:text-[#52606D]"
            />
          </div>

          <div className="grid grid-cols-1 gap-2">
            <label className="sr-only" htmlFor="category-filter">
              Filter by sector
            </label>
            <select
              id="category-filter"
              value={selectedCategoryId}
              onChange={(e) => onSelectCategory(e.target.value)}
              className="w-full rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#1C2A39]"
            >
              <option value="all">All 30 Sectors ({careers.length} roles)</option>
              {SECTOR_GROUPS.map((group) => {
                const groupCats = categories.filter((c) => c.groupId === group.id);
                if (groupCats.length === 0) return null;
                return (
                  <optgroup key={group.id} label={group.title}>
                    {groupCats.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.number}. {cat.name} ({cat.roleCount})
                        {cat.tier === 'tier2' ? ' · Coming Soon' : ''}
                      </option>
                    ))}
                  </optgroup>
                );
              })}
            </select>

            <div className="flex items-center gap-1 bg-[#FFFFFF] border border-[#E2DDD3] rounded-lg p-1">
              {(['All', 'Government', 'PSU', 'Private'] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSectorFilter(sec)}
                  className={`flex-1 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                    sectorFilter === sec
                      ? 'bg-[#1C2A39] text-[#FFFFFF]'
                      : 'text-[#52606D] hover:text-[#1C2A39]'
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-[#52606D] tabular-nums">
            Showing {filteredCareers.length} career{filteredCareers.length === 1 ? '' : 's'}
          </p>
        </div>

        {/* Scrollable Career List */}
        <div className="max-h-[420px] lg:max-h-[calc(100vh-280px)] overflow-y-auto divide-y divide-[#E2DDD3]">
          {filteredCareers.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#52606D]">
              No roles match &ldquo;{searchQuery}&rdquo;. Try clearing filters or searching by exam
              name.
            </div>
          ) : (
            filteredCareers.map((career) => {
              const isSelected = career.id === activeCareer.id;
              const elig = evaluateCareerEligibility(profile, career);
              const tag = decisions[career.id];
              const isApplied = appliedNotes[career.id]?.hasApplied;
              const careerLinkedExam = resolveLinkedExam(career, exams);
              const attemptPolicy = getAttemptsPolicyForCareer(career, careerLinkedExam);
              const attemptKey = careerLinkedExam?.id ?? career.id;

              return (
                <button
                  key={career.id}
                  type="button"
                  onClick={() => onSelectCareer(career)}
                  onMouseEnter={() => {
                    if (!elig.eligible && elig.suggestion) {
                      onHoverIneligible?.(elig.suggestion);
                    }
                  }}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#F9F7F2]' : 'bg-[#FFFFFF] hover:bg-[#F9F7F2]/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className={`text-xs sm:text-sm leading-snug ${
                        isSelected ? 'font-bold text-[#1C2A39]' : 'font-medium text-[#1C2A39]'
                      }`}
                    >
                      {career.title}
                    </p>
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

                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#52606D]">
                    <span>{career.competitiveExams[0]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{career.sector}</span>
                    {tag && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#1C2A39]">{tag}</span>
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
                      policy={attemptPolicy}
                      profile={profile}
                      usedAttempts={usedAttempts[attemptKey] ?? 0}
                      examOrRoleName={careerLinkedExam?.shortName ?? career.title}
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Detailed Handbook View */}
      <div className="lg:col-span-8 min-w-0">
        <CareerDetailView
          career={activeCareer}
          sectorCategory={categories.find((c) => c.id === activeCareer.categoryId)}
          exams={exams}
          profile={profile}
          eligibility={activeEligibility}
          linkedExam={linkedExam}
          decision={decisions[activeCareer.id]}
          appliedNotes={appliedNotes}
          examCart={examCart}
          usedAttempts={usedAttempts}
          requestedExams={requestedExams}
          byokSync={byokSync}
          onSetDecision={onSetDecision}
          onSaveNote={onSaveNote}
          onDeleteNote={onDeleteNote}
          onToggleExamCart={onToggleExamCart}
          onOpenExam={onOpenExam}
          onChangeUsedAttempts={onChangeUsedAttempts}
          onRequestExam={onRequestExam}
          onHoverIneligible={onHoverIneligible}
          onFlowchartNodeInspect={onFlowchartNodeInspect}
          onExpandFlowchart={onExpandFlowchart}
          onJourneyExamDrillDown={onJourneyExamDrillDown}
        />
      </div>
    </div>
  );
};
