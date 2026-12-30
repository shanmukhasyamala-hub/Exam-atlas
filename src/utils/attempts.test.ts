import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_EXAMS } from '../data/exams';
import { ALL_CAREERS } from '../data/categories';
import {
  PRESEEDED_ATTEMPTS_POLICIES,
  buildCategorySwitchMascotTip,
  calculatePersonalAttempts,
  getAttemptsPolicyForCareer,
  getAttemptsPolicyForExam,
} from './attempts';

test('UPSC CSE 2026 category limits match General 6/32, OBC 9/35, SC/ST Unlimited/37, PwBD 9/42, 9/45, Unlimited/47', () => {
  const upsc = PRESEEDED_ATTEMPTS_POLICIES['upsc-cse'];
  assert.equal(upsc.type, 'capped');
  assert.equal(upsc.byCategory.General.maxAttempts, 6);
  assert.equal(upsc.byCategory.General.upperAge, 32);
  assert.equal(upsc.byCategory.EWS.maxAttempts, 6);
  assert.equal(upsc.byCategory.OBC.maxAttempts, 9);
  assert.equal(upsc.byCategory.OBC.upperAge, 35);
  assert.equal(upsc.byCategory.SC.maxAttempts, null);
  assert.equal(upsc.byCategory.SC.upperAge, 37);
  assert.equal(upsc.byCategory.PwBD_UR_EWS.maxAttempts, 9);
  assert.equal(upsc.byCategory.PwBD_UR_EWS.upperAge, 42);
  assert.equal(upsc.byCategory.PwBD_OBC.maxAttempts, 9);
  assert.equal(upsc.byCategory.PwBD_OBC.upperAge, 45);
  assert.equal(upsc.byCategory.PwBD_SC_ST.maxAttempts, null);
  assert.equal(upsc.byCategory.PwBD_SC_ST.upperAge, 47);
});

test('SBI PO 2026 and RBI Grade B policies match exact category rules', () => {
  const sbi = PRESEEDED_ATTEMPTS_POLICIES['sbi-po'];
  assert.equal(sbi.byCategory.General.maxAttempts, 6);
  assert.equal(sbi.byCategory.EWS.maxAttempts, 6);
  assert.equal(sbi.byCategory.OBC.maxAttempts, 9);
  assert.equal(sbi.byCategory.SC.maxAttempts, null);
  assert.match(sbi.whatCountsAsAttempt, /Mains/i);

  const rbi = PRESEEDED_ATTEMPTS_POLICIES['rbi-grade-b'];
  assert.equal(rbi.byCategory.General.maxAttempts, 6);
  assert.equal(rbi.byCategory.OBC.maxAttempts, null);
  assert.equal(rbi.byCategory.SC.maxAttempts, null);
  assert.match(rbi.whatCountsAsAttempt, /Phase-I/i);
});

test('Which Runs Out First calculates attempts-first vs age-first accurately', () => {
  const upsc = PRESEEDED_ATTEMPTS_POLICIES['upsc-cse'];

  // Age 21 General: 6 attempts finish at age 26, well before age 32
  const youngGen = calculatePersonalAttempts({
    policy: upsc,
    age: 21,
    category: 'General',
    usedAttempts: 0,
    examOrRoleName: 'UPSC CSE',
  });
  assert.equal(youngGen.isExhausted, false);
  assert.equal(youngGen.remainingAttempts, 6);
  assert.match(youngGen.compactBadgeText, /Your Attempts \(General\): 6 allowed/);
  assert.match(youngGen.whichRunsOutFirstText, /age 26.*before your age limit of 32/i);

  // Age 21 General with 2 used: 4 left
  const usedTwo = calculatePersonalAttempts({
    policy: upsc,
    age: 21,
    category: 'General',
    usedAttempts: 2,
    examOrRoleName: 'UPSC CSE',
  });
  assert.equal(usedTwo.remainingAttempts, 4);
  assert.equal(usedTwo.compactBadgeText, 'Your Attempts (General): 6 allowed (4 left)');

  // Age 30 General with 0 used: age limit 32 runs out before 6 attempts
  const olderGen = calculatePersonalAttempts({
    policy: upsc,
    age: 30,
    category: 'General',
    usedAttempts: 0,
    examOrRoleName: 'UPSC CSE',
  });
  assert.match(olderGen.whichRunsOutFirstText, /age limit of 32 runs out first/i);
});

