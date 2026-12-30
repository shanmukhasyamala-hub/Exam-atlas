import type {
  AcademicStream,
  CareerRole,
  EligibilityResult,
  ExamEligibilityRule,
  QualificationLevel,
  ReservationCategory,
  UserProfile,
} from '../types/atlas';

const QUALIFICATION_RANK: Record<QualificationLevel, number> = {
  '10th Pass': 1,
  '12th Pass': 2,
  Diploma: 2,
  'Graduate (Any)': 3,
  'B.Tech / B.E.': 4,
  'MBBS / Medical': 4,
  'LLB / Law': 4,
  'CA / CMA / CS': 5,
  Postgraduate: 5,
};

export function getCategoryAgeRelaxation(
  category: ReservationCategory,
  obcRelaxation = 3,
  scStRelaxation = 5,
): number {
  if (category === 'OBC') return obcRelaxation;
  if (category === 'SC' || category === 'ST') return scStRelaxation;
  if (category === 'PwBD_UR_EWS') return obcRelaxation > 0 || scStRelaxation > 0 ? 10 : 0;
  if (category === 'PwBD_OBC') return obcRelaxation > 0 ? 10 + obcRelaxation : 0;
  if (category === 'PwBD_SC_ST') return scStRelaxation > 0 ? 10 + scStRelaxation : 0;
  return 0;
}

export function meetsQualificationRequirement(
  userQual: QualificationLevel,
  isFinalYear: boolean,
  requiredQual: QualificationLevel,
  allowsFinalYear: boolean,
): { ok: boolean; reason?: string } {
  // Exact specialized professional degrees
  if (requiredQual === 'MBBS / Medical') {
    if (userQual === 'MBBS / Medical') return { ok: true };
    return {
      ok: false,
      reason: 'Requires an MBBS / recognized medical qualification.',
    };
  }
  if (requiredQual === 'LLB / Law') {
    if (userQual === 'LLB / Law') return { ok: true };
    return {
      ok: false,
      reason: 'Requires an LLB (3-year or 5-year integrated) law degree.',
    };
  }
  if (requiredQual === 'CA / CMA / CS') {
    if (userQual === 'CA / CMA / CS') return { ok: true };
    return {
      ok: false,
      reason: 'Requires a statutory CA / CMA / CS charter qualification.',
    };
  }
  if (requiredQual === 'B.Tech / B.E.') {
    if (userQual === 'B.Tech / B.E.' || userQual === 'Postgraduate') {
      if (isFinalYear && !allowsFinalYear) {
        return {
          ok: false,
          reason: 'Completed engineering degree required before notification date.',
        };
      }
      return { ok: true };
    }
    return {
      ok: false,
      reason: 'Requires a B.Tech / B.E. engineering degree.',
    };
  }

  const userRank = QUALIFICATION_RANK[userQual];
  const reqRank = QUALIFICATION_RANK[requiredQual];

  if (userRank < reqRank) {
    return {
      ok: false,
      reason: `Requires at least ${requiredQual} (your profile is ${userQual}).`,
    };
  }

  if (isFinalYear && userRank === reqRank && !allowsFinalYear) {
    return {
      ok: false,
      reason: `Requires completed ${requiredQual}; final-year students are not eligible for this cycle.`,
    };
  }

  return { ok: true };
}

export function meetsStreamRequirement(
  userStream: AcademicStream,
  requiredStreams?: AcademicStream[],
): { ok: boolean; reason?: string } {
  if (!requiredStreams || requiredStreams.length === 0 || requiredStreams.includes('Any')) {
    return { ok: true };
  }
  if (userStream === 'Any') {
    return { ok: true };
  }
  if (requiredStreams.includes(userStream)) {
    return { ok: true };
  }
  return {
    ok: false,
    reason: `Requires ${requiredStreams.join(' or ')} stream (your profile is ${userStream}).`,
  };
}

export function evaluateEligibility(
  profile: UserProfile,
  rule: ExamEligibilityRule,
): EligibilityResult {
  const reasons: string[] = [];
  const relaxation = getCategoryAgeRelaxation(
    profile.category,
    rule.obcRelaxation,
    rule.scStRelaxation,
  );
  const effectiveMaxAge = rule.maxAge + relaxation;

  if (profile.age < rule.minAge) {
    reasons.push(`Minimum age is ${rule.minAge} years (you are ${profile.age}).`);
  } else if (profile.age > effectiveMaxAge) {
    const relaxNote =
      relaxation > 0 ? ` including +${relaxation} yr ${profile.category} relaxation` : '';
    reasons.push(
      `Upper age limit is ${effectiveMaxAge} years${relaxNote} (you are ${profile.age}).`,
    );
  }

  const qualCheck = meetsQualificationRequirement(
    profile.qualification,
    profile.isFinalYear,
    rule.minQualification,
    rule.allowsFinalYear,
  );
  if (!qualCheck.ok && qualCheck.reason) {
    reasons.push(qualCheck.reason);
  }

  const streamCheck = meetsStreamRequirement(profile.stream, rule.requiredStreams);
  if (!streamCheck.ok && streamCheck.reason) {
    reasons.push(streamCheck.reason);
  }

  let suggestion: string | undefined;
  if (reasons.length > 0) {
    if (profile.age < rule.minAge) {
      suggestion = `Age ${rule.minAge}–${effectiveMaxAge} here — check SSC CHSL, RRB NTPC (UG), or NDA/CLAT if you're under ${rule.minAge}!`;
    } else if (profile.age > effectiveMaxAge) {
      suggestion = `Age limit exceeded here — check State PSC (up to 37–42 yrs), UGC NET, or GATE (no upper age limit)!`;
    } else if (!qualCheck.ok) {
      suggestion = `Look at roles matching ${profile.qualification}, or plan this as a post-graduation target.`;
    } else if (!streamCheck.ok) {
      suggestion = `Your ${profile.stream} background fits generalist exams like UPSC CSE, SSC CGL, IBPS PO, or RBI Grade B.`;
    }
  }

  return {
    eligible: reasons.length === 0,
    statusLabel: reasons.length === 0 ? 'Eligible' : 'Not Eligible',
    effectiveMaxAge,
    reasons,
    suggestion,
  };
}

export function evaluateCareerEligibility(
  profile: UserProfile,
  career: CareerRole,
): EligibilityResult {
  const rule: ExamEligibilityRule = {
    minAge: career.minAge,
    maxAge: career.maxAge,
    obcRelaxation: career.obcRelaxation ?? (career.sector === 'Private' ? 0 : 3),
    scStRelaxation: career.scStRelaxation ?? (career.sector === 'Private' ? 0 : 5),
    minQualification: career.minQualification,
    allowsFinalYear: career.allowsFinalYear ?? true,
    requiredStreams: career.requiredStreams,
    qualificationNote: career.preferredQualification,
  };
  return evaluateEligibility(profile, rule);
}
