import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateEligibility, getCategoryAgeRelaxation } from './eligibility';
import type { ExamEligibilityRule, UserProfile } from '../types/atlas';

const upscRule: ExamEligibilityRule = {
  minAge: 21,
  maxAge: 32,
  obcRelaxation: 3,
  scStRelaxation: 5,
  minQualification: 'Graduate (Any)',
  allowsFinalYear: true,
  qualificationNote: 'Bachelor degree in any discipline',
};

const baseProfile: UserProfile = {
  name: 'Aanya',
  age: 21,
  qualification: 'B.Tech / B.E.',
  isFinalYear: false,
  category: 'General',
  stream: 'Engineering & CS',
};

test('category age relaxation matches Indian reservation rules', () => {
  assert.equal(getCategoryAgeRelaxation('General'), 0);
  assert.equal(getCategoryAgeRelaxation('EWS'), 0);
  assert.equal(getCategoryAgeRelaxation('OBC'), 3);
  assert.equal(getCategoryAgeRelaxation('SC'), 5);
  assert.equal(getCategoryAgeRelaxation('ST'), 5);
});

test('21-year-old B.Tech General candidate is eligible for UPSC CSE', () => {
  const result = evaluateEligibility(baseProfile, upscRule);
  assert.equal(result.eligible, true);
  assert.equal(result.statusLabel, 'Eligible');
  assert.equal(result.effectiveMaxAge, 32);
  assert.equal(result.reasons.length, 0);
});

test('19-year-old candidate is flagged Not Eligible with helpful suggestion', () => {
  const result = evaluateEligibility({ ...baseProfile, age: 19 }, upscRule);
  assert.equal(result.eligible, false);
  assert.equal(result.statusLabel, 'Not Eligible');
  assert.ok(result.reasons[0].includes('Minimum age is 21'));
  assert.ok(result.suggestion?.includes('SSC CHSL'));
});

test('OBC and SC age relaxations unlock upper-age eligibility properly', () => {
  const gen34 = evaluateEligibility({ ...baseProfile, age: 34, category: 'General' }, upscRule);
  const obc34 = evaluateEligibility({ ...baseProfile, age: 34, category: 'OBC' }, upscRule);
  const sc36 = evaluateEligibility({ ...baseProfile, age: 36, category: 'SC' }, upscRule);

  assert.equal(gen34.eligible, false);
  assert.equal(obc34.eligible, true);
  assert.equal(obc34.effectiveMaxAge, 35);
  assert.equal(sc36.eligible, true);
  assert.equal(sc36.effectiveMaxAge, 37);
});

test('final year restriction blocks exams that disallow final-year candidates', () => {
  const strictRule: ExamEligibilityRule = {
    ...upscRule,
    allowsFinalYear: false,
  };
  const finalYearGrad = evaluateEligibility(
    { ...baseProfile, qualification: 'Graduate (Any)', isFinalYear: true },
    strictRule,
  );
  assert.equal(finalYearGrad.eligible, false);
  assert.ok(finalYearGrad.reasons[0].includes('final-year'));
});

test('specialized medical qualification requirement rejects non-medical degrees', () => {
  const medRule: ExamEligibilityRule = {
    minAge: 22,
    maxAge: 35,
    obcRelaxation: 3,
    scStRelaxation: 5,
    minQualification: 'MBBS / Medical',
    allowsFinalYear: false,
    qualificationNote: 'MBBS required',
  };
  const res = evaluateEligibility({ ...baseProfile, age: 24 }, medRule);
  assert.equal(res.eligible, false);
  assert.ok(res.reasons[0].includes('MBBS'));
});
