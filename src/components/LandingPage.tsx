import React, { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Compass, Layers, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { AppModeTab, AuthUser, CareerCategory, UserProfile } from '../types/atlas';
import { getUserInitials } from '../utils/authClient';

interface LandingPageProps {
  categories: CareerCategory[];
  totalCareers: number;
  totalExams: number;
  profile: UserProfile;
  authUser: AuthUser | null;
  onEnterApp: (options?: { tab?: AppModeTab; categoryId?: string }) => void;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onUpdateProfile: (next: UserProfile) => void;
}

const QUICK_CATEGORY_IDS = [
  'civil-services',
  'public-banking',
  'core-engineering-psu',
  'defence-forces',
  'railways-transport',
  'law-legal',
  'teaching-education',
];

export const LandingPage: React.FC<LandingPageProps> = ({
  categories,
  totalCareers,
  totalExams,
  profile,
  authUser,
  onEnterApp,
  onOpenAuth,
  onUpdateProfile,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const quickCategories = QUICK_CATEGORY_IDS.map((id) =>
    categories.find((c) => c.id === id),
  ).filter((c): c is CareerCategory => Boolean(c));

  const isSignedIn = Boolean(authUser && !authUser.isGuest);

  return (
    <div className="min-h-screen bg-[#F9F7F2] text-[#1C2A39] flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-[#F9F7F2]/95 backdrop-blur-sm border-b border-[#E2DDD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <BrandLogo size={38} />
            <span className="font-serif font-bold text-lg text-[#1C2A39] tracking-tight">
              Exam Atlas
            </span>
          </a>

          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52606D]"
          >
            <a
              href="#categories"
              className="hover:text-[#1C2A39] transition-colors whitespace-nowrap shrink-0"
            >
              Categories
            </a>
            <a
              href="#flowcharts"
              className="hover:text-[#1C2A39] transition-colors whitespace-nowrap shrink-0"
            >
              Flowcharts
            </a>
            <a
              href="#eligibility"
              className="hover:text-[#1C2A39] transition-colors whitespace-nowrap shrink-0"
            >
              Eligibility Check
            </a>
            <a
              href="#about"
              className="hover:text-[#1C2A39] transition-colors whitespace-nowrap shrink-0"
            >
              About
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {isSignedIn && authUser ? (
              <>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] text-xs font-medium text-[#1C2A39] whitespace-nowrap">
                  {authUser.photoURL ? (
                    <img
                      src={authUser.photoURL}
                      alt={authUser.displayName}
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded-full object-cover border border-[#E2DDD3] shrink-0"
                    />
                  ) : (
                    <span className="w-5 h-5 rounded-full bg-[#1C2A39] text-[#FFFFFF] text-[10px] font-bold flex items-center justify-center">
                      {getUserInitials(authUser)}
                    </span>
                  )}
                  <span className="max-w-[120px] truncate">{authUser.displayName}</span>
                </span>
                <button
                  type="button"
                  onClick={() => onEnterApp({ tab: 'jobs-to-exams' })}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#1C2A39] hover:bg-[#2A3D52] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Enter Atlas</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  data-testid="landing-signin-btn"
                  onClick={() => onOpenAuth('signin')}
                  className="inline-flex items-center px-3.5 py-2 text-xs font-medium text-[#1C2A39] border border-[#E2DDD3] bg-[#FFFFFF] hover:border-[#1C2A39] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  data-testid="landing-signup-btn"
                  onClick={() => onOpenAuth('signup')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#1C2A39] hover:bg-[#2A3D52] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Sign Up</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main id="top" className="flex-1">
        <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="mb-4">
                <span className="inline-block bg-[#E3EADD] text-[#2C4A2E] text-xs font-medium px-3 py-1 rounded-md">
                  An Uncluttered Career &amp; Exam Guide
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[2.85rem] font-serif font-bold text-[#1C2A39] leading-[1.18] [text-wrap:balance]">
                The quiet map for Indian careers &amp; exams.
              </h1>

              <p className="mt-5 text-base sm:text-[17px] text-[#52606D] leading-relaxed max-w-xl">
                Explore 30 high-demand sectors, 350+ jobs, clear eligibility rules, and step-by-step
                vertical process flowcharts. A simple guide to decide your next move.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onEnterApp({ tab: 'jobs-to-exams' })}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1C2A39] hover:bg-[#2A3D52] text-[#FFFFFF] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Enter Exam Atlas</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onEnterApp({ tab: 'exams-to-jobs' })}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#FFFFFF] border border-[#E2DDD3] hover:border-[#1C2A39] text-[#1C2A39] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>View Flowcharts</span>
                </button>
              </div>

              <p className="mt-6 text-xs text-[#52606D] tabular-nums">
                30 High-Demand Sectors · {totalCareers} Careers · {totalExams} Deep Exam Process Maps
              </p>
            </div>

            {/* Right Clean Library Frame — Zero UI overlays or text on image */}
            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-2xl border border-[#E2DDD3] bg-[#FFFFFF] p-2 overflow-hidden">
                <div className="w-full h-full min-h-[280px] sm:min-h-[360px] rounded-xl overflow-hidden bg-[#EBE6DC]">
                  {!heroImgFailed ? (
                    <img
                      src="/src/assets/images/library_study_hero_1798631234397.jpg"
                      alt="A focused young Indian student studying calmly with reference notebooks at a sunlit wooden library desk"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-[#52606D]">
                      <BookOpen className="w-10 h-10 mb-3 text-[#1C2A39]" />
                      <p className="font-serif text-base text-[#1C2A39]">
                        Quiet Academic Reference Library
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Category Interactive Filter Strip */}
          <div
            id="categories"
            className="mt-10 pt-8 border-t border-[#E2DDD3]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <p className="text-xs font-medium text-[#52606D]">
                Jump directly into a core domain
              </p>
              <button
                type="button"
                onClick={() => onEnterApp({ tab: 'categories' })}
                className="text-xs font-medium text-[#1C2A39] hover:underline cursor-pointer"
              >
                Browse all 30 sectors -&gt;
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {quickCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onEnterApp({ tab: 'jobs-to-exams', categoryId: cat.id })}
                  className="px-4 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2DDD3] hover:border-[#1C2A39] text-xs font-medium text-[#1C2A39] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {cat.shortName}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Preview Band: Flowcharts & Eligibility Quick Check */}
        <section
          id="flowcharts"
          className="border-t border-[#E2DDD3] bg-[#FFFFFF]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7">
              <p className="text-xs font-medium text-[#52606D]">Decision-Making Handbook</p>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#1C2A39] mt-2 [text-wrap:balance]">
                Honest process maps, without coaching hype.
              </h2>
              <p className="text-sm sm:text-base text-[#52606D] mt-3 leading-relaxed max-w-2xl">
                Every flagship Indian exam is mapped top-to-bottom — from registration windows and
                qualifying traps to interviews, medicals, and real-world day-in-the-life notes.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mt-8">
                <div className="p-4 rounded-xl bg-[#F9F7F2] border border-[#E2DDD3]">
                  <Compass className="w-5 h-5 text-[#1C2A39] mb-2.5" />
                  <h3 className="text-sm font-bold text-[#1C2A39]">Dual Direction</h3>
                  <p className="text-xs text-[#52606D] mt-1.5 leading-relaxed">
                    Start from a dream job to find its exams, or pick an exam to see every post it
                    unlocks.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F9F7F2] border border-[#E2DDD3]">
                  <Layers className="w-5 h-5 text-[#1C2A39] mb-2.5" />
                  <h3 className="text-sm font-bold text-[#1C2A39]">Stage Reality Checks</h3>
                  <p className="text-xs text-[#52606D] mt-1.5 leading-relaxed">
                    Click any flowchart step to see plain-English bottlenecks like CSAT, CPT typing,
                    or SSB screening.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F9F7F2] border border-[#E2DDD3]">
                  <ShieldCheck className="w-5 h-5 text-[#1C2A39] mb-2.5" />
                  <h3 className="text-sm font-bold text-[#1C2A39]">Private Planning</h3>
                  <p className="text-xs text-[#52606D] mt-1.5 leading-relaxed">
                    Tag roles as Target 2027, save application IDs, and track live 30/7/1-day exam
                    countdowns locally.
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Interactive Eligibility Preview */}
            <div
              id="eligibility"
              className="lg:col-span-5 rounded-xl bg-[#F9F7F2] border border-[#E2DDD3] p-6 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs font-medium text-[#2C4A2E]">Live Eligibility Preview</p>
                <h3 className="text-lg font-serif font-bold text-[#1C2A39] mt-1">
                  Set your profile before entering
                </h3>
                <p className="text-xs text-[#52606D] mt-1.5 leading-relaxed">
                  Ineligible exams are never hidden — they stay fully readable with clear reasons
                  and age-relaxation math.
                </p>

                <div className="grid grid-cols-2 gap-3 mt-5">
                  <label className="block">
                    <span className="text-xs font-medium text-[#1C2A39]">Your Age</span>
                    <input
                      type="number"
                      min={15}
                      max={60}
                      value={profile.age}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...profile,
                          age: Math.max(15, Math.min(60, Number(e.target.value) || 18)),
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1C2A39] tabular-nums"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-[#1C2A39]">Category</span>
                    <select
                      value={profile.category}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...profile,
                          category: e.target.value as UserProfile['category'],
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1C2A39]"
                    >
                      <option value="General">General</option>
                      <option value="EWS">EWS</option>
                      <option value="OBC">OBC (NCL, +3 yrs)</option>
                      <option value="SC">SC (+5 yrs)</option>
                      <option value="ST">ST (+5 yrs)</option>
                      <option value="PwBD_UR_EWS">PwBD (Gen/EWS)</option>
                      <option value="PwBD_OBC">PwBD (OBC)</option>
                      <option value="PwBD_SC_ST">PwBD (SC/ST)</option>
                    </select>
                  </label>
                  <label className="block col-span-2">
                    <span className="text-xs font-medium text-[#1C2A39]">Qualification</span>
                    <select
                      value={profile.qualification}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...profile,
                          qualification: e.target.value as UserProfile['qualification'],
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1C2A39]"
                    >
                      <option value="10th Pass">10th Pass</option>
                      <option value="12th Pass">12th Pass</option>
                      <option value="Diploma">Diploma</option>
                      <option value="Graduate (Any)">Graduate (Any)</option>
                      <option value="B.Tech / B.E.">B.Tech / B.E.</option>
                      <option value="MBBS / Medical">MBBS / Medical</option>
                      <option value="LLB / Law">LLB / Law</option>
                      <option value="CA / CMA / CS">CA / CMA / CS</option>
                      <option value="Postgraduate">Postgraduate</option>
                    </select>
                  </label>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onEnterApp({ tab: 'jobs-to-exams' })}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1C2A39] hover:bg-[#2A3D52] text-[#FFFFFF] text-xs font-medium transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Check Eligibility Across {totalCareers} Careers</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Academic Footer */}
      <footer id="about" className="border-t border-[#E2DDD3] bg-[#F9F7F2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#52606D]">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={26} />
            <span className="font-serif font-bold text-[#1C2A39]">Exam Atlas</span>
            <span aria-hidden="true">·</span>
            <span>Private Indian Career &amp; Exam Decision Handbook</span>
          </div>
          <p className="tabular-nums">
            30 High-Demand Sectors · {totalCareers} Careers · Full Process Maps
          </p>
        </div>
      </footer>
    </div>
  );
};
