import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_EXAMS } from '../data/exams';
import {
  buildExamFlowchartTree,
  computeGrandTotalMarks,
  updateTreeMarksAndMeta,
} from './flowchartTree';

test('UPSC CSE notebook tree matches exact Prelims (2), Mains (9), and 2025 Grand Total spec', () => {
  const upsc = INITIAL_EXAMS.find((e) => e.id === 'upsc-cse');
  assert.ok(upsc, 'UPSC CSE exam must exist');

  const tree = buildExamFlowchartTree(upsc);
  assert.equal(tree.rootTitle, 'UPSC EXAM');
  assert.equal(tree.cycleYear, '2026');
  assert.equal(tree.stages.length, 2);

  // Prelims (2)
  const prelims = tree.stages[0];
  assert.equal(prelims.name, 'PRELIMS');
  assert.equal(prelims.paperCount, 2);
  assert.equal(prelims.columns?.length, 2);
  assert.equal(prelims.columns?.[0].title, 'Paper 1 (GS)');
  assert.deepEqual(prelims.columns?.[0].specs, [
    '100 Que',
    '200 Marks',
    '2 Hours',
    'MCQ Type',
    '-ve Marking',
  ]);
  assert.deepEqual(prelims.columns?.[0].subjects, [
    'Current Affairs',
    'History',
    'Geography',
    'Polity',
    'Economics',
    'General Science',
    'General Issues',
    'Social Development',
  ]);
  assert.equal(prelims.columns?.[1].title, 'Paper 2 (CSAT)');
  assert.deepEqual(prelims.columns?.[1].subjects, [
    'Comprehension',
    'Reasoning',
    'Mental Ability',
    'Numeracy (Class X level)',
  ]);

  // Mains (9) with 4 parallel branches
  const mains = tree.stages[1];
  assert.equal(mains.name, 'MAINS');
  assert.equal(mains.paperCount, 9);
  assert.equal(mains.branches?.length, 4);
  assert.deepEqual(
    mains.branches?.map((b) => `${b.title} (${b.paperCount})`),
    ['Essay (1)', 'Language (2)', 'GS (4)', 'Optional (2)'],
  );

  // GS (4) has Mains GS-1..GS-4
  const gsBranch = mains.branches?.[2];
  assert.deepEqual(
    gsBranch?.subGroups?.map((g) => g.title),
    ['Mains GS-1', 'Mains GS-2', 'Mains GS-3', 'Mains GS-4'],
  );

  // Interview + Grand Total = 2025
  assert.equal(tree.finalMilestone.primaryStageMarks, 1750);
  assert.equal(tree.finalMilestone.interviewMarks, 275);
  assert.equal(computeGrandTotalMarks(tree), 2025);
});

test('Admin Editor tree updates recompute Grand Total and subjects dynamically', () => {
  const upsc = INITIAL_EXAMS.find((e) => e.id === 'upsc-cse')!;
  const baseTree = buildExamFlowchartTree(upsc);

  const edited = updateTreeMarksAndMeta(baseTree, {
    cycleYear: '2027',
    primaryStageMarks: 1750,
    interviewMarks: 300,
    stagePaperCounts: { 'upsc-mains': 10 },
    firstColumnSubjects: ['Polity', 'Economy', 'Current Affairs'],
  });

  assert.equal(edited.cycleYear, '2027');
  assert.equal(edited.stages[1].paperCount, 10);
  assert.equal(computeGrandTotalMarks(edited), 2050);
  assert.deepEqual(edited.stages[0].columns?.[0].subjects, ['Polity', 'Economy', 'Current Affairs']);
});

test('Every exam in INITIAL_EXAMS produces a valid notebook tree without throwing', () => {
  for (const exam of INITIAL_EXAMS) {
    const tree = buildExamFlowchartTree(exam);
    assert.ok(tree.rootTitle.length > 0);
    assert.ok(tree.stages.length >= 1, `${exam.id} must have at least 1 tree stage`);
    assert.ok(computeGrandTotalMarks(tree) >= 0);
  }
});
