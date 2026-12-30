import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  GitBranch,
  Info,
  Sparkles,
} from 'lucide-react';
import type {
  CareerJourneyBlueprint,
  CareerJourneyStageNode,
  ExamRecord,
} from '../types/atlas';

interface CareerJourneyFlowchartProps {
  blueprint: CareerJourneyBlueprint;
  exams: ExamRecord[];
  onDrillDownExam: (
    examId: string,
    stageTitle: string,
    mascotTip?: string,
    triggerEl?: HTMLElement | null,
  ) => void;
  onInspectStage?: (stage: CareerJourneyStageNode) => void;
}

const VerticalConnector: React.FC<{ label?: string; muted?: boolean }> = ({
  label,
  muted = false,
}) => (
  <div className="flex flex-col items-center my-1.5" aria-hidden="true">
    <div
      className={`w-px h-4 ${
        muted ? 'border-l border-dashed border-[#C7C0B4] bg-transparent' : 'bg-[#B5ADA0]'
      }`}
    />
    {label && (
      <span className="my-1 px-2.5 py-0.5 rounded bg-[#FFFFFF] border border-[#E2DDD3] text-[11px] font-medium text-[#52606D] whitespace-nowrap">
        {label}
      </span>
    )}
    {label && <div className="w-px h-2.5 bg-[#B5ADA0]" />}
    <ArrowDown className={`w-3.5 h-3.5 -mt-1 ${muted ? 'text-[#B5ADA0]' : 'text-[#52606D]'}`} />
  </div>
);

