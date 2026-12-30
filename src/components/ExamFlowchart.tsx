import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowDown,
  Award,
  ChevronDown,
  ChevronRight,
  Clock,
  FileCheck2,
  Filter,
  Maximize2,
  Minimize2,
  Target,
} from 'lucide-react';
import type {
  ExamRecord,
  FlowchartStage,
  NotebookMainsBranch,
  NotebookPaperColumn,
  NotebookStageBranch,
  NotebookSubGroup,
} from '../types/atlas';
import { buildExamFlowchartTree, computeGrandTotalMarks } from '../utils/flowchartTree';

export interface ActiveRealityCheck {
  nodeId: string;
  nodeLabel: string;
  icon: FlowchartStage['realityCheckIcon'];
  title: string;
  text: string;
  passRateNote?: string;
}

interface ExamFlowchartProps {
  exam: ExamRecord;
  onNodeInspect?: (check: ActiveRealityCheck, element?: HTMLElement | null) => void;
  onExpandToggle?: (expanded: boolean, triggerElement?: HTMLElement | null) => void;
}

const RealityIcon: React.FC<{ icon: FlowchartStage['realityCheckIcon'] }> = ({ icon }) => {
  const cls = 'w-4 h-4 shrink-0 text-[#1C2A39]';
  switch (icon) {
    case 'alert':
      return <AlertTriangle className={cls} />;
    case 'filter':
      return <Filter className={cls} />;
    case 'clock':
      return <Clock className={cls} />;
    case 'target':
      return <Target className={cls} />;
    case 'award':
      return <Award className={cls} />;
    default:
      return <FileCheck2 className={cls} />;
  }
};

/**
 * Crisp vertical notebook connector arrow drawn in hairline ink.
 */
const DownConnector: React.FC<{ label?: string; heightClass?: string }> = ({
  label,
  heightClass = 'h-5',
}) => (
  <div className="flex flex-col items-center my-1" aria-hidden="true">
    <div className={`w-px ${heightClass} bg-[#B5ADA0]`} />
    {label && (
      <span className="my-1 px-2.5 py-0.5 rounded bg-[#F9F7F2] border border-[#E2DDD3] text-[11px] font-semibold text-[#1C2A39] tracking-wide whitespace-nowrap">
        {label}
      </span>
    )}
    {label && <div className="w-px h-3 bg-[#B5ADA0]" />}
    <ArrowDown className="w-3.5 h-3.5 text-[#52606D] -mt-1" />
  </div>
);

/**
 * Authentic notebook bracketed subject list (hairline left stem + clean horizontal ticks).
 */
