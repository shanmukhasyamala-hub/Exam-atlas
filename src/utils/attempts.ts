import type {
  AttemptCategoryKey,
  AttemptsPolicy,
  CareerRole,
  CategoryAttemptRule,
  ExamRecord,
  ReservationCategory,
} from '../types/atlas';

export const ALL_ATTEMPT_CATEGORIES: AttemptCategoryKey[] = [
  'General',
  'EWS',
  'OBC',
  'SC',
  'ST',
  'PwBD_UR_EWS',
  'PwBD_OBC',
  'PwBD_SC_ST',
];

export const CATEGORY_SHORT_LABELS: Record<AttemptCategoryKey, string> = {
  General: 'General',
  EWS: 'EWS',
  OBC: 'OBC',
  SC: 'SC',
  ST: 'ST',
  PwBD_UR_EWS: 'PwBD (Gen/EWS)',
  PwBD_OBC: 'PwBD (OBC)',
  PwBD_SC_ST: 'PwBD (SC/ST)',
};

export const CATEGORY_TABLE_LABELS: Record<AttemptCategoryKey, string> = {
  General: 'General (UR)',
  EWS: 'EWS',
  OBC: 'OBC (NCL)',
  SC: 'SC',
  ST: 'ST',
  PwBD_UR_EWS: 'PwBD (General / EWS)',
  PwBD_OBC: 'PwBD (OBC)',
  PwBD_SC_ST: 'PwBD (SC / ST)',
};

function buildAgeOnlyCategories(
  baseMaxAge: number,
  obcRelax = 3,
  scStRelax = 5,
  pwbdBaseRelax = 10,
  note?: string,
): Record<AttemptCategoryKey, CategoryAttemptRule> {
  const pwbdUr = pwbdBaseRelax > 0 ? baseMaxAge + pwbdBaseRelax : baseMaxAge;
  const pwbdObc = pwbdBaseRelax > 0 ? baseMaxAge + pwbdBaseRelax + obcRelax : baseMaxAge;
  const pwbdScSt = pwbdBaseRelax > 0 ? baseMaxAge + pwbdBaseRelax + scStRelax : baseMaxAge;

  return {
    General: { maxAttempts: null, upperAge: baseMaxAge, note },
    EWS: { maxAttempts: null, upperAge: baseMaxAge, note },
    OBC: { maxAttempts: null, upperAge: baseMaxAge + obcRelax, note },
    SC: { maxAttempts: null, upperAge: baseMaxAge + scStRelax, note },
    ST: { maxAttempts: null, upperAge: baseMaxAge + scStRelax, note },
    PwBD_UR_EWS: { maxAttempts: null, upperAge: pwbdUr, note },
    PwBD_OBC: { maxAttempts: null, upperAge: pwbdObc, note },
    PwBD_SC_ST: { maxAttempts: null, upperAge: pwbdScSt, note },
  };
}

function buildUnlimitedCategories(note?: string): Record<AttemptCategoryKey, CategoryAttemptRule> {
  return {
    General: { maxAttempts: null, upperAge: null, note },
    EWS: { maxAttempts: null, upperAge: null, note },
    OBC: { maxAttempts: null, upperAge: null, note },
    SC: { maxAttempts: null, upperAge: null, note },
    ST: { maxAttempts: null, upperAge: null, note },
    PwBD_UR_EWS: { maxAttempts: null, upperAge: null, note },
    PwBD_OBC: { maxAttempts: null, upperAge: null, note },
    PwBD_SC_ST: { maxAttempts: null, upperAge: null, note },
  };
}

/**
 * Pre-seeded accurate 2026 Indian Exam Attempts & Category Age Policies.
 * Automatically updated in-place whenever the Official Sync Engine detects a newer rule.
 */
