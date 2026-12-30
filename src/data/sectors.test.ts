import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_CAREERS, CAREER_CATEGORIES } from './categories';
import { INITIAL_EXAMS } from './exams';
import { SECTOR_DEFINITIONS, SECTOR_GROUPS, TIER1_VERIFIED_EXAM_IDS } from './sectors';

test('30 high-demand sectors are defined and grouped into the exact 4 sections (8 + 8 + 9 + 5)', () => {
  assert.equal(SECTOR_DEFINITIONS.length, 30);
  assert.equal(CAREER_CATEGORIES.length, 30);
  assert.equal(SECTOR_GROUPS.length, 4);

  const countsByGroup = new Map<string, number>();
  for (const sector of CAREER_CATEGORIES) {
    countsByGroup.set(sector.groupId, (countsByGroup.get(sector.groupId) ?? 0) + 1);
  }

  assert.equal(countsByGroup.get('core-govt'), 8);
  assert.equal(countsByGroup.get('finance-business'), 8);
  assert.equal(countsByGroup.get('tech-engineering'), 9);
  assert.equal(countsByGroup.get('science-health-creative'), 5);

  // Sequential numbering 1..30 with unique IDs
  const ids = new Set<string>();
  CAREER_CATEGORIES.forEach((cat, idx) => {
    assert.equal(cat.number, idx + 1);
    assert.equal(ids.has(cat.id), false, `Duplicate sector id: ${cat.id}`);
    ids.add(cat.id);
  });
});

test('every career in ALL_CAREERS maps to one of the 30 sectors with accurate role counts', () => {
  const sectorIds = new Set(CAREER_CATEGORIES.map((c) => c.id));
  for (const career of ALL_CAREERS) {
    assert.equal(
      sectorIds.has(career.categoryId),
      true,
      `Career "${career.id}" has invalid sector "${career.categoryId}"`,
    );
  }

  const totalCounted = CAREER_CATEGORIES.reduce((sum, c) => sum + c.roleCount, 0);
  assert.equal(totalCounted, ALL_CAREERS.length);
});

test('all flagship Tier 1 exams exist in INITIAL_EXAMS and are surfaced in Tier 1 sectors', () => {
  const examIds = new Set(INITIAL_EXAMS.map((e) => e.id));
  const flagshipRequired = [
    'upsc-cse',
    'state-psc',
    'ssc-cgl',
    'sbi-po',
    'ibps-po',
    'rbi-grade-b',
    'ca-foundation',
    'cat-mba',
    'rrb-ntpc',
    'gate',
    'neet-ug',
    'clat-judiciary',
    'upsc-cds',
    'afcat',
  ];

  const allVerifiedAcrossSectors = new Set<string>();
  for (const sector of CAREER_CATEGORIES) {
    if (sector.tier === 'tier1') {
      for (const examId of sector.verifiedExamIds) {
        allVerifiedAcrossSectors.add(examId);
      }
    }
  }

  for (const id of flagshipRequired) {
    assert.equal(examIds.has(id), true, `Missing flagship exam in INITIAL_EXAMS: ${id}`);
    assert.equal(TIER1_VERIFIED_EXAM_IDS.has(id), true, `Missing in TIER1_VERIFIED_EXAM_IDS: ${id}`);
    assert.equal(
      allVerifiedAcrossSectors.has(id),
      true,
      `Flagship exam "${id}" not linked to any Tier 1 sector`,
    );
  }
});

test('every Tier 2 sector honestly marks tier2 with requestable coming-soon exams and zero fake verifiedExamIds', () => {
  const tier2Sectors = CAREER_CATEGORIES.filter((c) => c.tier === 'tier2');
  assert.ok(tier2Sectors.length >= 10, 'Expected substantial Tier 2 honest Coming Soon sectors');

  for (const sector of tier2Sectors) {
    assert.equal(sector.verifiedExamIds.length, 0);
    assert.ok(
      sector.comingSoonExams.length > 0,
      `Tier 2 sector "${sector.id}" must list comingSoonExams`,
    );
  }
});