export const CareerJourneyFlowchart: React.FC<CareerJourneyFlowchartProps> = ({
  blueprint,
  exams,
  onDrillDownExam,
  onInspectStage,
}) => {
  const [selectedRouteId, setSelectedRouteId] = useState<string>(
    blueprint.routes[0]?.id ?? 'primary',
  );
  const [activeStageId, setActiveStageId] = useState<string>(
    blueprint.stages[0]?.id ?? '',
  );

  // Reset route & selected stage whenever career changes
  useEffect(() => {
    setSelectedRouteId(blueprint.routes[0]?.id ?? 'primary');
    setActiveStageId(blueprint.stages[0]?.id ?? '');
  }, [blueprint.careerId, blueprint.routes, blueprint.stages]);

  const activeRoute = useMemo(
    () =>
      blueprint.routes.find((r) => r.id === selectedRouteId) ??
      blueprint.routes[0],
    [blueprint.routes, selectedRouteId],
  );

  const startStageIndex = useMemo(() => {
    if (!activeRoute) return 0;
    const idx = blueprint.stages.findIndex((s) => s.id === activeRoute.startsAtStageId);
    return idx >= 0 ? idx : 0;
  }, [activeRoute, blueprint.stages]);

  const activeStage = useMemo(
    () =>
      blueprint.stages.find((s) => s.id === activeStageId) ??
      blueprint.stages[startStageIndex] ??
      blueprint.stages[0],
    [blueprint.stages, activeStageId, startStageIndex],
  );

  const examLookup = useMemo(() => {
    const map = new Map<string, ExamRecord>();
    exams.forEach((e) => map.set(e.id, e));
    return map;
  }, [exams]);

  return (
    <section
      data-testid="career-journey-flowchart"
      className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E2DDD3]">
        <div>
          <p className="text-xs font-medium text-[#52606D] flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#1C2A39]" />
            <span>{blueprint.governingBody}</span>
          </p>
          <h3 className="text-lg sm:text-xl font-serif font-bold text-[#1C2A39] mt-1">
            {blueprint.heading}
          </h3>
          <p className="text-xs text-[#52606D] mt-1 leading-relaxed">
            {blueprint.subtitle}
          </p>
        </div>

        {activeRoute && (
          <div className="rounded-lg bg-[#E3EADD] px-3 py-1.5 text-xs font-semibold text-[#2C4A2E] tabular-nums whitespace-nowrap shrink-0">
            Timeline: {activeRoute.estimatedDuration}
          </div>
        )}
      </div>

      {/* Entry Route Switcher / Parallel Entry Header */}
      <div className="mt-5">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <p className="text-xs font-semibold text-[#1C2A39] flex items-center gap-1.5">
            <GitBranch className="w-3.5 h-3.5 text-[#1C2A39]" />
            <span>
              {blueprint.routes.length > 1
                ? 'Choose Your Entry Route'
                : 'Official Entry Route'}
            </span>
          </p>
          {blueprint.routes.length > 1 && (
            <span className="text-[11px] text-[#52606D]">
              Click a route to trace its exact starting stage
            </span>
          )}
        </div>

        <div
          className={`grid gap-3 ${
            blueprint.routes.length > 1 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {blueprint.routes.map((route) => {
            const isSelected = activeRoute?.id === route.id;
            return (
              <button
                key={route.id}
                type="button"
                data-testid={`journey-route-${route.id}`}
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedRouteId(route.id);
                  const targetStage = blueprint.stages.find(
                    (s) => s.id === route.startsAtStageId,
                  );
                  if (targetStage) setActiveStageId(targetStage.id);
                }}
                className={`text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#1C2A39] border-[#1C2A39] text-[#FFFFFF]'
                    : 'bg-[#F9F7F2] border-[#E2DDD3] text-[#1C2A39] hover:border-[#1C2A39]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs sm:text-sm font-serif font-bold leading-snug">
                    {route.label}
                  </p>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-[#E3EADD] text-[#2C4A2E]'
                        : 'bg-[#FFFFFF] border border-[#E2DDD3] text-[#52606D]'
                    }`}
                  >
                    {route.badge}
                  </span>
                </div>
                <p
                  className={`mt-1.5 text-[11px] leading-relaxed ${
                    isSelected ? 'text-[#E3EADD]' : 'text-[#52606D]'
                  }`}
                >
                  {route.requirement}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Direct-Entry Skip Callout Banner if starting beyond Stage 1 */}
      {startStageIndex > 0 && activeRoute && (
        <div
          data-testid="direct-entry-skip-banner"
          className="mt-4 rounded-lg bg-[#E3EADD] border border-[#B5CAA9] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-[#2C4A2E]"
        >
          <span className="font-medium">
            {activeRoute.label} skips Stage 1 and connects directly into{' '}
            <strong className="text-[#1C2A39]">
              Stage {blueprint.stages[startStageIndex]?.stageNumber}:{' '}
              {blueprint.stages[startStageIndex]?.title}
            </strong>
            .
          </span>
        </div>
      )}

      {/* Main Parchment Flowchart Canvas */}
      <div className="mt-5 rounded-xl bg-[#F9F7F2] border border-[#E2DDD3] p-4 sm:p-5">
        <div className="flex flex-col items-stretch">
          {blueprint.stages.map((stage, idx) => {
            const isSkipped = idx < startStageIndex;
            const isEntryTarget = idx === startStageIndex;
            const linkedExam = stage.examId ? examLookup.get(stage.examId) : undefined;
            const isClickableExam = Boolean(stage.examId && linkedExam);
            const isSelectedForCheck = activeStage?.id === stage.id;

            return (
              <React.Fragment key={stage.id}>
                {idx > 0 && (
                  <VerticalConnector
                    muted={isSkipped}
                    label={
                      isEntryTarget && startStageIndex > 0
                        ? `Direct Entry Connects Here -> Stage ${stage.stageNumber}`
                        : undefined
                    }
                  />
                )}

                <div
                  data-testid={`journey-stage-${stage.id}`}
                  data-skipped={isSkipped ? 'true' : 'false'}
                  className={`rounded-xl border transition-colors ${
                    isSkipped
                      ? 'bg-[#F9F7F2] border-dashed border-[#C7C0B4] opacity-65'
                      : stage.isFinalDesignation
                        ? 'bg-[#FFFFFF] border-[#9BB693]'
                        : isSelectedForCheck
                          ? 'bg-[#FFFFFF] border-[#1C2A39]'
                          : 'bg-[#FFFFFF] border-[#E2DDD3]'
                  }`}
                >
                  {/* Primary Stage Card Body */}
                  {isClickableExam && linkedExam ? (
                    <button
                      type="button"
                      data-testid={`journey-exam-node-${linkedExam.id}`}
                      onClick={(e) => {
                        setActiveStageId(stage.id);
                        onDrillDownExam(
                          linkedExam.id,
                          stage.title,
                          stage.mascotTip,
                          e.currentTarget,
                        );
                      }}
                      className="w-full text-left p-4 sm:p-5 rounded-xl hover:bg-[#F9F7F2]/60 transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C2A39]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-xs font-bold tabular-nums shrink-0 ${
                              isSkipped
                                ? 'bg-[#E2DDD3] text-[#52606D]'
                                : 'bg-[#1C2A39] text-[#FFFFFF]'
                            }`}
                          >
                            {stage.stageNumber}
                          </span>
                          <h4 className="text-sm sm:text-base font-serif font-bold text-[#1C2A39] group-hover:underline underline-offset-2">
                            {stage.title}
                          </h4>
                        </div>

                        <div className="flex items-center gap-2">
                          {isSkipped && (
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#E2DDD3]/70 text-[#52606D]">
                              Skipped on this route
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-md bg-[#F9F7F2] border border-[#E2DDD3] group-hover:border-[#1C2A39] group-hover:bg-[#1C2A39] group-hover:text-[#FFFFFF] text-[#1C2A39] transition-colors whitespace-nowrap shrink-0">
                            <span>Click for full exam flowchart</span>
                            <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>

                      <p className="mt-2 text-xs sm:text-sm text-[#52606D] leading-relaxed">
                        {stage.subtitle}
                      </p>

                      {stage.metaChips.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {stage.metaChips.map((chip) => (
                            <span
                              key={chip}
                              className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F9F7F2] border border-[#E2DDD3] text-[#1C2A39] tabular-nums"
                            >
                              {chip}
                            </span>
                          ))}
                        </div>
                      )}
                    </button>
                  ) : (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setActiveStageId(stage.id);
                        onInspectStage?.(stage);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveStageId(stage.id);
                          onInspectStage?.(stage);
                        }
                      }}
                      className="p-4 sm:p-5 cursor-pointer"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-xs font-bold tabular-nums shrink-0 ${
                              stage.isFinalDesignation
                                ? 'bg-[#E3EADD] text-[#2C4A2E]'
                                : isSkipped
                                  ? 'bg-[#E2DDD3] text-[#52606D]'
                                  : 'bg-[#1C2A39] text-[#FFFFFF]'
                            }`}
                          >
                            {stage.isFinalDesignation ? (
                              <Award className="w-3.5 h-3.5" />
                            ) : (
                              stage.stageNumber
                            )}
                          </span>
                          <h4 className="text-sm sm:text-base font-serif font-bold text-[#1C2A39]">
                            {stage.title}
                          </h4>
                        </div>

                        {stage.isFinalDesignation ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded bg-[#E3EADD] text-[#2C4A2E] whitespace-nowrap">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Final Designation</span>
                          </span>
                        ) : isSkipped ? (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#E2DDD3]/70 text-[#52606D]">
                            Skipped on this route
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#52606D]">
                            Click for reality check
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-xs sm:text-sm text-[#52606D] leading-relaxed">
                        {stage.subtitle}
                      </p>

                      {stage.metaChips.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {stage.metaChips.map((chip) => (
                            <span
                              key={chip}
                              className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F9F7F2] border border-[#E2DDD3] text-[#1C2A39] tabular-nums"
                            >
                              {chip}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Optional Parallel Branch Cards (e.g., CA Articleship + SPOM Sets A–D) */}
                      {stage.parallelBranches && stage.parallelBranches.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-[#E2DDD3]">
                          <div className="hidden sm:flex flex-col items-center mb-2" aria-hidden="true">
                            <div className="w-px h-3 bg-[#B5ADA0]" />
                            <div className="w-1/2 h-px bg-[#B5ADA0]" />
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {stage.parallelBranches.map((branch) => (
                              <div
                                key={branch.id}
                                data-testid={`parallel-branch-${branch.id}`}
                                className="rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] p-3.5"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-xs font-serif font-bold text-[#1C2A39] leading-snug">
                                    {branch.title}
                                  </p>
                                  {branch.badge && (
                                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#E3EADD] text-[#2C4A2E] whitespace-nowrap shrink-0">
                                      {branch.badge}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-[#52606D] mt-1">
                                  {branch.subtitle}
                                </p>
                                <ul className="mt-2.5 space-y-1 text-[11px] text-[#1C2A39]">
                                  {branch.details.map((line) => (
                                    <li key={line} className="leading-relaxed">
                                      • {line}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {stage.calloutNote && (
                        <div className="mt-3 rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#1C2A39]">
                          <Info className="w-3.5 h-3.5 text-[#2C4A2E] mt-0.5 shrink-0" />
                          <p className="leading-relaxed">{stage.calloutNote}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </React.Fragment>
            );
          })}
        </div>

        {/* Active Stage Reality Check Panel */}
        {activeStage && (
          <div className="mt-5 rounded-xl bg-[#FFFFFF] border border-[#E2DDD3] p-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] shrink-0">
                <Sparkles className="w-4 h-4 text-[#1C2A39]" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#2C4A2E]">
                  Stage {activeStage.stageNumber} Reality Check · {activeStage.title}
                </p>
                <p className="text-sm font-serif font-bold text-[#1C2A39] mt-0.5">
                  {activeStage.realityCheckTitle}
                </p>
                <p className="text-xs sm:text-sm text-[#1C2A39]/90 mt-1 leading-relaxed">
                  {activeStage.realityCheckText}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