const BracketedSubjectTree: React.FC<{ title?: string; items: string[] }> = ({ title, items }) => (
  <div className="mt-3 pt-2.5 border-t border-[#E2DDD3]">
    {title && (
      <p className="text-[11px] font-semibold text-[#52606D] mb-2">{title}</p>
    )}
    <ul className="relative pl-4 space-y-1.5">
      <span
        aria-hidden="true"
        className="absolute left-1 top-1.5 bottom-1.5 w-px bg-[#B5ADA0]"
      />
      {items.map((item) => (
        <li
          key={item}
          className="relative text-xs text-[#1C2A39] leading-snug pl-2"
        >
          <span
            aria-hidden="true"
            className="absolute -left-3 top-2 w-2.5 h-px bg-[#B5ADA0]"
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  </div>
);

export const ExamFlowchart: React.FC<ExamFlowchartProps> = ({
  exam,
  onNodeInspect,
  onExpandToggle,
}) => {
  const tree = useMemo(() => buildExamFlowchartTree(exam), [exam]);
  const grandTotalMarks = useMemo(() => computeGrandTotalMarks(tree), [tree]);

  const defaultCheck = useMemo<ActiveRealityCheck>(() => {
    const firstStage = tree.stages[0];
    const secondCol = firstStage?.columns?.[1];
    if (secondCol) {
      return {
        nodeId: secondCol.id,
        nodeLabel: secondCol.title,
        icon: 'alert',
        title: secondCol.realityCheckTitle,
        text: secondCol.realityCheckText,
        passRateNote: secondCol.passRateNote,
      };
    }
    return {
      nodeId: firstStage?.id ?? 'root',
      nodeLabel: firstStage ? `${firstStage.name} (${firstStage.paperCount})` : tree.rootTitle,
      icon: firstStage?.realityCheckIcon ?? 'file',
      title: firstStage?.realityCheckTitle ?? tree.finalMilestone.realityCheckTitle,
      text: firstStage?.realityCheckText ?? tree.finalMilestone.realityCheckText,
      passRateNote: firstStage?.passRateNote ?? tree.finalMilestone.passRateNote,
    };
  }, [tree]);

  const [activeCheck, setActiveCheck] = useState<ActiveRealityCheck>(defaultCheck);
  const [isFullPage, setIsFullPage] = useState(false);
  const [collapsedBranches, setCollapsedBranches] = useState<Record<string, boolean>>({});

  // Sync default reality check whenever exam or Admin tree override updates
  useEffect(() => {
    setActiveCheck(defaultCheck);
  }, [defaultCheck]);

  // Esc key closes full-page flowchart cleanly
  useEffect(() => {
    if (!isFullPage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullPage(false);
        onExpandToggle?.(false, null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullPage, onExpandToggle]);

  const handleSelectNode = (
    check: ActiveRealityCheck,
    e?: React.MouseEvent<HTMLElement>,
  ) => {
    setActiveCheck(check);
    onNodeInspect?.(check, e?.currentTarget ?? null);
  };

  const toggleBranchCollapse = (branchId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCollapsedBranches((prev) => ({ ...prev, [branchId]: !prev[branchId] }));
  };

  const handleToggleFullPage = (
    next: boolean,
    e?: React.MouseEvent<HTMLButtonElement>,
  ) => {
    setIsFullPage(next);
    onExpandToggle?.(next, e?.currentTarget ?? null);
  };

  const renderPaperColumn = (col: NotebookPaperColumn) => {
    const isSelected = activeCheck.nodeId === col.id;
    return (
      <div key={col.id} className="flex flex-col items-center">
        <div className="hidden sm:flex flex-col items-center" aria-hidden="true">
          <div className="w-px h-4 bg-[#B5ADA0]" />
          <ArrowDown className="w-3 h-3 text-[#52606D] -mt-1 mb-1" />
        </div>
        <button
          type="button"
          onClick={(e) =>
            handleSelectNode(
              {
                nodeId: col.id,
                nodeLabel: col.title,
                icon: 'alert',
                title: col.realityCheckTitle,
                text: col.realityCheckText,
                passRateNote: col.passRateNote,
              },
              e,
            )
          }
          aria-pressed={isSelected}
          className={`w-full h-full flex flex-col justify-start items-stretch text-left rounded-xl border p-3.5 sm:p-4 transition-colors cursor-pointer ${
            isSelected
              ? 'bg-[#FFFFFF] border-[#1C2A39] ring-1 ring-[#1C2A39]/15'
              : 'bg-[#FFFFFF] border-[#E2DDD3] hover:border-[#1C2A39]/60'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-serif font-bold text-[#1C2A39]">{col.title}</p>
            {col.badge && (
              <span className="text-[11px] font-medium bg-[#E3EADD] text-[#2C4A2E] px-2 py-0.5 rounded whitespace-nowrap shrink-0">
                {col.badge}
              </span>
            )}
          </div>

          {/* Compact spec list (100 Que, 200 Marks, 2 Hours, MCQ Type, -ve Marking) */}
          {col.specs.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] font-medium text-[#52606D] tabular-nums">
              {col.specs.map((spec, idx) => (
                <span key={`${col.id}-spec-${idx}`} className="inline-flex items-center gap-1.5">
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[#B5ADA0]">
                      ·
                    </span>
                  )}
                  <span>{spec}</span>
                </span>
              ))}
            </div>
          )}

          {/* Bracketed subject tree */}
          {col.subjects.length > 0 && (
            <BracketedSubjectTree title={col.bracketTitle} items={col.subjects} />
          )}
        </button>
      </div>
    );
  };

  const renderSubGroupCard = (
    branch: NotebookMainsBranch,
    sub: NotebookSubGroup,
  ) => {
    const isSelected = activeCheck.nodeId === sub.id;
    return (
      <button
        key={sub.id}
        type="button"
        onClick={(e) =>
          handleSelectNode(
            {
              nodeId: sub.id,
              nodeLabel: sub.title,
              icon: 'file',
              title: sub.realityCheckTitle,
              text: sub.realityCheckText,
              passRateNote: branch.passRateNote,
            },
            e,
          )
        }
        aria-pressed={isSelected}
        className={`w-full h-full flex flex-col justify-start items-stretch text-left rounded-lg border p-3 transition-colors cursor-pointer ${
          isSelected
            ? 'bg-[#FFFFFF] border-[#1C2A39] ring-1 ring-[#1C2A39]/15'
            : 'bg-[#F9F7F2] border-[#E2DDD3] hover:bg-[#FFFFFF] hover:border-[#1C2A39]/60'
        }`}
      >
        <p className="text-xs font-bold text-[#1C2A39]">{sub.title}</p>
        {sub.subtitle && (
          <p className="text-[11px] text-[#52606D] mt-0.5 tabular-nums">{sub.subtitle}</p>
        )}
        {sub.items.length > 0 && <BracketedSubjectTree items={sub.items} />}
      </button>
    );
  };

  const renderMainsBranch = (
    branch: NotebookMainsBranch,
    fullMode: boolean,
    index: number,
    totalBranches: number,
  ) => {
    const isSelected = activeCheck.nodeId === branch.id;
    const isCollapsed = Boolean(collapsedBranches[branch.id]);
    const hasSubGroups = Boolean(branch.subGroups && branch.subGroups.length > 0);
    const isFourGrid = branch.subGroupsLayout === 'grid-4';
    const isTwoGrid = branch.subGroupsLayout === 'grid-2';

    const spanClass = isFourGrid
      ? 'lg:col-span-12'
      : isTwoGrid
        ? index === 1 && totalBranches >= 3
          ? 'lg:col-span-8'
          : 'lg:col-span-12'
        : totalBranches >= 2
          ? 'lg:col-span-4'
          : 'lg:col-span-12';

    return (
      <div key={branch.id} className={`flex flex-col ${spanClass}`}>
        {/* Branch stem */}
        <div className="hidden sm:flex flex-col items-center" aria-hidden="true">
          <div className="w-px h-4 bg-[#B5ADA0]" />
          <ArrowDown className="w-3 h-3 text-[#52606D] -mt-1 mb-1" />
        </div>

        <div
          className={`rounded-xl border transition-colors h-full flex flex-col ${
            isSelected
              ? 'bg-[#FFFFFF] border-[#1C2A39] ring-1 ring-[#1C2A39]/15'
              : 'bg-[#FFFFFF] border-[#E2DDD3]'
          }`}
        >
          {/* Clickable branch header */}
          <div className="flex items-start justify-between gap-2 p-3.5">
            <button
              type="button"
              onClick={(e) =>
                handleSelectNode(
                  {
                    nodeId: branch.id,
                    nodeLabel: `${branch.title} (${branch.paperCount})`,
                    icon: 'clock',
                    title: branch.realityCheckTitle,
                    text: branch.realityCheckText,
                    passRateNote: branch.passRateNote,
                  },
                  e,
                )
              }
              aria-pressed={isSelected}
              className="text-left flex-1 min-w-0 cursor-pointer"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-serif font-bold text-[#1C2A39]">
                  {branch.title} ({branch.paperCount})
                </span>
                {branch.badge && (
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded whitespace-nowrap ${
                      branch.badge === 'Qualifying'
                        ? 'bg-[#F9F7F2] border border-[#E2DDD3] text-[#52606D]'
                        : 'bg-[#E3EADD] text-[#2C4A2E]'
                    }`}
                  >
                    {branch.badge}
                  </span>
                )}
              </div>
              {branch.subtitle && (
                <p className="text-[11px] text-[#52606D] mt-1 tabular-nums">
                  {branch.subtitle}
                </p>
              )}
            </button>

            {hasSubGroups && (
              <button
                type="button"
                onClick={(e) => toggleBranchCollapse(branch.id, e)}
                aria-label={
                  isCollapsed
                    ? `Expand ${branch.title} papers`
                    : `Collapse ${branch.title} papers`
                }
                aria-expanded={!isCollapsed}
                className="p-1 rounded-md border border-[#E2DDD3] bg-[#F9F7F2] hover:border-[#1C2A39] text-[#52606D] hover:text-[#1C2A39] shrink-0 cursor-pointer"
              >
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>

          {/* Parallel / expandable sub-cards (Language: English & Indian Language; GS: Mains GS-1..4; Optional: Paper 1 & 2) */}
          {hasSubGroups && !isCollapsed && (
            <div className="px-3.5 pb-3.5 pt-1 border-t border-[#E2DDD3]">
              <div
                className={`mt-2.5 grid gap-2.5 ${
                  isFourGrid
                    ? fullMode
                      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                      : 'grid-cols-1 sm:grid-cols-2'
                    : isTwoGrid
                      ? 'grid-cols-1 sm:grid-cols-2'
                      : 'grid-cols-1'
                }`}
              >
                {branch.subGroups!.map((sub) => renderSubGroupCard(branch, sub))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderStageBranch = (stage: NotebookStageBranch, fullMode: boolean) => {
    const isStageSelected = activeCheck.nodeId === stage.id;
    return (
      <div key={stage.id} className="flex flex-col items-stretch w-full">
        {/* Centered Stage Branch Header Box */}
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={(e) =>
              handleSelectNode(
                {
                  nodeId: stage.id,
                  nodeLabel: `${stage.name} (${stage.paperCount})`,
                  icon: stage.realityCheckIcon,
                  title: stage.realityCheckTitle,
                  text: stage.realityCheckText,
                  passRateNote: stage.passRateNote,
                },
                e,
              )
            }
            aria-pressed={isStageSelected}
            className={`px-5 py-2.5 rounded-xl border transition-colors text-center cursor-pointer ${
              isStageSelected
                ? 'bg-[#1C2A39] border-[#1C2A39] text-[#FFFFFF]'
                : 'bg-[#FFFFFF] border-[#1C2A39]/40 hover:border-[#1C2A39] text-[#1C2A39]'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <span className="font-serif font-bold text-sm sm:text-base tracking-wide">
                {stage.name}
              </span>
              <span
                className={`text-xs font-semibold px-2 py-0.5 rounded tabular-nums ${
                  isStageSelected
                    ? 'bg-[#FFFFFF]/15 text-[#FFFFFF]'
                    : 'bg-[#E3EADD] text-[#2C4A2E]'
                }`}
              >
                ({stage.paperCount})
              </span>
            </div>
            <p
              className={`text-[11px] mt-0.5 ${
                isStageSelected ? 'text-[#E3EADD]' : 'text-[#52606D]'
              }`}
            >
              {stage.subtitle}
            </p>
          </button>
        </div>

        {/* Horizontal branch rail connecting stage header to child columns/branches */}
        {stage.layout === 'paper-columns' && stage.columns && stage.columns.length > 0 && (
          <div className="mt-1">
            {stage.columns.length > 1 && (
              <div className="hidden sm:flex flex-col items-center" aria-hidden="true">
                <div className="w-px h-3.5 bg-[#B5ADA0]" />
                <div className="w-1/2 h-px bg-[#B5ADA0]" />
              </div>
            )}
            <div
              className={`grid gap-3.5 mt-2 sm:mt-0 ${
                stage.columns.length === 1
                  ? 'grid-cols-1 max-w-md mx-auto'
                  : 'grid-cols-1 sm:grid-cols-2'
              }`}
            >
              {stage.columns.map((col) => renderPaperColumn(col))}
            </div>
          </div>
        )}

        {stage.layout === 'parallel-branches' && stage.branches && stage.branches.length > 0 && (
          <div className="mt-1">
            <div className="hidden lg:flex flex-col items-center" aria-hidden="true">
              <div className="w-px h-3.5 bg-[#B5ADA0]" />
              <div className="w-[68%] h-px bg-[#B5ADA0]" />
            </div>
            {/* Balanced 12-column notebook grid for Mains parallel branches (Essay (1) · Language (2) · GS (4) · Optional (2)) */}
            <div className="mt-2 lg:mt-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
              {stage.branches.map((branch, idx) =>
                renderMainsBranch(branch, fullMode, idx, stage.branches!.length),
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderTreeBody = (fullMode: boolean) => {
    const isFinalSelected = activeCheck.nodeId === 'final-interview';

    return (
      <div className={fullMode ? 'min-w-[980px] max-w-[1320px] mx-auto w-full' : 'w-full'}>
        {/* 1. Centered Root Header Box (e.g. UPSC EXAM • 2026) */}
        <div className="flex flex-col items-center">
          <div
            data-testid="flowchart-root-node"
            className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-[#1C2A39] text-[#FFFFFF] border border-[#1C2A39]"
          >
            <span className="font-serif font-bold text-base sm:text-lg tracking-wide">
              {tree.rootTitle}
            </span>
            <span aria-hidden="true" className="text-[#E3EADD]">
              •
            </span>
            <span className="text-xs sm:text-sm font-semibold text-[#E3EADD] tabular-nums">
              {tree.cycleYear}
            </span>
          </div>
        </div>

        {/* 2. Stage Branches (Side-by-side in Full Page mode; clean hierarchical flow inline) */}
        {fullMode && tree.stages.length === 2 ? (
          <div className="mt-1">
            {/* Crisp SVG/CSS branching connector from Root to Stage 1 & Stage 2 */}
            <div className="flex flex-col items-center" aria-hidden="true">
              <div className="w-px h-5 bg-[#B5ADA0]" />
              <div className="w-[62%] h-px bg-[#B5ADA0]" />
            </div>
            <div className="grid grid-cols-12 gap-6 items-start">
              <div className="col-span-5 flex flex-col items-center">
                <div className="flex flex-col items-center" aria-hidden="true">
                  <div className="w-px h-4 bg-[#B5ADA0]" />
                  <ArrowDown className="w-3.5 h-3.5 text-[#52606D] -mt-1 mb-1" />
                </div>
                {renderStageBranch(tree.stages[0], true)}
              </div>
              <div className="col-span-7 flex flex-col items-center">
                <div className="flex flex-col items-center" aria-hidden="true">
                  <div className="w-px h-4 bg-[#B5ADA0]" />
                  <ArrowDown className="w-3.5 h-3.5 text-[#52606D] -mt-1 mb-1" />
                </div>
                {renderStageBranch(tree.stages[1], true)}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {tree.stages.map((stage, idx) => (
              <React.Fragment key={stage.id}>
                <DownConnector
                  label={
                    idx === 0
                      ? undefined
                      : `Clear ${tree.stages[idx - 1].name} → ${stage.name}`
                  }
                />
                {renderStageBranch(stage, fullMode)}
              </React.Fragment>
            ))}
          </div>
        )}

        {/* 3. Final Interview & Grand Total Marks Summary Strip */}
        <DownConnector label={tree.finalMilestone.arrowLabel} heightClass="h-6" />

        <button
          type="button"
          data-testid="flowchart-final-milestone"
          onClick={(e) =>
            handleSelectNode(
              {
                nodeId: 'final-interview',
                nodeLabel: tree.finalMilestone.title,
                icon: 'award',
                title: tree.finalMilestone.realityCheckTitle,
                text: tree.finalMilestone.realityCheckText,
                passRateNote: tree.finalMilestone.passRateNote,
              },
              e,
            )
          }
          aria-pressed={isFinalSelected}
          className={`w-full text-left rounded-xl border p-4 sm:p-5 transition-colors cursor-pointer ${
            isFinalSelected
              ? 'bg-[#FFFFFF] border-[#1C2A39] ring-1 ring-[#1C2A39]/15'
              : 'bg-[#FFFFFF] border-[#E2DDD3] hover:border-[#1C2A39]/70'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="font-serif font-bold text-base text-[#1C2A39]">
                {tree.finalMilestone.title}
              </p>
              <p className="text-xs text-[#52606D] mt-0.5">
                {tree.finalMilestone.subtitle}
              </p>
            </div>

            {/* Exact Marks Math Strip */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm tabular-nums">
              <div className="rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] px-3 py-1.5">
                <span className="text-[#52606D]">{tree.finalMilestone.primaryStageLabel}: </span>
                <span className="font-bold text-[#1C2A39]">
                  {tree.finalMilestone.primaryStageMarks} marks
                </span>
              </div>
              <span aria-hidden="true" className="font-bold text-[#52606D]">
                +
              </span>
              <div className="rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] px-3 py-1.5">
                <span className="text-[#52606D]">{tree.finalMilestone.interviewLabel}: </span>
                <span className="font-bold text-[#1C2A39]">
                  {tree.finalMilestone.interviewMarks} marks
                </span>
              </div>
              <span aria-hidden="true" className="font-bold text-[#52606D]">
                =
              </span>
              <div className="rounded-lg bg-[#E3EADD] border border-[#B5CAA9] px-3.5 py-1.5">
                <span className="text-[#2C4A2E] font-medium">
                  {tree.finalMilestone.grandTotalLabel}:{' '}
                </span>
                <span className="font-bold text-[#1C2A39]">{grandTotalMarks} marks</span>
              </div>
            </div>
          </div>
        </button>

        {/* 4. Active Story-Style Reality Check Panel */}
        <div
          className="mt-5 rounded-xl bg-[#F9F7F2] border border-[#E2DDD3] p-4 sm:p-5"
          data-testid="reality-check-card"
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5 p-2 rounded-lg bg-[#FFFFFF] border border-[#E2DDD3] shrink-0">
              <RealityIcon icon={activeCheck.icon} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#2C4A2E]">
                Story-Style Reality Check · {activeCheck.nodeLabel}
              </p>
              <p className="text-sm font-serif font-bold text-[#1C2A39] mt-0.5">
                {activeCheck.title}
              </p>
              <p className="text-xs sm:text-sm text-[#1C2A39]/90 mt-1.5 leading-relaxed">
                {activeCheck.text}
              </p>
              {activeCheck.passRateNote && (
                <p className="text-[11px] font-medium text-[#52606D] mt-2 tabular-nums">
                  Real-world funnel: {activeCheck.passRateNote}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <section className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-[#E2DDD3]">
          <div>
            <p className="text-xs text-[#52606D]">
              Notebook-Tree Process Map · Click any stage, paper, or GS card for its reality check
            </p>
            <h3 className="text-lg font-serif font-bold text-[#1C2A39] mt-0.5">
              {exam.shortName} Hierarchical Flowchart
            </h3>
          </div>
          <button
            type="button"
            onClick={(e) => handleToggleFullPage(true, e)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] hover:bg-[#FFFFFF] hover:border-[#1C2A39] text-xs font-medium text-[#1C2A39] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Expand to Full Page</span>
          </button>
        </div>

        <div className="bg-[#F9F7F2]/65 border border-[#E2DDD3] rounded-xl p-4 sm:p-5">
          {renderTreeBody(false)}
        </div>
      </section>

      {/* Distraction-Free Full-Page Notebook-Tree Flowchart Modal (portaled to body for full viewport coverage) */}
      {isFullPage &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${exam.name} Full-Page Process Flowchart`}
            className="fixed inset-0 z-[55] bg-[#F9F7F2] overflow-y-auto"
          >
            <div className="sticky top-0 z-10 bg-[#F9F7F2]/95 backdrop-blur-sm border-b border-[#E2DDD3]">
              <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-[#52606D]">
                    Full-Page Notebook Tree · Click any box for its reality check · Press Esc to exit
                  </p>
                  <h2 className="text-lg sm:text-xl font-serif font-bold text-[#1C2A39] truncate">
                    {exam.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={(e) => handleToggleFullPage(false, e)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C2A39] text-[#FFFFFF] hover:bg-[#2A3D52] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Exit Full Page</span>
                </button>
              </div>
            </div>

            <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-8 pb-28 overflow-x-auto">
              {renderTreeBody(true)}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};
