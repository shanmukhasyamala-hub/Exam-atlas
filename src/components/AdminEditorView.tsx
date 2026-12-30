import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  ExternalLink,
  Flag,
  Lock,
  RefreshCw,
  Save,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import type {
  AuthUser,
  ExamRecord,
  FlaggedIssue,
  OfficialCheckResponse,
  OfficialUpdateDiff,
} from '../types/atlas';
import { getConfiguredAdminEmail, isAdminUser } from '../utils/authClient';
import {
  buildExamFlowchartTree,
  updateTreeMarksAndMeta,
} from '../utils/flowchartTree';

interface AdminEditorViewProps {
  exams: ExamRecord[];
  flaggedIssues: FlaggedIssue[];
  authUser: AuthUser | null;
  onRequestSignIn: () => void;
  onFlagOutdated: (targetType: 'career' | 'exam', targetId: string, targetTitle: string, note: string) => void;
  onSaveExamOverride: (examId: string, patch: Partial<ExamRecord>) => void;
  onResolveFlag: (flagId: string) => void;
  onStartOfficialScan?: () => void;
  onFinishOfficialScan?: (foundDiffs: number) => void;
}

export const AdminEditorView: React.FC<AdminEditorViewProps> = ({
  exams,
  flaggedIssues,
  authUser,
  onRequestSignIn,
  onFlagOutdated,
  onSaveExamOverride,
  onResolveFlag,
  onStartOfficialScan,
  onFinishOfficialScan,
}) => {
  const hasAdminAccess = isAdminUser(authUser);
  const configuredAdminEmail = getConfiguredAdminEmail();

  const [selectedExamId, setSelectedExamId] = useState(exams[0]?.id ?? 'upsc-cse');
  const activeExam = exams.find((e) => e.id === selectedExamId) ?? exams[0];

  // Read-only flag state for regular users
  const [flagExamId, setFlagExamId] = useState<string | null>(null);
  const [flagNoteInput, setFlagNoteInput] = useState('');
  const [flagSuccessId, setFlagSuccessId] = useState<string | null>(null);

  // Editable form fields
  const [registrationDeadline, setRegistrationDeadline] = useState(activeExam.registrationDeadline);
  const [examDate, setExamDate] = useState(activeExam.examDate);
  const [applicationFee, setApplicationFee] = useState(activeExam.applicationFee);
  const [minAge, setMinAge] = useState(activeExam.eligibility.minAge);
  const [maxAge, setMaxAge] = useState(activeExam.eligibility.maxAge);
  const [syllabusSummary, setSyllabusSummary] = useState(activeExam.syllabusSummary);
  const [officialWebsite, setOfficialWebsite] = useState(activeExam.officialWebsite);
  const [firstRealityCheck, setFirstRealityCheck] = useState(
    activeExam.flowchart[1]?.realityCheckText ?? activeExam.flowchart[0]?.realityCheckText ?? '',
  );

  // Flowchart Notebook-Tree dynamic fields (marks, paper counts, cycle year, subjects)
  const initialTree = buildExamFlowchartTree(activeExam);
  const [treeCycleYear, setTreeCycleYear] = useState(initialTree.cycleYear);
  const [treePrimaryMarks, setTreePrimaryMarks] = useState(
    initialTree.finalMilestone.primaryStageMarks,
  );
  const [treeInterviewMarks, setTreeInterviewMarks] = useState(
    initialTree.finalMilestone.interviewMarks,
  );
  const [treeStage1Count, setTreeStage1Count] = useState(
    initialTree.stages[0]?.paperCount ?? 1,
  );
  const [treeStage2Count, setTreeStage2Count] = useState(
    initialTree.stages[1]?.paperCount ?? 1,
  );
  const [treePaper1Subjects, setTreePaper1Subjects] = useState(
    initialTree.stages[0]?.columns?.[0]?.subjects.join(', ') ?? '',
  );
  const [saveToast, setSaveToast] = useState('');

  // Official Check (Gemini API + Google Search Grounding) state
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [checkError, setCheckError] = useState('');
  const [checkResult, setCheckResult] = useState<OfficialCheckResponse | null>(null);
  const [appliedDiffFields, setAppliedDiffFields] = useState<string[]>([]);

  useEffect(() => {
    const nextTree = buildExamFlowchartTree(activeExam);
    setRegistrationDeadline(activeExam.registrationDeadline);
    setExamDate(activeExam.examDate);
    setApplicationFee(activeExam.applicationFee);
    setMinAge(activeExam.eligibility.minAge);
    setMaxAge(activeExam.eligibility.maxAge);
    setSyllabusSummary(activeExam.syllabusSummary);
    setOfficialWebsite(activeExam.officialWebsite);
    setFirstRealityCheck(
      activeExam.flowchart[1]?.realityCheckText ?? activeExam.flowchart[0]?.realityCheckText ?? '',
    );
    setTreeCycleYear(nextTree.cycleYear);
    setTreePrimaryMarks(nextTree.finalMilestone.primaryStageMarks);
    setTreeInterviewMarks(nextTree.finalMilestone.interviewMarks);
    setTreeStage1Count(nextTree.stages[0]?.paperCount ?? 1);
    setTreeStage2Count(nextTree.stages[1]?.paperCount ?? 1);
    setTreePaper1Subjects(nextTree.stages[0]?.columns?.[0]?.subjects.join(', ') ?? '');
    setCheckResult(null);
    setCheckError('');
    setAppliedDiffFields([]);
  }, [activeExam]);

  const handleSubmitReadOnlyFlag = (exam: ExamRecord, e: React.FormEvent) => {
    e.preventDefault();
    if (!flagNoteInput.trim()) return;
    onFlagOutdated('exam', exam.id, exam.shortName, flagNoteInput.trim());
    setFlagNoteInput('');
    setFlagExamId(null);
    setFlagSuccessId(exam.id);
    setTimeout(() => setFlagSuccessId(null), 3000);
  };

  const handleSaveChanges = (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().slice(0, 10);
    const updatedFlowchart = activeExam.flowchart.map((stage, idx) => {
      const targetIdx = activeExam.flowchart.length > 1 ? 1 : 0;
      if (idx === targetIdx) {
        return { ...stage, realityCheckText: firstRealityCheck.trim() || stage.realityCheckText };
      }
      return stage;
    });

    const baseTree = buildExamFlowchartTree(activeExam);
    const stagePaperCounts: Record<string, number> = {};
    if (baseTree.stages[0]) stagePaperCounts[baseTree.stages[0].id] = Number(treeStage1Count) || 1;
    if (baseTree.stages[1]) stagePaperCounts[baseTree.stages[1].id] = Number(treeStage2Count) || 1;

    const parsedSubjects = treePaper1Subjects
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const updatedTree = updateTreeMarksAndMeta(baseTree, {
      cycleYear: treeCycleYear.trim() || baseTree.cycleYear,
      primaryStageMarks: Number(treePrimaryMarks) || 0,
      interviewMarks: Number(treeInterviewMarks) || 0,
      stagePaperCounts,
      firstColumnSubjects: parsedSubjects.length > 0 ? parsedSubjects : undefined,
    });

    onSaveExamOverride(activeExam.id, {
      registrationDeadline,
      examDate,
      applicationFee: applicationFee.trim(),
      syllabusSummary: syllabusSummary.trim(),
      officialWebsite: officialWebsite.trim(),
      lastVerified: today,
      eligibility: {
        ...activeExam.eligibility,
        minAge: Number(minAge) || activeExam.eligibility.minAge,
        maxAge: Number(maxAge) || activeExam.eligibility.maxAge,
      },
      flowchart: updatedFlowchart,
      flowchartTree: updatedTree,
    });
    setSaveToast(`Saved & verified (${today}). Live across Exam Atlas.`);
    setTimeout(() => setSaveToast(''), 3500);
  };

  const handleCheckOfficialUpdates = async () => {
    setCheckingUpdates(true);
    setCheckError('');
    setCheckResult(null);
    setAppliedDiffFields([]);
    onStartOfficialScan?.();

    try {
      const response = await fetch('/api/check-official-updates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exam: {
            id: activeExam.id,
            name: activeExam.name,
            shortName: activeExam.shortName,
            conductingBody: activeExam.conductingBody,
            registrationDeadline: activeExam.registrationDeadline,
            examDate: activeExam.examDate,
            applicationFee: activeExam.applicationFee,
            minAge: activeExam.eligibility.minAge,
            maxAge: activeExam.eligibility.maxAge,
            syllabusSummary: activeExam.syllabusSummary,
            officialWebsite: activeExam.officialWebsite,
          },
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || `Official check failed (${response.status}).`);
      }

      const data = payload as OfficialCheckResponse;
      setCheckResult(data);
      onFinishOfficialScan?.(data.diffs.length);
    } catch (err: unknown) {
      setCheckError(
        err instanceof Error
          ? err.message
          : 'Could not reach the official update scanner. Please check your connection.',
      );
      onFinishOfficialScan?.(0);
    } finally {
      setCheckingUpdates(false);
    }
  };

  const handleApproveDiff = (diff: OfficialUpdateDiff) => {
    const today = new Date().toISOString().slice(0, 10);
    const patch: Partial<ExamRecord> = { lastVerified: today };

    if (diff.field === 'registrationDeadline') {
      patch.registrationDeadline = diff.proposedValue;
      setRegistrationDeadline(diff.proposedValue);
    } else if (diff.field === 'examDate') {
      patch.examDate = diff.proposedValue;
      setExamDate(diff.proposedValue);
    } else if (diff.field === 'applicationFee') {
      patch.applicationFee = diff.proposedValue;
      setApplicationFee(diff.proposedValue);
    } else if (diff.field === 'syllabusSummary') {
      patch.syllabusSummary = diff.proposedValue;
      setSyllabusSummary(diff.proposedValue);
    } else if (diff.field === 'officialWebsite') {
      patch.officialWebsite = diff.proposedValue;
      setOfficialWebsite(diff.proposedValue);
    } else if (diff.field === 'ageRange') {
      const match = diff.proposedValue.match(/(\d+)\s*[-–]\s*(\d+)/);
      if (match) {
        const nextMin = Number(match[1]);
        const nextMax = Number(match[2]);
        patch.eligibility = {
          ...activeExam.eligibility,
          minAge: nextMin,
          maxAge: nextMax,
        };
        setMinAge(nextMin);
        setMaxAge(nextMax);
      }
    }

    onSaveExamOverride(activeExam.id, patch);
    setAppliedDiffFields((prev) => [...prev, diff.field]);
    setSaveToast(`Approved & applied "${diff.label}" update (${today}).`);
    setTimeout(() => setSaveToast(''), 3500);
  };

  if (!hasAdminAccess) {
    return (
      <div className="space-y-6" data-testid="admin-readonly-view">
        {/* Read-Only Access Notice */}
        <div className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#52606D]">
              <Lock className="w-4 h-4 text-[#1C2A39]" />
              <span>Read-Only Verification Directory</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#1C2A39] mt-1">
              Exam Verification Status &amp; Reader Flags
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-[#52606D] leading-relaxed max-w-2xl">
              Editing official dates, fees, and flowchart structures is restricted to the configured
              admin account (
              <code className="font-mono text-[#1C2A39]">
                {configuredAdminEmail || 'VITE_ADMIN_EMAIL'}
              </code>
              ). Readers can review verification dates below and flag any outdated detail.
            </p>
          </div>

          <button
            type="button"
            data-testid="admin-signin-btn"
            onClick={onRequestSignIn}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1C2A39] hover:bg-[#2A3D52] text-[#FFFFFF] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Unlock className="w-3.5 h-3.5" />
            <span>Sign In as Admin</span>
          </button>
        </div>

        {/* Read-Only Exam Verification Table */}
        <section className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2DDD3] bg-[#F9F7F2]/60 flex items-center justify-between gap-3">
            <h3 className="text-sm font-serif font-bold text-[#1C2A39]">
              Verified Indian Exams ({exams.length})
            </h3>
            <span className="text-xs text-[#52606D]">
              Signed in as: {authUser ? authUser.displayName : 'Guest Reader'}
            </span>
          </div>

          <div className="divide-y divide-[#E2DDD3]">
            {exams.map((ex) => {
              const isFlagging = flagExamId === ex.id;
              const justFlagged = flagSuccessId === ex.id;
              return (
                <div key={ex.id} className="p-4 sm:px-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-serif font-bold text-[#1C2A39]">
                          {ex.shortName}
                        </p>
                        <span className="text-[11px] bg-[#E3EADD] text-[#2C4A2E] font-medium px-2 py-0.5 rounded tabular-nums">
                          Verified {ex.lastVerified}
                        </span>
                      </div>
                      <p className="text-xs text-[#52606D] mt-1 tabular-nums">
                        Reg Deadline: {ex.registrationDeadline} · Exam Date: {ex.examDate} · Fee:{' '}
                        {ex.applicationFee}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {justFlagged && (
                        <span className="text-xs font-medium text-[#2C4A2E]">Flagged</span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setFlagExamId(isFlagging ? null : ex.id);
                          setFlagNoteInput('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] hover:border-[#1C2A39] text-xs font-medium text-[#1C2A39] cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>Flag Outdated Info</span>
                      </button>
                    </div>
                  </div>

                  {isFlagging && (
                    <form
                      onSubmit={(e) => handleSubmitReadOnlyFlag(ex, e)}
                      className="mt-3 flex flex-col sm:flex-row gap-2"
                    >
                      <input
                        type="text"
                        required
                        value={flagNoteInput}
                        onChange={(e) => setFlagNoteInput(e.target.value)}
                        placeholder={`What changed for ${ex.shortName}? (e.g., new notification date or fee)`}
                        className="flex-1 rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] px-3 py-1.5 text-xs text-[#1C2A39]"
                      />
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 rounded-lg bg-[#1C2A39] text-[#FFFFFF] text-xs font-medium cursor-pointer"
                      >
                        Submit Flag
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  const openFlags = flaggedIssues.filter((f) => !f.resolved);

  return (
    <div className="space-y-6">
      {/* Top Bar: Exam Selector + Gemini Official Update Check */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#E2DDD3]">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#2C4A2E] font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>Admin Editor Unlocked · Instant Local Sync</span>
            </div>
            <h2 className="text-2xl font-serif font-bold text-[#1C2A39] mt-1">
              Exam Verification &amp; Self-Update Studio
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Select exam to edit"
              value={activeExam.id}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] px-3 py-2 text-xs font-medium text-[#1C2A39]"
            >
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.shortName} — Verified {ex.lastVerified}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={checkingUpdates}
              onClick={handleCheckOfficialUpdates}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C2A39] hover:bg-[#2A3D52] disabled:opacity-60 text-[#FFFFFF] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdates ? 'animate-spin' : ''}`} />
              <span>
                {checkingUpdates
                  ? `Scanning ${activeExam.shortName}...`
                  : 'Check Official Updates'}
              </span>
            </button>
          </div>
        </div>

        {/* Official Update Scanner Output: Side-by-Side Old vs Proposed New */}
        {checkError && (
          <div className="mt-4 rounded-lg bg-[#F5E6E6] border border-[#E5CACA] p-4 flex items-start gap-2.5 text-xs text-[#8C2D32]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Official Update Scan Notice</p>
              <p className="mt-0.5 leading-relaxed">{checkError}</p>
            </div>
          </div>
        )}

        {checkResult && (
          <div className="mt-5 rounded-xl bg-[#F9F7F2] border border-[#E2DDD3] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#2C4A2E]">
                  Official Scan Complete · {checkResult.checkedDate}
                </p>
                <p className="text-xs sm:text-sm text-[#1C2A39] mt-1 leading-relaxed">
                  {checkResult.summary}
                </p>
              </div>
              {checkResult.sources.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {checkResult.sources.slice(0, 3).map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1C2A39] underline"
                    >
                      <span>{src.title || 'Official Source'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            {checkResult.diffs.length > 0 && (
              <div className="space-y-3">
                {checkResult.diffs.map((diff) => {
                  const isApplied = appliedDiffFields.includes(diff.field);
                  return (
                    <div
                      key={`${diff.field}-${diff.proposedValue}`}
                      className="rounded-lg bg-[#FFFFFF] border border-[#E2DDD3] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <p className="text-xs font-bold text-[#1C2A39]">{diff.label}</p>
                        {isApplied ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium bg-[#E3EADD] text-[#2C4A2E] px-2.5 py-1 rounded">
                            <Check className="w-3.5 h-3.5" />
                            Applied Live
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleApproveDiff(diff)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C2A39] hover:bg-[#2A3D52] text-[#FFFFFF] text-xs font-medium cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve &amp; Apply Update</span>
                          </button>
                        )}
                      </div>

                      {/* Side-by-Side Old vs Proposed New */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="rounded-md bg-[#F5E6E6]/60 border border-[#E5CACA] p-2.5">
                          <p className="text-[10px] font-semibold text-[#8C2D32]">Current (Old)</p>
                          <p className="mt-1 text-[#1C2A39] tabular-nums">{diff.oldValue}</p>
                        </div>
                        <div className="rounded-md bg-[#E3EADD]/70 border border-[#C5D4BC] p-2.5">
                          <p className="text-[10px] font-semibold text-[#2C4A2E]">Proposed New</p>
                          <p className="mt-1 text-[#1C2A39] font-medium tabular-nums">
                            {diff.proposedValue}
                          </p>
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#52606D]">
                        <span>{diff.reason}</span>
                        {diff.sourceUrl && (
                          <a
                            href={diff.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#1C2A39] underline shrink-0"
                          >
                            <span>{diff.sourceTitle || 'Source'}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Manual Exam Fields Editor */}
        <form onSubmit={handleSaveChanges} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#52606D]">Registration Deadline</span>
              <input
                type="date"
                value={registrationDeadline}
                onChange={(e) => setRegistrationDeadline(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] px-3 py-2 text-xs text-[#1C2A39] tabular-nums"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#52606D]">Exam Date</span>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] px-3 py-2 text-xs text-[#1C2A39] tabular-nums"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#52606D]">Min Age (Gen)</span>
              <input
                type="number"
                value={minAge}
                onChange={(e) => setMinAge(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] px-3 py-2 text-xs text-[#1C2A39] tabular-nums"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#52606D]">Max Age (Gen)</span>
              <input
                type="number"
                value={maxAge}
                onChange={(e) => setMaxAge(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] px-3 py-2 text-xs text-[#1C2A39] tabular-nums"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#52606D]">Application Fee</span>
              <input
                type="text"
                value={applicationFee}
                onChange={(e) => setApplicationFee(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] px-3 py-2 text-xs text-[#1C2A39]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#52606D]">Official Website URL</span>
              <input
                type="url"
                value={officialWebsite}
                onChange={(e) => setOfficialWebsite(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] px-3 py-2 text-xs text-[#1C2A39]"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-[#52606D]">Syllabus &amp; Pattern Notes</span>
            <textarea
              rows={2}
              value={syllabusSummary}
              onChange={(e) => setSyllabusSummary(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] px-3 py-2 text-xs text-[#1C2A39] leading-relaxed"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#52606D]">
              Key Flowchart Stage Reality Check
            </span>
            <textarea
              rows={2}
              value={firstRealityCheck}
              onChange={(e) => setFirstRealityCheck(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] px-3 py-2 text-xs text-[#1C2A39] leading-relaxed"
            />
          </label>

          {/* Notebook-Tree Flowchart Live Marks, Paper Counts & Subjects */}
          <div className="rounded-xl border border-[#E2DDD3] bg-[#F9F7F2]/80 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-serif font-bold text-[#1C2A39]">
                Flowchart Notebook-Tree: Marks, Paper Counts &amp; Subjects
              </p>
              <span className="text-xs font-semibold text-[#2C4A2E] tabular-nums">
                Live Grand Total: {(Number(treePrimaryMarks) || 0) + (Number(treeInterviewMarks) || 0)}{' '}
                marks
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <label className="block">
                <span className="text-[11px] font-medium text-[#52606D]">Cycle Year</span>
                <input
                  type="text"
                  aria-label="Flowchart Cycle Year"
                  value={treeCycleYear}
                  onChange={(e) => setTreeCycleYear(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1C2A39] tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium text-[#52606D]">Stage 1 Papers</span>
                <input
                  type="number"
                  min={1}
                  aria-label="Stage 1 Paper Count"
                  value={treeStage1Count}
                  onChange={(e) => setTreeStage1Count(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1C2A39] tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium text-[#52606D]">Stage 2 Papers</span>
                <input
                  type="number"
                  min={1}
                  aria-label="Stage 2 Paper Count"
                  value={treeStage2Count}
                  onChange={(e) => setTreeStage2Count(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1C2A39] tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium text-[#52606D]">Mains / Written Marks</span>
                <input
                  type="number"
                  min={0}
                  aria-label="Mains or Written Total Marks"
                  value={treePrimaryMarks}
                  onChange={(e) => setTreePrimaryMarks(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1C2A39] tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium text-[#52606D]">Interview Marks</span>
                <input
                  type="number"
                  min={0}
                  aria-label="Interview Marks"
                  value={treeInterviewMarks}
                  onChange={(e) => setTreeInterviewMarks(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#1C2A39] tabular-nums"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-[11px] font-medium text-[#52606D]">
                Paper 1 Bracketed Subjects (comma-separated)
              </span>
              <input
                type="text"
                aria-label="Paper 1 Subjects"
                value={treePaper1Subjects}
                onChange={(e) => setTreePaper1Subjects(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#1C2A39]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#1C2A39] hover:bg-[#2A3D52] text-[#FFFFFF] text-xs font-medium cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save &amp; Update Last Verified Date</span>
            </button>
            {saveToast && (
              <span className="text-xs font-medium text-[#2C4A2E]" role="status">
                {saveToast}
              </span>
            )}
          </div>
        </form>
      </div>

      {/* User-Flagged Outdated Info Queue */}
      <section className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2DDD3]">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4 text-[#1C2A39]" />
            <h3 className="text-base font-serif font-bold text-[#1C2A39]">
              User-Flagged Outdated Info Queue
            </h3>
          </div>
          <span className="text-xs text-[#52606D] tabular-nums">{openFlags.length} open</span>
        </div>

        {openFlags.length === 0 ? (
          <p className="mt-4 text-xs text-[#52606D]">
            No pending user flags. Regular users can click &ldquo;Flag Outdated Info&rdquo; on any
            career or exam card to queue a review here.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#E2DDD3]">
            {openFlags.map((flag) => (
              <li
                key={flag.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <p className="text-xs font-semibold text-[#1C2A39]">
                    {flag.targetTitle}{' '}
                    <span className="font-normal text-[#52606D]">
                      ({flag.targetType}) · {flag.createdAt}
                    </span>
                  </p>
                  <p className="text-xs text-[#52606D] mt-0.5">{flag.note}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onResolveFlag(flag.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] hover:border-[#2C4A2E] text-xs font-medium text-[#2C4A2E] shrink-0 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Mark Resolved</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
