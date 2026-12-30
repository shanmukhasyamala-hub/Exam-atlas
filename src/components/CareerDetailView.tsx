import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BellPlus,
  BookmarkCheck,
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  ShoppingBag,
  Sun,
  XCircle,
} from 'lucide-react';
import type {
  AppliedNote,
  CareerCategory,
  CareerRole,
  DecisionStatus,
  EligibilityResult,
  ExamRecord,
  ExamRequestRecord,
  UserProfile,
} from '../types/atlas';
import type { ByokSyncController } from '../services/byokNoticeCheck';
import { buildExamRequestKey } from '../services/examRequests';
import { getAttemptsPolicyForCareer } from '../utils/attempts';
import { buildCareerJourneyBlueprint } from '../utils/careerJourney';
import { evaluateEligibility } from '../utils/eligibility';
import { AppliedNotePanel } from './AppliedNotePanel';
import { AttemptsCalculatorTable, AttemptsCompactBadge } from './AttemptsSection';
import { CareerJourneyFlowchart } from './CareerJourneyFlowchart';
import { ExamDrillDownView } from './ExamDrillDownView';
import type { ActiveRealityCheck } from './ExamFlowchart';
import { OfficialSyncBadge } from './OfficialSyncBadge';
import { SampleQuestionsPanel } from './SampleQuestionsPanel';

