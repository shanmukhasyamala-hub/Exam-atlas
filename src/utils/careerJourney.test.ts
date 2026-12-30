import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_EXAMS } from '../data/exams';
import { ALL_CAREERS } from '../data/categories';
import { buildCareerJourneyBlueprint, resolveLinkedExam } from './careerJourney';

test('Chartered Accountant blueprint matches ICAI New Scheme Foundation + Direct Entry routes and clickable exam nodes', () => {
  const caCareer = ALL_CAREERS.find((c) => c.id === 'chartered-accountant');
  assert.ok(caCareer, 'Chartered Accountant career must exist');

  const bp = buildCareerJourneyBlueprint(caCareer, INITIAL_EXAMS);
  assert.equal(bp.routes.length, 2);
  assert.equal(bp.routes[0].startsAtStageId, 'ca-stage-1-foundation');
  assert.equal(bp.routes[1].startsAtStageId, 'ca-stage-2-intermediate');
  assert.equal(bp.stages.length, 5);

  // Stages 1, 2, and 4 must drill down to valid ExamRecords in INITIAL_EXAMS
  const clickableExamIds = bp.stages.filter((s) => s.examId).map((s) => s.examId);
  assert.deepEqual(clickableExamIds, ['ca-foundation', 'ca-intermediate', 'ca-final']);

  for (const examId of clickableExamIds) {
    const exam = INITIAL_EXAMS.find((e) => e.id === examId);
    assert.ok(exam, `Exam ${examId} must exist in INITIAL_EXAMS`);
    assert.ok(exam.flowchartTree, `Exam ${examId} must include a notebook flowchartTree`);
  }

  // Stage 3 must contain Articleship & SPOM parallel branches
  const practicalStage = bp.stages[2];
  assert.equal(practicalStage.parallelBranches?.length, 2);
  assert.ok(practicalStage.parallelBranches?.[0].title.includes('Articleship'));
  assert.ok(practicalStage.parallelBranches?.[1].title.includes('SPOM'));
});

test('CA Foundation exam contains exact 4 papers (2 Subjective + 2 Objective MCQ) and passing criteria', () => {
  const caFoundation = INITIAL_EXAMS.find((e) => e.id === 'ca-foundation');
  assert.ok(caFoundation);
  assert.equal(caFoundation.passingCriteria, '40% per paper & 50% aggregate');
  const columns = caFoundation.flowchartTree!.stages.flatMap((s) => s.columns ?? []);
  assert.equal(columns.length, 4);
  assert.deepEqual(
    columns.map((c) => c.title),
    [
      'Paper 1: Accounting',
      'Paper 2: Business Laws',
      'Paper 3: Quantitative Aptitude',
      'Paper 4: Business Economics',
    ],
  );
});

test('Every single career in ALL_CAREERS builds a valid Career-Journey Flowchart without throwing', () => {
  assert.ok(ALL_CAREERS.length >= 300);
  for (const career of ALL_CAREERS) {
    const bp = buildCareerJourneyBlueprint(career, INITIAL_EXAMS);
    assert.ok(bp.heading.length > 0, `Heading missing for ${career.id}`);
    assert.ok(bp.routes.length >= 1, `Routes missing for ${career.id}`);
    assert.ok(bp.stages.length >= 3, `Stages missing for ${career.id}`);
    for (const stage of bp.stages) {
      if (stage.examId) {
        const found = INITIAL_EXAMS.find((e) => e.id === stage.examId);
        assert.ok(found, `Broken examId ${stage.examId} on career ${career.id}`);
      }
    }
  }
});

test('Flagship careers (IAS, Bank PO, ISRO, Station Master, Civil Judge, MBBS) link to exact drill-down exams', () => {
  const expected: Record<string, string> = {
    ias: 'upsc-cse',
    'bank-po': 'ibps-po',
    'isro-scientist': 'isro-icrb',
    'station-master': 'rrb-ntpc',
    'civil-judge': 'clat-judiciary',
    'mbbs-doctor': 'neet-ug',
  };

  for (const [careerId, examId] of Object.entries(expected)) {
    const career = ALL_CAREERS.find((c) => c.id === careerId);
    assert.ok(career, `Career ${careerId} missing`);
    const bp = buildCareerJourneyBlueprint(career, INITIAL_EXAMS);
    assert.ok(
      bp.stages.some((s) => s.examId === examId),
      `Career ${careerId} journey should contain clickable exam node ${examId}`,
    );
    const resolved = resolveLinkedExam(career, INITIAL_EXAMS);
    assert.ok(resolved);
  }
});
