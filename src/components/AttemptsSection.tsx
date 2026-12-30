import React from 'react';
import { AlertCircle, Calculator, Info, Minus, Plus, ShieldCheck } from 'lucide-react';
import type { AttemptsPolicy, UserProfile } from '../types/atlas';
import {
  ALL_ATTEMPT_CATEGORIES,
  CATEGORY_TABLE_LABELS,
  calculatePersonalAttempts,
} from '../utils/attempts';

interface AttemptsCompactBadgeProps {
  policy: AttemptsPolicy;
  profile: UserProfile;
  usedAttempts?: number;
  examOrRoleName: string;
  size?: 'xs' | 'sm';
}

export const AttemptsCompactBadge: React.FC<AttemptsCompactBadgeProps> = ({
  policy,
  profile,
  usedAttempts = 0,
  examOrRoleName,
  size = 'xs',
}) => {
  const summary = calculatePersonalAttempts({
    policy,
    age: profile.age,
    category: profile.category,
    usedAttempts,
    examOrRoleName,
  });

  const colorClasses = summary.isExhausted
    ? 'bg-[#F5E6E6] border-[#E5CACA] text-[#8C2D32]'
    : summary.maxAttempts !== null
      ? 'bg-[#E3EADD] border-[#C5D4BC] text-[#2C4A2E]'
      : 'bg-[#F9F7F2] border-[#E2DDD3] text-[#1C2A39]';

  const sizeClasses =
    size === 'sm' ? 'text-xs px-2.5 py-1 gap-1.5' : 'text-[10px] px-2 py-0.5 gap-1';

  return (
    <span
      data-testid="attempts-compact-badge"
      className={`inline-flex items-center rounded border font-medium tabular-nums leading-tight ${colorClasses} ${sizeClasses}`}
    >
      {summary.isExhausted ? (
        <AlertCircle className={size === 'sm' ? 'w-3.5 h-3.5 shrink-0' : 'w-3 h-3 shrink-0'} />
      ) : (
        <Calculator className={size === 'sm' ? 'w-3.5 h-3.5 shrink-0' : 'w-3 h-3 shrink-0'} />
      )}
      <span>{summary.compactBadgeText}</span>
    </span>
  );
};

interface AttemptsCalculatorTableProps {
  itemKey: string;
  examOrRoleName: string;
  policy: AttemptsPolicy;
  profile: UserProfile;
  usedAttempts: number;
  onChangeUsedAttempts: (itemKey: string, nextUsed: number, examOrRoleName: string) => void;
}

