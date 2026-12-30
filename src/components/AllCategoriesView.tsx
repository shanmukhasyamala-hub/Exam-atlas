import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { CareerCategory, CareerRole, UserProfile } from '../types/atlas';
import { evaluateCareerEligibility } from '../utils/eligibility';

interface AllCategoriesViewProps {
  categories: CareerCategory[];
  careers: CareerRole[];
  profile: UserProfile;
  onOpenCategory: (categoryId: string) => void;
  onOpenCareer: (career: CareerRole) => void;
  onSearchActive?: (query: string) => void;
}

export const AllCategoriesView: React.FC<AllCategoriesViewProps> = ({
  categories,
  careers,
  profile,
  onOpenCategory,
  onOpenCareer,
  onSearchActive,
}) => {
  const [query, setQuery] = useState('');

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories
      .map((cat) => {
        const catRoles = careers.filter((c) => c.categoryId === cat.id);
        const matchingRoles = q
          ? catRoles.filter(
              (r) =>
                r.title.toLowerCase().includes(q) ||
                r.competitiveExams.some((e) => e.toLowerCase().includes(q)) ||
                cat.name.toLowerCase().includes(q),
            )
          : catRoles;
        const eligibleCount = catRoles.filter((r) => evaluateCareerEligibility(profile, r).eligible)
          .length;
        return {
          cat,
          allRoles: catRoles,
          matchingRoles,
          eligibleCount,
        };
      })
      .filter((entry) => !query.trim() || entry.matchingRoles.length > 0);
  }, [categories, careers, profile, query]);

  return (
    <div className="space-y-6">
      {/* Header & Instant Search */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#52606D] tabular-nums">
            Complete Indian Career Taxonomy · 20 Core Domains · {careers.length} Roles
          </p>
          <h2 className="text-2xl font-serif font-bold text-[#1C2A39] mt-1">
            All 20 Career Categories
          </h2>
          <p className="text-xs sm:text-sm text-[#52606D] mt-1 max-w-2xl">
            Browse every domain side-by-side or search across all {careers.length} roles to jump
            straight into a 20-point career handbook.
          </p>
        </div>

        <div className="relative w-full md:w-80 shrink-0">
          <Search className="w-4 h-4 text-[#52606D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Search across all 20 categories and 350+ careers"
            placeholder="Filter categories or roles (e.g., ISRO, CA, Law)..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              onSearchActive?.(e.target.value);
            }}
            className="w-full rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] focus:bg-[#FFFFFF] pl-9 pr-3 py-2 text-xs sm:text-sm text-[#1C2A39]"
          />
        </div>
      </div>

      {/* 20-Category Grid */}
      {filteredCategories.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-8 text-center text-sm text-[#52606D]">
          No categories or careers match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredCategories.map(({ cat, matchingRoles, eligibleCount }) => (
            <section
              key={cat.id}
              className="bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#52606D] tabular-nums">
                      {String(cat.number).padStart(2, '0')} · {cat.roleCount} roles ·{' '}
                      <span className="text-[#2C4A2E] font-medium">
                        {eligibleCount} match now
                      </span>
                    </p>
                    <h3 className="text-base sm:text-lg font-serif font-bold text-[#1C2A39] mt-1">
                      {cat.name}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenCategory(cat.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] hover:border-[#1C2A39] text-xs font-medium text-[#1C2A39] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Explore</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-xs text-[#52606D] mt-2 leading-relaxed">{cat.summary}</p>

                <p className="text-[11px] text-[#52606D] mt-2.5">
                  <span className="font-semibold text-[#1C2A39]">Key Gateways:</span>{' '}
                  {cat.primaryExams.join(' · ')}
                </p>

                {/* Preview Role Links */}
                <div className="mt-4 pt-3.5 border-t border-[#E2DDD3] flex flex-wrap gap-1.5">
                  {matchingRoles.slice(0, 6).map((role) => (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => onOpenCareer(role)}
                      className="text-left text-[11px] px-2.5 py-1 rounded-md border border-[#E2DDD3] bg-[#F9F7F2] hover:bg-[#FFFFFF] hover:border-[#1C2A39] text-[#1C2A39] transition-colors cursor-pointer"
                    >
                      {role.title}
                    </button>
                  ))}
                  {matchingRoles.length > 6 && (
                    <button
                      type="button"
                      onClick={() => onOpenCategory(cat.id)}
                      className="text-[11px] px-2.5 py-1 font-medium text-[#52606D] hover:text-[#1C2A39] cursor-pointer tabular-nums"
                    >
                      +{matchingRoles.length - 6} more roles
                    </button>
                  )}
                </div>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
