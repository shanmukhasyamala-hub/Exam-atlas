import React, { useState } from 'react';
import { BookOpenCheck, Eye, EyeOff } from 'lucide-react';
import type { SampleQuestion } from '../types/atlas';

interface SampleQuestionsPanelProps {
  examShortName: string;
  questions: SampleQuestion[];
}

export const SampleQuestionsPanel: React.FC<SampleQuestionsPanelProps> = ({
  examShortName,
  questions,
}) => {
  const [selectedOptions, setSelectedOptions] = useState<Record<string, number>>({});
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  if (!questions || questions.length === 0) return null;

  return (
    <section className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 sm:p-6">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-[#E2DDD3]">
        <BookOpenCheck className="w-4 h-4 text-[#1C2A39]" />
        <div>
          <h3 className="text-base font-serif font-bold text-[#1C2A39]">
            {examShortName} Sample Question Preview
          </h3>
          <p className="text-xs text-[#52606D]">
            Decision-helper only — test whether you enjoy this exam’s style of thinking
          </p>
        </div>
      </div>

      <div className="space-y-5">
        {questions.map((q, qIdx) => {
          const picked = selectedOptions[q.id];
          const revealed = Boolean(revealedIds[q.id]);

          return (
            <div
              key={q.id}
              className="rounded-xl bg-[#F9F7F2] border border-[#E2DDD3] p-4"
            >
              <p className="text-xs font-medium text-[#52606D] mb-1.5">
                Question {qIdx + 1} · {q.stageTag}
              </p>
              <p className="text-sm font-medium text-[#1C2A39] leading-relaxed">{q.question}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                {q.options.map((opt, optIdx) => {
                  const isPicked = picked === optIdx;
                  const isCorrect = optIdx === q.correctIndex;
                  let style =
                    'bg-[#FFFFFF] border-[#E2DDD3] text-[#1C2A39] hover:border-[#1C2A39]';

                  if (revealed) {
                    if (isCorrect) {
                      style = 'bg-[#E3EADD] border-[#A7BF9C] text-[#2C4A2E] font-medium';
                    } else if (isPicked && !isCorrect) {
                      style = 'bg-[#F5E6E6] border-[#DDB8B9] text-[#8C2D32]';
                    }
                  } else if (isPicked) {
                    style = 'bg-[#1C2A39] border-[#1C2A39] text-[#FFFFFF]';
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setSelectedOptions((prev) => ({ ...prev, [q.id]: optIdx }))
                      }
                      className={`text-left text-xs px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${style}`}
                    >
                      <span className="font-semibold mr-1.5">
                        {String.fromCharCode(65 + optIdx)}.
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setRevealedIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C2A39] hover:underline cursor-pointer"
                >
                  {revealed ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hide Answer &amp; Why</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Show Answer &amp; Why</span>
                    </>
                  )}
                </button>
                {picked !== undefined && revealed && (
                  <span
                    className={`text-xs font-medium ${
                      picked === q.correctIndex ? 'text-[#2C4A2E]' : 'text-[#8C2D32]'
                    }`}
                  >
                    {picked === q.correctIndex ? 'Spot on!' : 'Good reality check'}
                  </span>
                )}
              </div>

              {revealed && (
                <div className="mt-3 pt-3 border-t border-[#E2DDD3] text-xs text-[#1C2A39] leading-relaxed">
                  <span className="font-semibold text-[#2C4A2E]">
                    Answer: Option {String.fromCharCode(65 + q.correctIndex)} —{' '}
                  </span>
                  {q.whyExplanation}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