export const PRESEEDED_ATTEMPTS_POLICIES: Record<string, AttemptsPolicy> = {
  'upsc-cse': {
    type: 'capped',
    whatCountsAsAttempt:
      'Appearing in any one Prelims paper counts as an attempt. Simply filling the application form without sitting the exam does NOT count.',
    cycleNote: 'Held once a year (May–June Prelims)',
    byCategory: {
      General: { maxAttempts: 6, upperAge: 32 },
      EWS: { maxAttempts: 6, upperAge: 32 },
      OBC: { maxAttempts: 9, upperAge: 35, note: 'Non-Creamy Layer (NCL)' },
      SC: { maxAttempts: null, upperAge: 37, note: 'Unlimited up to age 37' },
      ST: { maxAttempts: null, upperAge: 37, note: 'Unlimited up to age 37' },
      PwBD_UR_EWS: { maxAttempts: 9, upperAge: 42 },
      PwBD_OBC: { maxAttempts: 9, upperAge: 45 },
      PwBD_SC_ST: { maxAttempts: null, upperAge: 47, note: 'Unlimited up to age 47' },
    },
  },
  'sbi-po': {
    type: 'capped',
    whatCountsAsAttempt:
      'Appearing in the SBI PO Mains exam counts as an attempt. Appearing in Prelims only does NOT count.',
    cycleNote: '2026 SBI PO revised attempt limits • Held annually',
    byCategory: {
      General: { maxAttempts: 6, upperAge: 30, note: '2026 rule: 6 Mains chances' },
      EWS: { maxAttempts: 6, upperAge: 30, note: '2026 rule: 6 Mains chances' },
      OBC: { maxAttempts: 9, upperAge: 33, note: 'OBC (NCL): 9 Mains chances' },
      SC: { maxAttempts: null, upperAge: 35, note: 'Unlimited up to age 35' },
      ST: { maxAttempts: null, upperAge: 35, note: 'Unlimited up to age 35' },
      PwBD_UR_EWS: { maxAttempts: 7, upperAge: 40, note: '7 Mains chances' },
      PwBD_OBC: { maxAttempts: 9, upperAge: 43, note: '9 Mains chances' },
      PwBD_SC_ST: { maxAttempts: null, upperAge: 45, note: 'Unlimited up to age 45' },
    },
  },
  'rbi-grade-b': {
    type: 'capped',
    whatCountsAsAttempt:
      'Appearing in Phase-I (Prelims) counts as an attempt for General / EWS candidates. No restriction for reserved categories when posts are reserved.',
    cycleNote: 'Held annually by RBI Services Board',
    byCategory: {
      General: { maxAttempts: 6, upperAge: 30 },
      EWS: { maxAttempts: 6, upperAge: 30 },
      OBC: { maxAttempts: null, upperAge: 33, note: 'Unlimited when OBC posts are reserved' },
      SC: { maxAttempts: null, upperAge: 35, note: 'Unlimited when SC posts are reserved' },
      ST: { maxAttempts: null, upperAge: 35, note: 'Unlimited when ST posts are reserved' },
      PwBD_UR_EWS: { maxAttempts: null, upperAge: 40, note: 'Unlimited when reserved' },
      PwBD_OBC: { maxAttempts: null, upperAge: 43, note: 'Unlimited when reserved' },
      PwBD_SC_ST: { maxAttempts: null, upperAge: 45, note: 'Unlimited when reserved' },
    },
  },
  'ibps-po': {
    type: 'age-only',
    whatCountsAsAttempt:
      'No fixed cap — only the age limit applies (20–30 General, +3 yrs OBC, +5 yrs SC/ST, +10–15 yrs PwBD). Applies to both IBPS PO & Clerk.',
    cycleNote: 'Held annually (Aug–Nov cycle)',
    byCategory: buildAgeOnlyCategories(30, 3, 5, 10),
  },
  'ssc-cgl': {
    type: 'age-only',
    whatCountsAsAttempt:
      'No fixed cap — only post-wise age limits apply (18–27 / 30 / 32 General, +3 yrs OBC, +5 yrs SC/ST, +10–15 yrs PwBD).',
    cycleNote: 'Post-wise upper age: 27 (Auditor/TA), 30 (ASO/Inspector), 32 (JSO)',
    byCategory: buildAgeOnlyCategories(32, 3, 5, 10, 'Post-wise 27–32 base'),
  },
  'ssc-chsl': {
    type: 'age-only',
    whatCountsAsAttempt:
      'No fixed cap — only the age limit applies (18–27 General, +3 yrs OBC, +5 yrs SC/ST, +10–15 yrs PwBD).',
    cycleNote: 'Held annually by SSC',
    byCategory: buildAgeOnlyCategories(27, 3, 5, 10),
  },
  'rrb-ntpc': {
    type: 'age-only',
    whatCountsAsAttempt:
      'No fixed cap — only the age limit applies (18–33 Graduate / 18–30 UG General, +3 yrs OBC, +5 yrs SC/ST, +10–15 yrs PwBD).',
    cycleNote: 'Graduate posts up to 33 yrs (Gen); Undergraduate posts up to 30 yrs',
    byCategory: buildAgeOnlyCategories(33, 3, 5, 10),
  },
  'upsc-cds': {
    type: 'age-only',
    whatCountsAsAttempt:
      'No fixed attempt cap — only academy-specific age windows apply (IMA/INA 19–24, AFA 20–24, OTA 19–25). Held twice a year with no reservation age relaxation.',
    cycleNote: 'CDS I (April) & CDS II (September) every year',
    byCategory: buildAgeOnlyCategories(25, 0, 0, 0, 'No category age relaxation in Defence'),
  },
  afcat: {
    type: 'age-only',
    whatCountsAsAttempt:
      'No fixed attempt cap — only branch age limits apply (Flying 20–24 yrs, Ground Duty Tech/Non-Tech 20–26 yrs). Held twice a year.',
    cycleNote: 'AFCAT 1 (Feb) & AFCAT 2 (Aug) every year',
    byCategory: buildAgeOnlyCategories(26, 0, 0, 0, 'Flying 24 yrs / Ground Duty 26 yrs'),
  },
  gate: {
    type: 'unlimited',
    whatCountsAsAttempt:
      'No fixed attempt cap and no upper age limit for GATE itself. (Note: Individual PSU recruitment via GATE usually caps General age at 25–28 yrs.)',
    cycleNote: 'Held once every February • Score valid for 3 years',
    byCategory: buildUnlimitedCategories('No GATE cap (PSU age cutoffs vary)'),
  },
  'neet-ug': {
    type: 'unlimited',
    whatCountsAsAttempt:
      'No fixed attempt cap and no upper age limit (minimum age 17 years by Dec 31 of admission year).',
    cycleNote: 'Held once every May by NTA',
    byCategory: buildUnlimitedCategories('Min age 17 yrs • No upper age cap'),
  },
  'state-psc': {
    type: 'age-only',
    whatCountsAsAttempt:
      'No fixed attempt cap in most State PSCs (UPPSC, BPSC, MPPSC, MPSC, TNPSC) — only the generous state upper age limit applies (typically 37–40 General).',
    cycleNote: 'Varies slightly by state domicile rules',
    byCategory: buildAgeOnlyCategories(40, 3, 5, 10, 'Typical state cap (37–42 yrs)'),
  },
  'sebi-grade-a': {
    type: 'age-only',
    whatCountsAsAttempt:
      'No fixed attempt cap — only the upper age limit applies (30 yrs General, +3 yrs OBC, +5 yrs SC/ST, +10–15 yrs PwBD).',
    cycleNote: 'Held per SEBI recruitment cycle',
    byCategory: buildAgeOnlyCategories(30, 3, 5, 10),
  },
  'lic-aao': {
    type: 'age-only',
    whatCountsAsAttempt:
      'No fixed attempt cap — only the age limit applies (21–30 General, +3 yrs OBC, +5 yrs SC/ST, +10–15 yrs PwBD).',
    cycleNote: 'Held per LIC vacancy notification',
    byCategory: buildAgeOnlyCategories(30, 3, 5, 10),
  },
  'clat-judiciary': {
    type: 'age-only',
    whatCountsAsAttempt:
      'CLAT UG/PG has no attempt cap and no upper age limit. State Judicial Services (PCS-J) typically allow unlimited attempts up to age 35 (General).',
    cycleNote: 'CLAT held annually (Dec); PCS-J varies by High Court',
    byCategory: buildAgeOnlyCategories(35, 3, 5, 10, 'PCS-J upper age (CLAT uncapped)'),
  },
  'ugc-net': {
    type: 'unlimited',
    whatCountsAsAttempt:
      'No fixed attempt cap. Assistant Professor & PhD eligibility has NO upper age limit (JRF fellowship upper age is 30 yrs General, +5 yrs OBC/SC/ST/PwBD/Women).',
    cycleNote: 'Held twice a year (June & December)',
    byCategory: buildUnlimitedCategories('Asst. Prof: No cap (JRF: 30 Gen / 35 Res.)'),
  },
  'cat-mba': {
    type: 'unlimited',
    whatCountsAsAttempt:
      'No fixed attempt cap and no upper age limit — you can sit CAT any number of times (once per year in November).',
    cycleNote: 'Held once every November by IIMs',
    byCategory: buildUnlimitedCategories('No upper age limit'),
  },
  'isro-icrb': {
    type: 'age-only',
    whatCountsAsAttempt:
      'No fixed attempt cap — only the age limit applies (28 yrs General, +3 yrs OBC, +5 yrs SC/ST, +10–15 yrs PwBD).',
    cycleNote: 'Held per ISRO ICRB Scientist/Engineer notification',
    byCategory: buildAgeOnlyCategories(28, 3, 5, 10),
  },
  'ca-foundation': {
    type: 'unlimited',
    whatCountsAsAttempt:
      'No fixed attempt cap and no upper age limit. Held 3 times a year (Jan, May/June, Sept); ICAI registration stays valid for 4 years (renewable).',
    cycleNote: 'ICAI New Scheme • 3 attempts available every year',
    byCategory: buildUnlimitedCategories('3 exam cycles/yr • Registration renewable'),
  },
  'ca-intermediate': {
    type: 'unlimited',
    whatCountsAsAttempt:
      'No fixed attempt cap and no upper age limit. Held 3 times a year (Jan, May/June, Sept); registration valid for 5 years (renewable).',
    cycleNote: 'ICAI New Scheme • 3 exam cycles/yr',
    byCategory: buildUnlimitedCategories('3 exam cycles/yr • Registration renewable'),
  },
  'ca-final': {
    type: 'unlimited',
    whatCountsAsAttempt:
      'No fixed attempt cap and no upper age limit. Held twice a year (May & Nov); registration valid for 10 years (renewable).',
    cycleNote: 'ICAI New Scheme • May & Nov cycles every year',
    byCategory: buildUnlimitedCategories('2 exam cycles/yr • Registration renewable'),
  },
};

