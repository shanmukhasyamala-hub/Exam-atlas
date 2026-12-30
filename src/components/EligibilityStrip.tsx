import React, { useState } from 'react';
import { ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import type {
  AcademicStream,
  QualificationLevel,
  ReservationCategory,
  UserProfile,
} from '../types/atlas';

interface EligibilityStripProps {
  profile: UserProfile;
  eligibleCareersCount: number;
  totalCareersCount: number;
  onChange: (next: UserProfile) => void;
}

const QUALIFICATIONS: QualificationLevel[] = [
  '10th Pass',
  '12th Pass',
  'Diploma',
  'Graduate (Any)',
  'B.Tech / B.E.',
  'MBBS / Medical',
  'LLB / Law',
  'CA / CMA / CS',
  'Postgraduate',
];

const CATEGORIES: Array<{ value: ReservationCategory; label: string }> = [
  { value: 'General', label: 'General' },
  { value: 'EWS', label: 'EWS' },
  { value: 'OBC', label: 'OBC (NCL)' },
  { value: 'SC', label: 'SC' },
  { value: 'ST', label: 'ST' },
  { value: 'PwBD_UR_EWS', label: 'PwBD (Gen/EWS)' },
  { value: 'PwBD_OBC', label: 'PwBD (OBC)' },
  { value: 'PwBD_SC_ST', label: 'PwBD (SC/ST)' },
];

const STREAMS: AcademicStream[] = [
  'Any',
  'Engineering & CS',
  'Commerce & Finance',
  'Arts & Humanities',
  'Science (PCM)',
  'Science (PCB / Medical)',
  'Law',
  'Agriculture & Life Sciences',
];

export const EligibilityStrip: React.FC<EligibilityStripProps> = ({
  profile,
  eligibleCareersCount,
  totalCareersCount,
  onChange,
}) => {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const currentCatLabel =
    CATEGORIES.find((c) => c.value === profile.category)?.label ?? profile.category;

  return (
    <section
      id="eligibility-strip"
      aria-label="About You live eligibility strip"
      className="bg-[#F9F7F2] border-b border-[#E2DDD3] scroll-mt-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5">
        {/* Compact mobile toggle header */}
        <div className="flex items-center justify-between md:hidden">
          <div className="text-xs text-[#1C2A39] font-medium tabular-nums">
            About You: {profile.age} yrs · {profile.qualification} · {currentCatLabel}
          </div>
          <button
            type="button"
            onClick={() => setMobileExpanded((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#1C2A39] px-2.5 py-1 rounded border border-[#E2DDD3] bg-[#FFFFFF]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Edit</span>
            {mobileExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Controls Bar */}
        <div
          className={`${
            mobileExpanded ? 'grid mt-3' : 'hidden md:flex'
          } grid-cols-2 sm:grid-cols-3 md:flex md:flex-wrap items-center justify-between gap-2.5`}
        >
          <div className="col-span-2 sm:col-span-3 md:col-span-auto flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-semibold text-[#1C2A39] whitespace-nowrap shrink-0">
              About You
            </span>

            <label className="inline-flex items-center gap-1.5 text-xs text-[#52606D]">
              <span>Age</span>
              <input
                aria-label="Your Age"
                type="number"
                min={15}
                max={60}
                value={profile.age}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) {
                    onChange({ ...profile, age: Math.max(15, Math.min(60, val)) });
                  }
                }}
                className="w-16 rounded-md border border-[#E2DDD3] bg-[#FFFFFF] px-2 py-1 text-xs font-medium text-[#1C2A39] tabular-nums"
              />
            </label>

            <label className="inline-flex items-center gap-1.5 text-xs text-[#52606D]">
              <span className="sr-only">Degree or Qualification</span>
              <select
                aria-label="Degree or Qualification"
                value={profile.qualification}
                onChange={(e) =>
                  onChange({
                    ...profile,
                    qualification: e.target.value as QualificationLevel,
                  })
                }
                className="rounded-md border border-[#E2DDD3] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#1C2A39]"
              >
                {QUALIFICATIONS.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-1.5 text-xs text-[#52606D]">
              <span className="sr-only">Reservation Category</span>
              <select
                aria-label="Reservation Category"
                data-testid="eligibility-category-select"
                value={profile.category}
                onChange={(e) =>
                  onChange({
                    ...profile,
                    category: e.target.value as ReservationCategory,
                  })
                }
                className="rounded-md border border-[#E2DDD3] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#1C2A39]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-1.5 text-xs text-[#52606D]">
              <span className="sr-only">Academic Stream</span>
              <select
                aria-label="Academic Stream"
                value={profile.stream}
                onChange={(e) =>
                  onChange({
                    ...profile,
                    stream: e.target.value as AcademicStream,
                  })
                }
                className="rounded-md border border-[#E2DDD3] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#1C2A39]"
              >
                {STREAMS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-1.5 text-xs text-[#1C2A39] px-2.5 py-1 rounded-md border border-[#E2DDD3] bg-[#FFFFFF] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={profile.isFinalYear}
                onChange={(e) => onChange({ ...profile, isFinalYear: e.target.checked })}
                className="accent-[#1C2A39] rounded"
              />
              <span className="whitespace-nowrap">Final Year</span>
            </label>
          </div>

          <p className="col-span-2 sm:col-span-3 md:col-span-auto text-xs text-[#52606D] tabular-nums">
            <span className="font-semibold text-[#2C4A2E]">{eligibleCareersCount}</span> of{' '}
            {totalCareersCount} roles match now · All items stay readable
          </p>
        </div>
      </div>
    </section>
  );
};