test('Exhausted attempts or crossed age limit returns 0 attempts left with exhausted flag', () => {
  const upsc = PRESEEDED_ATTEMPTS_POLICIES['upsc-cse'];

  const crossedAge = calculatePersonalAttempts({
    policy: upsc,
    age: 34,
    category: 'General',
    usedAttempts: 1,
    examOrRoleName: 'UPSC CSE',
  });
  assert.equal(crossedAge.isExhausted, true);
  assert.equal(crossedAge.remainingAttempts, 0);
  assert.match(crossedAge.compactBadgeText, /0 attempts left.*Age limit/i);

  // Same age 34 as OBC is STILL eligible (upper age 35, 9 allowed)
  const obcAge34 = calculatePersonalAttempts({
    policy: upsc,
    age: 34,
    category: 'OBC',
    usedAttempts: 1,
    examOrRoleName: 'UPSC CSE',
  });
  assert.equal(obcAge34.isExhausted, false);
  assert.equal(obcAge34.remainingAttempts, 8);

  const usedAll = calculatePersonalAttempts({
    policy: upsc,
    age: 26,
    category: 'General',
    usedAttempts: 6,
    examOrRoleName: 'UPSC CSE',
  });
  assert.equal(usedAll.isExhausted, true);
  assert.equal(usedAll.remainingAttempts, 0);
  assert.match(usedAll.compactBadgeText, /0 attempts left/i);
});

test('No-fixed-limit exams (SSC CGL, IBPS PO, GATE) compute years remaining or unlimited accurately', () => {
  const cgl = PRESEEDED_ATTEMPTS_POLICIES['ssc-cgl'];
  const calc = calculatePersonalAttempts({
    policy: cgl,
    age: 21,
    category: 'General',
    usedAttempts: 0,
    examOrRoleName: 'SSC CGL',
  });
  assert.equal(calc.compactBadgeText, 'No fixed limit (11 yrs left before age 32)');

  const gate = PRESEEDED_ATTEMPTS_POLICIES.gate;
  const gateCalc = calculatePersonalAttempts({
    policy: gate,
    age: 40,
    category: 'General',
    usedAttempts: 5,
    examOrRoleName: 'GATE',
  });
  assert.equal(gateCalc.isExhausted, false);
  assert.equal(gateCalc.compactBadgeText, 'No fixed limit • No upper age limit');
});

test('Every exam in INITIAL_EXAMS and every career in ALL_CAREERS resolves a complete AttemptsPolicy', () => {
  for (const exam of INITIAL_EXAMS) {
    const policy = getAttemptsPolicyForExam(exam);
    assert.ok(policy.whatCountsAsAttempt.length > 5, `Missing attempt rule for ${exam.id}`);
    assert.ok(policy.byCategory.General);
    assert.ok(policy.byCategory.PwBD_SC_ST);
  }
  for (const career of ALL_CAREERS) {
    const linked = INITIAL_EXAMS.find((e) => e.id === career.primaryExamId);
    const policy = getAttemptsPolicyForCareer(career, linked);
    assert.ok(policy.whatCountsAsAttempt.length > 5, `Missing attempt rule for ${career.id}`);
  }
});

test('Category switch mascot tip announces updated UPSC OBC attempts cleanly', () => {
  const tip = buildCategorySwitchMascotTip(
    'UPSC CSE',
    'OBC',
    PRESEEDED_ATTEMPTS_POLICIES['upsc-cse'],
  );
  assert.match(tip, /Switched to OBC.*9 attempts for UPSC CSE/i);
});