interface CareerDetailViewProps {
  career: CareerRole;
  sectorCategory?: CareerCategory;
  exams: ExamRecord[];
  profile: UserProfile;
  eligibility: EligibilityResult;
  linkedExam?: ExamRecord;
  decision?: DecisionStatus;
  appliedNotes: Record<string, AppliedNote>;
  examCart: string[];
  usedAttempts: Record<string, number>;
  requestedExams: Record<string, ExamRequestRecord>;
  byokSync: ByokSyncController;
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

const DECISION_OPTIONS: DecisionStatus[] = ['Considering', 'Target 2027', 'Ruled Out'];

export const CareerDetailView: React.FC<CareerDetailViewProps> = ({
  career,
  sectorCategory,
  exams,
  profile,
  eligibility,
  linkedExam,
  decision,
  appliedNotes,
  examCart,
  usedAttempts,
  requestedExams,
  byokSync,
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
  const [drillDownExamId, setDrillDownExamId] = useState<string | null>(null);

  // Reset inline exam drill-down whenever the user selects a different job
  useEffect(() => {
    setDrillDownExamId(null);
  }, [career.id]);

  const journeyBlueprint = useMemo(
    () => buildCareerJourneyBlueprint(career, exams),
    [career, exams],
  );

  const drillDownExam = useMemo(
    () => (drillDownExamId ? exams.find((e) => e.id === drillDownExamId) ?? null : null),
    [drillDownExamId, exams],
  );

  const careerAttemptsPolicy = useMemo(
    () => getAttemptsPolicyForCareer(career, linkedExam),
    [career, linkedExam],
  );

  const attemptTrackingKey = linkedExam?.id ?? career.id;
  const attemptTrackingName = linkedExam?.shortName ?? career.title;
  const currentUsedAttempts = usedAttempts[attemptTrackingKey] ?? 0;

  const appliedNote = appliedNotes[career.id];
  const isLinkedExamInCart = linkedExam ? examCart.includes(linkedExam.id) : false;

  const handleDrillDownClick = (
    examId: string,
    stageTitle: string,
    mascotTip?: string,
    triggerEl?: HTMLElement | null,
  ) => {
    const openNow = () => {
      setDrillDownExamId(examId);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    if (onJourneyExamDrillDown) {
      onJourneyExamDrillDown(examId, stageTitle, mascotTip, triggerEl, openNow);
    } else {
      openNow();
    }
  };

  if (drillDownExam) {
    const drillEligibility = evaluateEligibility(profile, drillDownExam.eligibility);
    return (
      <ExamDrillDownView
        career={career}
        exam={drillDownExam}
        profile={profile}
        eligibility={drillEligibility}
        appliedNote={appliedNotes[drillDownExam.id]}
        isInCart={examCart.includes(drillDownExam.id)}
        usedAttempts={usedAttempts}
        byokSync={byokSync}
        onBackToRoadmap={() => setDrillDownExamId(null)}
        onToggleExamCart={onToggleExamCart}
        onSaveNote={onSaveNote}
        onDeleteNote={onDeleteNote}
        onChangeUsedAttempts={onChangeUsedAttempts}
        onFlowchartNodeInspect={onFlowchartNodeInspect}
        onExpandFlowchart={onExpandFlowchart}
      />
    );
  }

  return (
    <article className="space-y-6">
      {/* Main Handbook Card */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 sm:p-7">
        {/* Clean unboxed top metadata kicker + Official Sync Engine status */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52606D] mb-2">
          <div className="flex flex-wrap items-center gap-2">
            <span>{career.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span>{career.sector}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
          {linkedExam && (
            <OfficialSyncBadge
              exam={linkedExam}
              hasByokKey={byokSync.hasByokKey}
              isChecking={Boolean(byokSync.checkingExamIds[linkedExam.id])}
              checkResult={byokSync.checkResults[linkedExam.id]}
              personalOverride={byokSync.personalOverrides[linkedExam.id]}
              onCheckLatestNotice={byokSync.onCheckLatestNotice}
              onOpenAiSyncSettings={byokSync.onOpenAiSyncSettings}
              onSaveToPersonalView={byokSync.onSaveToPersonalView}
              onResetPersonalView={byokSync.onResetPersonalView}
              onDismissCheckResult={byokSync.onDismissCheckResult}
            />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {sectorCategory?.tier === 'tier2' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E2DDD3] bg-[#F9F7F2] text-xs font-medium text-[#52606D]">
                <Clock className="w-3.5 h-3.5" />
                <span>Tier 2 • Detailed Exam Roadmap Coming Soon</span>
              </span>
            )}
            <AttemptsCompactBadge
              policy={careerAttemptsPolicy}
              profile={profile}
              usedAttempts={currentUsedAttempts}
              examOrRoleName={attemptTrackingName}
              size="sm"
            />
          </div>
        </div>

        <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#1C2A39]">
          {career.title}
        </h2>
        <p className="mt-2.5 text-sm sm:text-[15px] text-[#52606D] leading-relaxed max-w-3xl">
          {career.description}
        </p>

        {/* Clear Eligibility Reason Callout if Not Eligible (never hides content) */}
        {!eligibility.eligible && eligibility.reasons.length > 0 && (
          <div
            onMouseEnter={() => {
              if (eligibility.suggestion) onHoverIneligible?.(eligibility.suggestion);
            }}
            className="mt-4 rounded-lg bg-[#F5E6E6] border border-[#E5CACA] px-4 py-3 text-xs text-[#8C2D32]"
          >
            <p className="font-semibold">Why this shows Not Eligible for your current profile:</p>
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

        {/* Honest 2-Line "Day in the Life" Snapshot */}
        <div className="mt-5 rounded-xl bg-[#F9F7F2] border border-[#E2DDD3] p-4">
          <div className="flex items-start gap-2.5">
            <Sun className="w-4 h-4 text-[#1C2A39] mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-[#1C2A39]">Day in the Life (Honest Snapshot)</p>
              <p className="text-xs sm:text-sm text-[#1C2A39]/90 mt-1 leading-relaxed">
                {career.dayInTheLife}
              </p>
            </div>
          </div>
        </div>

        {/* Decision Tags + Exam Cart + Primary Exam Shortcut */}
        <div className="mt-5 pt-5 border-t border-[#E2DDD3] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#52606D] mr-1">Decision:</span>
            {DECISION_OPTIONS.map((tag) => {
              const active = decision === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onSetDecision(career.id, active ? undefined : tag)}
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
            {linkedExam && (
              <>
                <button
                  type="button"
                  onClick={(e) => onToggleExamCart(linkedExam.id, e.currentTarget)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isLinkedExamInCart
                      ? 'bg-[#E3EADD] border-[#9BB693] text-[#2C4A2E]'
                      : 'bg-[#1C2A39] border-[#1C2A39] text-[#FFFFFF] hover:bg-[#2A3D52]'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>
                    {isLinkedExamInCart
                      ? `In Exam Cart (${linkedExam.shortName})`
                      : `Add ${linkedExam.shortName} to Cart`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenExam(linkedExam.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] hover:border-[#1C2A39] text-xs font-medium text-[#1C2A39] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Open {linkedExam.shortName} Dossier</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* 20-Point Structured Career Handbook Grid */}
        <div className="mt-6 pt-6 border-t border-[#E2DDD3]">
          <h3 className="text-base font-serif font-bold text-[#1C2A39] mb-4 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-[#1C2A39]" />
            <span>Complete 20-Point Career Profile</span>
          </h3>

          <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-xs sm:text-sm">
            <div className="pb-3 border-b border-[#E2DDD3]">
              <dt className="text-xs font-semibold text-[#52606D]">Main Responsibilities</dt>
              <dd className="mt-1.5 space-y-1 text-[#1C2A39]">
                {career.mainResponsibilities.map((item) => (
                  <p key={item} className="leading-relaxed">
                    • {item}
                  </p>
                ))}
              </dd>
            </div>

            <div className="pb-3 border-b border-[#E2DDD3]">
              <dt className="text-xs font-semibold text-[#52606D]">
                Salary Range &amp; Compensation Benchmark
              </dt>
              <dd className="mt-1.5 text-[#1C2A39] font-medium leading-relaxed tabular-nums">
                {career.salaryRange}
              </dd>
              <p className="text-[11px] text-[#52606D] mt-1">Source: {career.salarySourceNote}</p>
            </div>

            <div className="pb-3 border-b border-[#E2DDD3]">
              <dt className="text-xs font-semibold text-[#52606D]">
                Minimum &amp; Preferred Qualification
              </dt>
              <dd className="mt-1 text-[#1C2A39] leading-relaxed">
                <span className="font-semibold">Min:</span> {career.minQualification}
                <br />
                <span className="font-semibold">Preferred:</span> {career.preferredQualification}
              </dd>
            </div>

            <div className="pb-3 border-b border-[#E2DDD3]">
              <dt className="text-xs font-semibold text-[#52606D]">Age Limit &amp; Relaxations</dt>
              <dd className="mt-1 text-[#1C2A39] leading-relaxed tabular-nums">
                {career.ageLimitText}
              </dd>
            </div>

            <div className="pb-3 border-b border-[#E2DDD3]">
              <dt className="text-xs font-semibold text-[#52606D]">Competitive Exams Required</dt>
              <dd className="mt-1 text-[#1C2A39] leading-relaxed">
                {career.competitiveExams.join(' · ')}
              </dd>
            </div>

            <div className="pb-3 border-b border-[#E2DDD3]">
              <dt className="text-xs font-semibold text-[#52606D]">
                Entrance Exams &amp; Certifications
              </dt>
              <dd className="mt-1 text-[#1C2A39] leading-relaxed">
                <span className="font-semibold">Entrance:</span> {career.entranceExams.join(', ')}
                <br />
                <span className="font-semibold">Certs:</span> {career.certifications.join(', ')}
              </dd>
            </div>

            <div className="pb-3 border-b border-[#E2DDD3]">
              <dt className="text-xs font-semibold text-[#52606D]">Selection Process</dt>
              <dd className="mt-1 text-[#1C2A39] leading-relaxed">{career.selectionProcess}</dd>
            </div>

            <div className="pb-3 border-b border-[#E2DDD3]">
              <dt className="text-xs font-semibold text-[#52606D]">Required Skills</dt>
              <dd className="mt-1 text-[#1C2A39] leading-relaxed">
                {career.requiredSkills.join(' · ')}
              </dd>
            </div>

            <div className="pb-3 border-b border-[#E2DDD3]">
              <dt className="text-xs font-semibold text-[#52606D]">Career Growth &amp; Promotions</dt>
              <dd className="mt-1 text-[#1C2A39] leading-relaxed">{career.growthPromotions}</dd>
            </div>

            <div className="pb-3 border-b border-[#E2DDD3]">
              <dt className="text-xs font-semibold text-[#52606D]">
                Opportunities &amp; Work Environment
              </dt>
              <dd className="mt-1 text-[#1C2A39] leading-relaxed">
                {career.opportunities}
                <span className="block text-xs text-[#52606D] mt-1">{career.workEnvironment}</span>
              </dd>
            </div>

            <div className="pb-3 border-b border-[#E2DDD3]">
              <dt className="text-xs font-semibold text-[#52606D]">
                Related Exams &amp; Further Study
              </dt>
              <dd className="mt-1 text-[#1C2A39] leading-relaxed">
                <span className="font-semibold">Related:</span> {career.relatedExams.join(', ')}
                <br />
                <span className="font-semibold">Further Study:</span>{' '}
                {career.furtherStudyOptions.join(', ')}
              </dd>
            </div>

            <div className="pb-3 border-b border-[#E2DDD3] flex flex-col justify-between">
              <div>
                <dt className="text-xs font-semibold text-[#52606D]">Official Recruitment Portal</dt>
                <dd className="mt-1">
                  <a
                    href={career.officialWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#1C2A39] underline underline-offset-2 hover:text-[#2C4A2E]"
                  >
                    <span>{career.officialWebsite}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </dd>
              </div>
              <p className="mt-2 text-[11px] text-[#52606D]">
                Verified dates built in — use &ldquo;Check Latest Notice&rdquo; above to visit the
                portal directly or check with your own Gemini API key.
              </p>
            </div>
          </dl>
        </div>

        {/* Personal Applied Notes Panel */}
        <div className="mt-6">
          <AppliedNotePanel
            itemId={career.id}
            itemType="career"
            itemTitle={career.title}
            existingNote={appliedNote}
            onSave={onSaveNote}
            onDelete={onDeleteNote}
          />
        </div>
      </div>

      {/* Category-Wise Attempt Limits & Personal Attempts Calculator */}
      <AttemptsCalculatorTable
        itemKey={attemptTrackingKey}
        examOrRoleName={attemptTrackingName}
        policy={careerAttemptsPolicy}
        profile={profile}
        usedAttempts={currentUsedAttempts}
        onChangeUsedAttempts={onChangeUsedAttempts}
      />

      {/* Tier 1 Verified Career-Journey Flowchart OR Tier 2 Honest Coming Soon Request Banner */}
      {sectorCategory?.tier === 'tier2' && !linkedExam ? (
        <section
          data-testid="tier2-roadmap-coming-soon"
          className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 sm:p-6 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#F9F7F2] border border-[#E2DDD3] text-[11px] font-semibold text-[#52606D]">
                <Clock className="w-3 h-3" />
                <span>Roadmap Coming Soon</span>
              </span>
              <h3 className="text-lg font-serif font-bold text-[#1C2A39] mt-2">
                Verified Exam Flowchart in Progress for {career.title}
              </h3>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-[#52606D] leading-relaxed max-w-2xl">
            We only publish paper-by-paper trees and exact cutoffs after verifying official
            notifications. Click below to bump{' '}
            <strong className="text-[#1C2A39]">{career.title}</strong> ({sectorCategory.name}) up
            our verification queue.
          </p>
          <div>
            {requestedExams[buildExamRequestKey(sectorCategory.id, career.title)] ? (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E3EADD] border border-[#C5D4BC] text-xs font-medium text-[#2C4A2E]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Requested! We&apos;ll prioritize this next.</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onRequestExam(sectorCategory, career.title)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C2A39] hover:bg-[#2A3D52] text-[#FFFFFF] text-xs font-medium transition-colors cursor-pointer"
              >
                <BellPlus className="w-3.5 h-3.5" />
                <span>Request this exam</span>
              </button>
            )}
          </div>
        </section>
      ) : (
        <CareerJourneyFlowchart
          blueprint={journeyBlueprint}
          exams={exams}
          onDrillDownExam={handleDrillDownClick}
        />
      )}

      {/* Sample Questions from Primary Linked Exam */}
      {linkedExam && linkedExam.sampleQuestions.length > 0 && (
        <SampleQuestionsPanel
          examShortName={linkedExam.shortName}
          questions={linkedExam.sampleQuestions}
        />
      )}
    </article>
  );
};
