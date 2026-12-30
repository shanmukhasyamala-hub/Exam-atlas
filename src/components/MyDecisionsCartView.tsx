import React from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  Calendar,
  Clock,
  FileText,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import type {
  AppliedNote,
  CareerRole,
  DecisionStatus,
  ExamRecord,
  UserProfile,
} from '../types/atlas';
import { getAttemptsPolicyForExam } from '../utils/attempts';
import { computeExamCountdown, formatReadableDate } from '../utils/countdown';
import { evaluateEligibility } from '../utils/eligibility';
import { AttemptsCompactBadge } from './AttemptsSection';

interface MyDecisionsCartViewProps {
  exams: ExamRecord[];
  careers: CareerRole[];
  profile: UserProfile;
  examCart: string[];
  decisions: Record<string, DecisionStatus>;
  appliedNotes: Record<string, AppliedNote>;
  usedAttempts: Record<string, number>;
  onRemoveFromCart: (examId: string) => void;
  onOpenExam: (examId: string) => void;
  onOpenCareer: (career: CareerRole) => void;
  onSetDecision: (itemId: string, status: DecisionStatus | undefined) => void;
  onDeleteNote: (itemId: string) => void;
}

export const MyDecisionsCartView: React.FC<MyDecisionsCartViewProps> = ({
  exams,
  careers,
  profile,
  examCart,
  decisions,
  appliedNotes,
  usedAttempts,
  onRemoveFromCart,
  onOpenExam,
  onOpenCareer,
  onSetDecision,
  onDeleteNote,
}) => {
  const cartExams = examCart
    .map((id) => exams.find((e) => e.id === id))
    .filter((e): e is ExamRecord => Boolean(e));

  const notesList = Object.values(appliedNotes).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );

  const decisionGroups: Record<DecisionStatus, Array<{ id: string; title: string; type: 'exam' | 'career' }>> = {
    'Target 2027': [],
    Considering: [],
    'Ruled Out': [],
  };

  for (const [id, status] of Object.entries(decisions)) {
    const exam = exams.find((e) => e.id === id);
    if (exam) {
      decisionGroups[status].push({ id, title: exam.name, type: 'exam' });
      continue;
    }
    const career = careers.find((c) => c.id === id);
    if (career) {
      decisionGroups[status].push({ id, title: career.title, type: 'career' });
    }
  }

  return (
    <div className="space-y-6">
      {/* Section 1: Exam Cart & Live Countdowns */}
      <section className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2DDD3]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#1C2A39]" />
            <div>
              <h2 className="text-xl font-serif font-bold text-[#1C2A39]">
                Exam Cart &amp; Live Countdowns
              </h2>
              <p className="text-xs text-[#52606D]">
                Your quiet exam watchlist — alerts trigger automatically at 30, 7, and 1 day out
              </p>
            </div>
          </div>
          <span className="text-xs font-medium text-[#52606D] tabular-nums">
            {cartExams.length} exam{cartExams.length === 1 ? '' : 's'} tracked
          </span>
        </div>

        {cartExams.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#52606D]">
            Your Exam Cart is empty. Click &ldquo;Add to Exam Cart&rdquo; on any exam or career to
            track live registration and exam-day countdowns.
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cartExams.map((exam) => {
              const cd = computeExamCountdown(exam);
              const elig = evaluateEligibility(profile, exam.eligibility);
              const isApplied = appliedNotes[exam.id]?.hasApplied;

              return (
                <div
                  key={exam.id}
                  className="rounded-xl border border-[#E2DDD3] bg-[#F9F7F2] p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-serif font-bold text-[#1C2A39]">
                          {exam.shortName}
                        </p>
                        <p className="text-[11px] text-[#52606D] line-clamp-1">{exam.name}</p>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded whitespace-nowrap shrink-0 ${
                          elig.eligible
                            ? 'bg-[#E3EADD] text-[#2C4A2E]'
                            : 'bg-[#F5E6E6] text-[#8C2D32]'
                        }`}
                      >
                        {elig.statusLabel}
                      </span>
                    </div>

                    <div className="mt-2.5">
                      <AttemptsCompactBadge
                        policy={getAttemptsPolicyForExam(exam)}
                        profile={profile}
                        usedAttempts={usedAttempts[exam.id] ?? 0}
                        examOrRoleName={exam.shortName}
                      />
                    </div>

                    {/* Dual Live Countdown */}
                    <div className="mt-3.5 grid grid-cols-2 gap-2">
                      <div className="rounded-lg bg-[#FFFFFF] border border-[#E2DDD3] p-2.5">
                        <div className="flex items-center gap-1 text-[10px] text-[#52606D]">
                          <Calendar className="w-3 h-3" />
                          <span>Registration</span>
                        </div>
                        <p
                          className={`text-sm font-bold mt-0.5 tabular-nums ${
                            cd.registrationDaysLeft >= 0 && cd.registrationDaysLeft <= 30
                              ? 'text-[#8C2D32]'
                              : 'text-[#1C2A39]'
                          }`}
                        >
                          {cd.registrationDaysLeft >= 0
                            ? `${cd.registrationDaysLeft}d left`
                            : 'Closed'}
                        </p>
                        <p className="text-[10px] text-[#52606D] tabular-nums">
                          {formatReadableDate(exam.registrationDeadline)}
                        </p>
                      </div>

                      <div className="rounded-lg bg-[#FFFFFF] border border-[#E2DDD3] p-2.5">
                        <div className="flex items-center gap-1 text-[10px] text-[#52606D]">
                          <Clock className="w-3 h-3" />
                          <span>Exam Day</span>
                        </div>
                        <p
                          className={`text-sm font-bold mt-0.5 tabular-nums ${
                            cd.examDaysLeft >= 0 && cd.examDaysLeft <= 30
                              ? 'text-[#8C2D32]'
                              : 'text-[#2C4A2E]'
                          }`}
                        >
                          {cd.examDaysLeft >= 0 ? `${cd.examDaysLeft}d left` : 'Completed'}
                        </p>
                        <p className="text-[10px] text-[#52606D] tabular-nums">
                          {formatReadableDate(exam.examDate)}
                        </p>
                      </div>
                    </div>

                    {isApplied && (
                      <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#2C4A2E]">
                        <BookmarkCheck className="w-3.5 h-3.5" />
                        <span>Marked Applied ({appliedNotes[exam.id]?.applicationId || 'Saved'})</span>
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E2DDD3] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenExam(exam.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#1C2A39] hover:underline cursor-pointer"
                    >
                      <span>Open Flowchart</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveFromCart(exam.id)}
                      aria-label={`Remove ${exam.shortName} from cart`}
                      className="inline-flex items-center gap-1 text-xs text-[#52606D] hover:text-[#8C2D32] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Personal Applied Notes */}
      <section className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E2DDD3]">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-[#1C2A39]" />
            <div>
              <h2 className="text-xl font-serif font-bold text-[#1C2A39]">
                My Applied Status &amp; Personal Notes
              </h2>
              <p className="text-xs text-[#52606D]">
                Registration IDs, exam centers, and document checklists stored privately in your
                browser
              </p>
            </div>
          </div>
          <span className="text-xs text-[#52606D] tabular-nums">{notesList.length} saved</span>
        </div>

        {notesList.length === 0 ? (
          <p className="py-8 text-center text-xs sm:text-sm text-[#52606D]">
            No personal notes saved yet. Open any job or exam and use the &ldquo;Save Note /
            Applied Status&rdquo; panel to record application IDs or reminders.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#E2DDD3]">
            {notesList.map((note) => (
              <div
                key={note.itemId}
                className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (note.itemType === 'exam') {
                          onOpenExam(note.itemId);
                        } else {
                          const c = careers.find((r) => r.id === note.itemId);
                          if (c) onOpenCareer(c);
                        }
                      }}
                      className="text-sm font-semibold text-[#1C2A39] hover:underline cursor-pointer"
                    >
                      {note.itemTitle}
                    </button>
                    {note.hasApplied && (
                      <span className="inline-flex items-center gap-1 bg-[#E3EADD] text-[#2C4A2E] text-[11px] font-medium px-2 py-0.5 rounded">
                        <BookmarkCheck className="w-3 h-3" />
                        Applied
                      </span>
                    )}
                    <span className="text-[11px] text-[#52606D] tabular-nums">
                      Updated {note.updatedAt}
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#52606D] tabular-nums">
                    {note.applicationId && (
                      <span>
                        <strong className="text-[#1C2A39]">Reg ID:</strong> {note.applicationId}
                      </span>
                    )}
                    {note.appliedDate && (
                      <span>
                        <strong className="text-[#1C2A39]">Date:</strong> {note.appliedDate}
                      </span>
                    )}
                    {note.examCenter && (
                      <span>
                        <strong className="text-[#1C2A39]">Center:</strong> {note.examCenter}
                      </span>
                    )}
                  </div>

                  {note.notes && (
                    <p className="mt-2 text-xs sm:text-sm text-[#1C2A39] bg-[#F9F7F2] border border-[#E2DDD3] rounded-lg px-3 py-2 leading-relaxed">
                      {note.notes}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteNote(note.itemId)}
                  aria-label={`Delete note for ${note.itemTitle}`}
                  className="inline-flex items-center gap-1 text-xs text-[#8C2D32] hover:underline shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 3: Decision Board */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {(['Target 2027', 'Considering', 'Ruled Out'] as DecisionStatus[]).map((bucket) => {
          const items = decisionGroups[bucket];
          const badgeClass =
            bucket === 'Target 2027'
              ? 'bg-[#E3EADD] text-[#2C4A2E]'
              : bucket === 'Ruled Out'
                ? 'bg-[#F5E6E6] text-[#8C2D32]'
                : 'bg-[#F9F7F2] text-[#1C2A39] border border-[#E2DDD3]';

          return (
            <div
              key={bucket}
              className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2DDD3]">
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-md ${badgeClass}`}>
                  {bucket}
                </span>
                <span className="text-xs text-[#52606D] tabular-nums">{items.length}</span>
              </div>

              {items.length === 0 ? (
                <p className="mt-4 text-xs text-[#52606D]">
                  No items tagged &ldquo;{bucket}&rdquo; yet.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-[#E2DDD3]">
                  {items.map((item) => (
                    <li key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (item.type === 'exam') {
                            onOpenExam(item.id);
                          } else {
                            const c = careers.find((r) => r.id === item.id);
                            if (c) onOpenCareer(c);
                          }
                        }}
                        className="text-left text-xs font-medium text-[#1C2A39] hover:underline cursor-pointer"
                      >
                        {item.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetDecision(item.id, undefined)}
                        aria-label={`Remove ${item.title} from ${bucket}`}
                        className="text-[11px] text-[#52606D] hover:text-[#8C2D32] shrink-0 cursor-pointer"
                      >
                        Clear
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
};
