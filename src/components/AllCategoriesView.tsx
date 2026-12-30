import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BellPlus,
  CheckCircle2,
  Clock,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type {
  CareerCategory,
  CareerRole,
  ExamRequestRecord,
  SectorTier,
  UserProfile,
} from '../types/atlas';
import { SECTOR_GROUPS } from '../data/sectors';
import { buildExamRequestKey } from '../services/examRequests';
import { evaluateCareerEligibility } from '../utils/eligibility';

interface AllCategoriesViewProps {
  categories: CareerCategory[];
  careers: CareerRole[];
  profile: UserProfile;
  requestedExams: Record<string, ExamRequestRecord>;
  onOpenCategory: (categoryId: string) => void;
  onOpenCareer: (career: CareerRole) => void;
  onRequestExam: (sector: CareerCategory, examLabel: string) => void;
  onSearchActive?: (query: string) => void;
}

type TierFilter = 'all' | SectorTier;

export const AllCategoriesView: React.FC<AllCategoriesViewProps> = ({
  categories,
  careers,
  profile,
  requestedExams,
  onOpenCategory,
  onOpenCareer,
  onRequestExam,
  onSearchActive,
}) => {
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');

  const tier1Count = useMemo(
    () => categories.filter((c) => c.tier === 'tier1').length,
    [categories],
  );
  const tier2Count = categories.length - tier1Count;

  const groupedSectors = useMemo(() => {
    const q = query.trim().toLowerCase();

    return SECTOR_GROUPS.map((group) => {
      const items = categories
        .filter((cat) => cat.groupId === group.id)
        .filter((cat) => tierFilter === 'all' || cat.tier === tierFilter)
        .map((cat) => {
          const catRoles = careers.filter((c) => c.categoryId === cat.id);
          const matchingRoles = q
            ? catRoles.filter(
                (r) =>
                  r.title.toLowerCase().includes(q) ||
                  r.competitiveExams.some((e) => e.toLowerCase().includes(q)),
              )
            : catRoles;

          const sectorMetaMatches =
            !q ||
            cat.name.toLowerCase().includes(q) ||
            cat.subtitle.toLowerCase().includes(q) ||
            cat.summary.toLowerCase().includes(q) ||
            cat.primaryExams.some((e) => e.toLowerCase().includes(q)) ||
            cat.comingSoonExams.some((e) => e.toLowerCase().includes(q));

          const eligibleCount = catRoles.filter(
            (r) => evaluateCareerEligibility(profile, r).eligible,
          ).length;

          return {
            cat,
            allRoles: catRoles,
            matchingRoles: matchingRoles.length > 0 ? matchingRoles : catRoles,
            matches: sectorMetaMatches || matchingRoles.length > 0,
            eligibleCount,
          };
        })
        .filter((entry) => entry.matches);

      return {
        group,
        items,
      };
    }).filter((section) => section.items.length > 0);
  }, [categories, careers, profile, query, tierFilter]);

  return (
    <div data-testid="all-sectors-directory" className="space-y-7">
      {/* Header & Instant Search */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs text-[#52606D] tabular-nums">
              Tiered Indian Career Directory · 30 High-Demand Sectors · {tier1Count} Verified ·{' '}
              {tier2Count} Coming Soon
            </p>
            <h2 className="text-2xl font-serif font-bold text-[#1C2A39] mt-1">
              All 30 Career Sectors
            </h2>
            <p className="text-xs sm:text-sm text-[#52606D] mt-1 max-w-2xl leading-relaxed">
              Organized cleanly into 4 core domains. Tier 1 sectors have full verified exam
              blueprints, paper trees, and attempts calculators; Tier 2 sectors are honestly marked{' '}
              <strong className="text-[#1C2A39]">Roadmap Coming Soon</strong> so you can vote for
              what we verify next.
            </p>
          </div>

          <div className="relative w-full md:w-80 shrink-0">
            <Search className="w-4 h-4 text-[#52606D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              data-testid="sectors-search-input"
              aria-label="Search across all 30 career sectors and exams"
              placeholder="Filter 30 sectors or exams (e.g., CAPF, VLSI, RBI)..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                onSearchActive?.(e.target.value);
              }}
              className="w-full rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] focus:bg-[#FFFFFF] pl-9 pr-3 py-2 text-xs sm:text-sm text-[#1C2A39]"
            />
          </div>
        </div>

        {/* Tier Filter Bar */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#E2DDD3]">
          {(
            [
              { id: 'all', label: `All 30 Sectors (${categories.length})` },
              { id: 'tier1', label: `Tier 1 • Verified Blueprints (${tier1Count})` },
              { id: 'tier2', label: `Tier 2 • Roadmap Coming Soon (${tier2Count})` },
            ] as Array<{ id: TierFilter; label: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              data-testid={`sector-tier-filter-${opt.id}`}
              onClick={() => setTierFilter(opt.id)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer tabular-nums ${
                tierFilter === opt.id
                  ? 'bg-[#1C2A39] border-[#1C2A39] text-[#FFFFFF]'
                  : 'bg-[#F9F7F2] border-[#E2DDD3] text-[#1C2A39] hover:border-[#1C2A39]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 Grouped Sections */}
      {groupedSectors.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-8 text-center text-sm text-[#52606D]">
          No sectors or exams match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="space-y-8">
          {groupedSectors.map(({ group, items }) => (
            <section
              key={group.id}
              data-testid={`sector-group-${group.id}`}
              className="space-y-4"
            >
              {/* Section Heading */}
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[#E2DDD3]">
                <div>
                  <h3 className="text-lg sm:text-xl font-serif font-bold text-[#1C2A39]">
                    {group.title}
                  </h3>
                  <p className="text-xs text-[#52606D] mt-0.5">{group.subtitle}</p>
                </div>
                <span className="text-xs font-medium text-[#52606D] tabular-nums">
                  {items.length} sector{items.length === 1 ? '' : 's'}
                </span>
              </div>

              {/* 2-Column Sector Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {items.map(({ cat, matchingRoles, eligibleCount }) => {
                  const isTier1 = cat.tier === 'tier1';
                  const sectorReqKey = buildExamRequestKey(cat.id, `${cat.name} (${cat.subtitle})`);
                  const isSectorRequested = Boolean(requestedExams[sectorReqKey]);

                  return (
                    <article
                      key={cat.id}
                      data-testid={`sector-card-${cat.id}`}
                      data-sector-tier={cat.tier}
                      className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 flex flex-col justify-between"
                    >
                      <div>
                        {/* Top Meta + Tier Pill */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-semibold text-[#52606D] tabular-nums">
                                {String(cat.number).padStart(2, '0')}
                              </span>
                              {isTier1 ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E3EADD] text-[#2C4A2E] text-[10px] font-semibold">
                                  <ShieldCheck className="w-3 h-3" />
                                  <span>Verified Blueprint</span>
                                </span>
                              ) : (
                                <span
                                  data-testid={`coming-soon-pill-${cat.id}`}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F9F7F2] border border-[#E2DDD3] text-[#52606D] text-[10px] font-semibold"
                                >
                                  <Clock className="w-3 h-3" />
                                  <span>Roadmap Coming Soon</span>
                                </span>
                              )}
                              {isTier1 && cat.roleCount > 0 && (
                                <span className="text-[11px] text-[#2C4A2E] font-medium tabular-nums">
                                  {eligibleCount}/{cat.roleCount} match now
                                </span>
                              )}
                            </div>

                            <h4 className="text-base sm:text-lg font-serif font-bold text-[#1C2A39] mt-1.5 leading-snug">
                              {cat.name}
                            </h4>
                            <p className="text-xs font-medium text-[#52606D] mt-0.5">
                              {cat.subtitle}
                            </p>
                          </div>

                          {isTier1 && (
                            <button
                              type="button"
                              onClick={() => onOpenCategory(cat.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] hover:border-[#1C2A39] text-xs font-medium text-[#1C2A39] whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <span>Explore</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <p className="text-xs text-[#52606D] mt-2.5 leading-relaxed">
                          {cat.summary}
                        </p>

                        {/* Tier 1: Verified Role Shortcuts + Optional Coming Soon Requests */}
                        {isTier1 ? (
                          <div className="mt-4 pt-3.5 border-t border-[#E2DDD3] space-y-3">
                            <div className="flex flex-wrap gap-1.5">
                              {matchingRoles.slice(0, 5).map((role) => (
                                <button
                                  key={role.id}
                                  type="button"
                                  onClick={() => onOpenCareer(role)}
                                  className="text-left text-[11px] px-2.5 py-1 rounded-md border border-[#E2DDD3] bg-[#F9F7F2] hover:bg-[#FFFFFF] hover:border-[#1C2A39] text-[#1C2A39] transition-colors cursor-pointer"
                                >
                                  {role.title}
                                </button>
                              ))}
                              {matchingRoles.length > 5 && (
                                <button
                                  type="button"
                                  onClick={() => onOpenCategory(cat.id)}
                                  className="text-[11px] px-2 py-1 font-medium text-[#52606D] hover:text-[#1C2A39] cursor-pointer tabular-nums"
                                >
                                  +{matchingRoles.length - 5} more roles
                                </button>
                              )}
                            </div>

                            {cat.comingSoonExams.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#52606D]">
                                <span className="font-medium">Next up:</span>
                                {cat.comingSoonExams.slice(0, 3).map((examLabel) => {
                                  const key = buildExamRequestKey(cat.id, examLabel);
                                  const requested = Boolean(requestedExams[key]);
                                  return (
                                    <button
                                      key={examLabel}
                                      type="button"
                                      disabled={requested}
                                      onClick={() => onRequestExam(cat, examLabel)}
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-medium transition-colors cursor-pointer ${
                                        requested
                                          ? 'bg-[#E3EADD] border-[#C5D4BC] text-[#2C4A2E]'
                                          : 'bg-[#FFFFFF] border-[#E2DDD3] text-[#52606D] hover:border-[#1C2A39] hover:text-[#1C2A39]'
                                      }`}
                                    >
                                      {requested ? (
                                        <>
                                          <CheckCircle2 className="w-2.5 h-2.5" />
                                          <span>{examLabel} · Requested</span>
                                        </>
                                      ) : (
                                        <>
                                          <BellPlus className="w-2.5 h-2.5" />
                                          <span>Request {examLabel}</span>
                                        </>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        ) : (
                          /* Tier 2: Honest Coming Soon State + One-Click Request this exam */
                          <div className="mt-4 pt-3.5 border-t border-[#E2DDD3] space-y-3">
                            <div className="flex flex-wrap gap-1.5">
                              {cat.comingSoonExams.map((examLabel) => {
                                const examKey = buildExamRequestKey(cat.id, examLabel);
                                const isReq = Boolean(requestedExams[examKey]);
                                return (
                                  <button
                                    key={examLabel}
                                    type="button"
                                    disabled={isReq}
                                    onClick={() => onRequestExam(cat, examLabel)}
                                    className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                                      isReq
                                        ? 'bg-[#E3EADD] border-[#C5D4BC] text-[#2C4A2E] font-medium'
                                        : 'bg-[#F9F7F2] border-[#E2DDD3] text-[#52606D] hover:border-[#1C2A39] hover:text-[#1C2A39]'
                                    }`}
                                  >
                                    {isReq && <CheckCircle2 className="w-3 h-3 shrink-0" />}
                                    <span>{examLabel}</span>
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {isSectorRequested ? (
                                <span
                                  data-testid={`requested-confirm-${cat.id}`}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E3EADD] border border-[#C5D4BC] text-xs font-medium text-[#2C4A2E]"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>Requested! We&apos;ll prioritize this next.</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  data-testid={`request-exam-btn-${cat.id}`}
                                  onClick={() =>
                                    onRequestExam(cat, `${cat.name} (${cat.subtitle})`)
                                  }
                                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#1C2A39] bg-[#FFFFFF] hover:bg-[#1C2A39] hover:text-[#FFFFFF] text-xs font-medium text-[#1C2A39] transition-colors cursor-pointer"
                                >
                                  <BellPlus className="w-3.5 h-3.5" />
                                  <span>Request this exam</span>
                                </button>
                              )}

                              {cat.roleCount > 0 && (
                                <button
                                  type="button"
                                  onClick={() => onOpenCategory(cat.id)}
                                  className="text-[11px] font-medium text-[#52606D] hover:text-[#1C2A39] hover:underline cursor-pointer tabular-nums"
                                >
                                  Preview {cat.roleCount} role notes -&gt;
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