export const AttemptsCalculatorTable: React.FC<AttemptsCalculatorTableProps> = ({
  itemKey,
  examOrRoleName,
  policy,
  profile,
  usedAttempts,
  onChangeUsedAttempts,
}) => {
  const summary = calculatePersonalAttempts({
    policy,
    age: profile.age,
    category: profile.category,
    usedAttempts,
    examOrRoleName,
  });

  const maxStepperValue = summary.maxAttempts !== null ? Math.max(summary.maxAttempts, 20) : 25;

  return (
    <section
      data-testid="attempts-calculator-section"
      className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 sm:p-6"
    >
      {/* Header + Personal Used Attempts Stepper */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#E2DDD3]">
        <div>
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[#1C2A39]" />
            <h3 className="text-base sm:text-lg font-serif font-bold text-[#1C2A39]">
              Attempts &amp; Age Limit by Category
            </h3>
          </div>
          <p className="mt-1 text-xs text-[#52606D] leading-relaxed max-w-2xl">
            Personalized for your <strong className="text-[#1C2A39]">{summary.categoryLabel}</strong>{' '}
            profile (Age {profile.age}). Your selected category row is highlighted below.
          </p>
        </div>

        {/* Inline "Attempts Already Used" Stepper */}
        <div className="flex items-center gap-3 rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] px-3.5 py-2 shrink-0 self-start">
          <div>
            <p className="text-[11px] font-semibold text-[#1C2A39]">Attempts Already Used</p>
            <p className="text-[10px] text-[#52606D] tabular-nums">
              {summary.isExhausted
                ? '0 left'
                : summary.remainingAttempts !== null
                  ? `${summary.remainingAttempts} of ${summary.maxAttempts} left`
                  : 'No fixed cap'}
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              data-testid="attempts-used-decrement"
              aria-label={`Decrease attempts already used for ${examOrRoleName}`}
              disabled={usedAttempts <= 0}
              onClick={() =>
                onChangeUsedAttempts(itemKey, Math.max(0, usedAttempts - 1), examOrRoleName)
              }
              className="w-7 h-7 rounded-md border border-[#E2DDD3] bg-[#FFFFFF] hover:border-[#1C2A39] disabled:opacity-40 flex items-center justify-center text-[#1C2A39] transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span
              data-testid="attempts-used-count"
              className="w-7 text-center text-sm font-bold text-[#1C2A39] tabular-nums"
            >
              {usedAttempts}
            </span>
            <button
              type="button"
              data-testid="attempts-used-increment"
              aria-label={`Increase attempts already used for ${examOrRoleName}`}
              disabled={usedAttempts >= maxStepperValue}
              onClick={() =>
                onChangeUsedAttempts(
                  itemKey,
                  Math.min(maxStepperValue, usedAttempts + 1),
                  examOrRoleName,
                )
              }
              className="w-7 h-7 rounded-md border border-[#E2DDD3] bg-[#FFFFFF] hover:border-[#1C2A39] disabled:opacity-40 flex items-center justify-center text-[#1C2A39] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Live Personal Status + "Which Runs Out First: Age or Attempts?" Helper */}
      <div className="mt-4 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <AttemptsCompactBadge
            policy={policy}
            profile={profile}
            usedAttempts={usedAttempts}
            examOrRoleName={examOrRoleName}
            size="sm"
          />
          {policy.cycleNote && (
            <span className="text-xs text-[#52606D]">{policy.cycleNote}</span>
          )}
        </div>

        <div
          data-testid="which-runs-out-first-helper"
          className={`rounded-lg border px-3.5 py-2.5 flex items-start gap-2 text-xs leading-relaxed ${
            summary.isExhausted
              ? 'bg-[#F5E6E6] border-[#E5CACA] text-[#8C2D32]'
              : 'bg-[#F9F7F2] border-[#E2DDD3] text-[#1C2A39]'
          }`}
        >
          {summary.isExhausted ? (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#8C2D32]" />
          ) : (
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#1C2A39]" />
          )}
          <div>
            <span className="font-semibold">Which runs out first — Age or Attempts? </span>
            <span>{summary.whichRunsOutFirstText}</span>
          </div>
        </div>
      </div>

      {/* Full Category-Wise Attempts Table */}
      <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2DDD3]">
        <table
          data-testid="attempts-category-table"
          className="w-full text-left border-collapse text-xs"
        >
          <thead>
            <tr className="bg-[#F9F7F2] border-b border-[#E2DDD3] text-[#52606D]">
              <th className="py-2.5 px-3 font-semibold">Category</th>
              <th className="py-2.5 px-3 font-semibold">Max Attempts</th>
              <th className="py-2.5 px-3 font-semibold">Upper Age</th>
              <th className="py-2.5 px-3 font-semibold">What Counts as an Attempt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2DDD3]">
            {ALL_ATTEMPT_CATEGORIES.map((catKey, idx) => {
              const rule = policy.byCategory[catKey];
              const isUserRow = profile.category === catKey;

              return (
                <tr
                  key={catKey}
                  data-selected-category={isUserRow ? 'true' : 'false'}
                  className={
                    isUserRow
                      ? 'bg-[#E3EADD]/80 text-[#1C2A39] font-medium'
                      : 'bg-[#FFFFFF] text-[#1C2A39]'
                  }
                >
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span>{CATEGORY_TABLE_LABELS[catKey]}</span>
                      {isUserRow && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#2C4A2E] text-[#FFFFFF]">
                          You
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">
                    {rule.maxAttempts === null ? (
                      <span className="text-[#2C4A2E] font-medium">
                        {policy.type === 'capped' ? 'Unlimited' : 'No fixed limit'}
                      </span>
                    ) : (
                      <span className="font-semibold">{rule.maxAttempts} attempts</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">
                    {rule.upperAge === null ? (
                      <span className="text-[#52606D]">No upper age</span>
                    ) : (
                      <span>Up to {rule.upperAge} yrs</span>
                    )}
                    {rule.note && (
                      <span className="block text-[10px] text-[#52606D] font-normal">
                        {rule.note}
                      </span>
                    )}
                  </td>
                  {idx === 0 && (
                    <td
                      rowSpan={ALL_ATTEMPT_CATEGORIES.length}
                      className="py-3 px-3.5 align-top bg-[#F9F7F2]/50 border-l border-[#E2DDD3] text-[#1C2A39] leading-relaxed max-w-[260px]"
                    >
                      <div className="flex items-start gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#2C4A2E] shrink-0 mt-0.5" />
                        <span>{policy.whatCountsAsAttempt}</span>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