export function getAttemptsPolicyForExam(exam: ExamRecord): AttemptsPolicy {
  if (exam.attemptsPolicy) {
    return exam.attemptsPolicy;
  }
  const seeded = PRESEEDED_ATTEMPTS_POLICIES[exam.id];
  if (seeded) {
    return seeded;
  }

  const maxAge = exam.eligibility.maxAge;
  if (maxAge >= 55) {
    return {
      type: 'unlimited',
      whatCountsAsAttempt: 'No fixed attempt cap and no upper age limit.',
      byCategory: buildUnlimitedCategories(),
    };
  }
  return {
    type: 'age-only',
    whatCountsAsAttempt: `No fixed cap — only the age limit applies (up to ${maxAge} yrs General, plus applicable category relaxations).`,
    byCategory: buildAgeOnlyCategories(
      maxAge,
      exam.eligibility.obcRelaxation,
      exam.eligibility.scStRelaxation,
      exam.eligibility.obcRelaxation > 0 || exam.eligibility.scStRelaxation > 0 ? 10 : 0,
    ),
  };
}

export function getAttemptsPolicyForCareer(
  career: CareerRole,
  linkedExam?: ExamRecord,
): AttemptsPolicy {
  if (career.attemptsPolicy) {
    return career.attemptsPolicy;
  }

  // SBI PO / Bank PO careers specifically showcase SBI PO 2026 rules if title/exams emphasize SBI PO
  const lowerTitle = career.title.toLowerCase();
  if (lowerTitle.includes('sbi po')) {
    return PRESEEDED_ATTEMPTS_POLICIES['sbi-po'];
  }

  if (linkedExam) {
    return getAttemptsPolicyForExam(linkedExam);
  }

  if (career.primaryExamId && PRESEEDED_ATTEMPTS_POLICIES[career.primaryExamId]) {
    return PRESEEDED_ATTEMPTS_POLICIES[career.primaryExamId];
  }

  if (career.maxAge >= 55 || career.sector === 'Private') {
    return {
      type: 'unlimited',
      whatCountsAsAttempt:
        career.sector === 'Private'
          ? 'No fixed attempt cap — hiring depends on portfolio, skills, and open role cycles.'
          : 'No fixed attempt cap and no upper age limit.',
      byCategory: buildUnlimitedCategories(
        career.sector === 'Private' ? 'Open private hiring cycles' : undefined,
      ),
    };
  }

  const obcRelax = career.obcRelaxation ?? 3;
  const scStRelax = career.scStRelaxation ?? 5;
  return {
    type: 'age-only',
    whatCountsAsAttempt: `No fixed attempt cap — only the age limit applies (${career.minAge}–${career.maxAge} yrs General, plus applicable category relaxations).`,
    byCategory: buildAgeOnlyCategories(
      career.maxAge,
      obcRelax,
      scStRelax,
      obcRelax > 0 || scStRelax > 0 ? 10 : 0,
    ),
  };
}

export interface PersonalAttemptsSummary {
  categoryKey: AttemptCategoryKey;
  categoryLabel: string;
  maxAttempts: number | null;
  usedAttempts: number;
  remainingAttempts: number | null;
  upperAge: number | null;
  yearsLeftBeforeAgeLimit: number | null;
  isExhausted: boolean;
  exhaustedReason?: 'age' | 'attempts' | 'both';
  compactBadgeText: string;
  whichRunsOutFirstText: string;
  policyType: AttemptsPolicy['type'];
}

export function calculatePersonalAttempts(params: {
  policy: AttemptsPolicy;
  age: number;
  category: ReservationCategory;
  usedAttempts?: number;
  examOrRoleName: string;
}): PersonalAttemptsSummary {
  const { policy, age, category, examOrRoleName } = params;
  const used = Math.max(0, Math.floor(params.usedAttempts ?? 0));
  const rule = policy.byCategory[category] ?? policy.byCategory.General;
  const categoryLabel = CATEGORY_SHORT_LABELS[category] ?? category;
  const upperAge = rule.upperAge;
  const maxAttempts = rule.maxAttempts;

  const ageCrossed = upperAge !== null && age > upperAge;
  const attemptsExhausted = maxAttempts !== null && used >= maxAttempts;
  const isExhausted = ageCrossed || attemptsExhausted;

  let exhaustedReason: PersonalAttemptsSummary['exhaustedReason'];
  if (ageCrossed && attemptsExhausted) exhaustedReason = 'both';
  else if (ageCrossed) exhaustedReason = 'age';
  else if (attemptsExhausted) exhaustedReason = 'attempts';

  const yearsLeftBeforeAgeLimit =
    upperAge !== null ? Math.max(0, upperAge - age) : null;

  let remainingAttempts: number | null = null;
  if (isExhausted) {
    remainingAttempts = 0;
  } else if (maxAttempts !== null) {
    remainingAttempts = Math.max(0, maxAttempts - used);
  }

  // Build crisp compact badge text matching handbook style
  let compactBadgeText: string;
  if (ageCrossed) {
    compactBadgeText = `0 attempts left (Age limit ${upperAge} crossed)`;
  } else if (attemptsExhausted && maxAttempts !== null) {
    compactBadgeText = `0 attempts left (${used}/${maxAttempts} used)`;
  } else if (maxAttempts !== null && remainingAttempts !== null) {
    if (used > 0) {
      compactBadgeText = `Your Attempts (${categoryLabel}): ${maxAttempts} allowed (${remainingAttempts} left)`;
    } else if (upperAge !== null) {
      compactBadgeText = `Your Attempts (${categoryLabel}): ${maxAttempts} allowed • Age ends at ${upperAge}`;
    } else {
      compactBadgeText = `Your Attempts (${categoryLabel}): ${maxAttempts} allowed (${remainingAttempts} left)`;
    }
  } else if (upperAge !== null && yearsLeftBeforeAgeLimit !== null) {
    if (yearsLeftBeforeAgeLimit === 0) {
      compactBadgeText = `No fixed limit (Final eligible year • Age ${upperAge})`;
    } else {
      compactBadgeText = `No fixed limit (${yearsLeftBeforeAgeLimit} yrs left before age ${upperAge})`;
    }
  } else {
    compactBadgeText = 'No fixed limit • No upper age limit';
  }

  // Build 1-line "Which Runs Out First: Age or Attempts?" helper
  let whichRunsOutFirstText: string;
  if (ageCrossed && upperAge !== null) {
    whichRunsOutFirstText = `Your ${categoryLabel} upper age limit of ${upperAge} has already been crossed at age ${age} — consider exams with higher or no upper age cap (State PSC, GATE, CA, UGC NET).`;
  } else if (attemptsExhausted && maxAttempts !== null) {
    whichRunsOutFirstText = `You have already used all ${maxAttempts} allowed ${categoryLabel} attempts for ${examOrRoleName}.`;
  } else if (maxAttempts !== null && remainingAttempts !== null && upperAge !== null) {
    // Annual cycle calculation: sitting once per year starting at `age` uses `remainingAttempts` across ages [age .. age + remainingAttempts - 1]
    const ageWhenAttemptsFinish = age + remainingAttempts - 1;
    const cyclesBeforeAgeCutoff = upperAge - age + 1;
    if (ageWhenAttemptsFinish < upperAge) {
      whichRunsOutFirstText = `If you sit ${examOrRoleName} annually from age ${age} as ${categoryLabel}, your ${remainingAttempts} remaining attempt${remainingAttempts === 1 ? '' : 's'} run out at age ${ageWhenAttemptsFinish} — before your age limit of ${upperAge}.`;
    } else if (ageWhenAttemptsFinish > upperAge) {
      whichRunsOutFirstText = `At age ${age} as ${categoryLabel}, your age limit of ${upperAge} runs out first (~${cyclesBeforeAgeCutoff} annual cycle${cyclesBeforeAgeCutoff === 1 ? '' : 's'} left) — before you can use all ${remainingAttempts} remaining attempts.`;
    } else {
      whichRunsOutFirstText = `Starting at age ${age} as ${categoryLabel}, your ${remainingAttempts} remaining attempt${remainingAttempts === 1 ? '' : 's'} and your age limit of ${upperAge} run out in the exact same year.`;
    }
  } else if (maxAttempts === null && upperAge !== null) {
    const cyclesLeft = upperAge - age + 1;
    whichRunsOutFirstText = `Age runs out first: ${examOrRoleName} has no fixed attempt cap for ${categoryLabel}, giving you ~${cyclesLeft} annual cycle${cyclesLeft === 1 ? '' : 's'} until age ${upperAge}.`;
  } else {
    whichRunsOutFirstText = `Neither runs out: ${examOrRoleName} has no fixed attempt cap and no upper age limit for ${categoryLabel}.`;
  }

  return {
    categoryKey: category,
    categoryLabel,
    maxAttempts,
    usedAttempts: used,
    remainingAttempts,
    upperAge,
    yearsLeftBeforeAgeLimit,
    isExhausted,
    exhaustedReason,
    compactBadgeText,
    whichRunsOutFirstText,
    policyType: policy.type,
  };
}

export function buildCategorySwitchMascotTip(
  examShortName: string,
  category: ReservationCategory,
  policy: AttemptsPolicy,
): string {
  const label = CATEGORY_SHORT_LABELS[category] ?? category;
  const rule = policy.byCategory[category] ?? policy.byCategory.General;
  if (rule.maxAttempts !== null) {
    const ageSuffix = rule.upperAge !== null ? ` (up to age ${rule.upperAge})` : '';
    return `Switched to ${label}! You now have ${rule.maxAttempts} attempts for ${examShortName}${ageSuffix}.`;
  }
  if (rule.upperAge !== null) {
    return `Switched to ${label}! ${examShortName} has unlimited attempts for you up to age ${rule.upperAge}.`;
  }
  return `Switched to ${label}! ${examShortName} has no fixed attempt cap and no upper age limit.`;
}
