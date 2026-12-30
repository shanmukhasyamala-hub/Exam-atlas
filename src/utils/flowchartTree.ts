import type {
  ExamFlowchartTree,
  ExamRecord,
  NotebookMainsBranch,
  NotebookPaperColumn,
  NotebookStageBranch,
} from '../types/atlas';

export function computeGrandTotalMarks(tree: ExamFlowchartTree): number {
  const main = Number(tree.finalMilestone.primaryStageMarks) || 0;
  const interview = Number(tree.finalMilestone.interviewMarks) || 0;
  return main + interview;
}

function createUpscCseTree(exam: ExamRecord): ExamFlowchartTree {
  const prelimsStage = exam.flowchart[1];
  const mainsStage = exam.flowchart[2];
  const interviewStage = exam.flowchart[3];

  return {
    rootTitle: 'UPSC EXAM',
    cycleYear: '2026',
    stages: [
      {
        id: 'upsc-prelims',
        name: 'PRELIMS',
        paperCount: 2,
        subtitle: 'Objective Screening · Single Day · Negative Marking (-1/3rd)',
        layout: 'paper-columns',
        realityCheckIcon: 'alert',
        realityCheckTitle:
          prelimsStage?.realityCheckTitle ??
          'Reality Check: CSAT Eliminates Strong GS Candidates',
        realityCheckText:
          prelimsStage?.realityCheckText ??
          'Most people fail Prelims here because of Paper 2 CSAT, not GS. Only ~2% of appearing candidates clear Prelims and advance to Mains.',
        passRateNote:
          prelimsStage?.passRateNote ?? '~2.2% of appearing candidates advance to Mains',
        columns: [
          {
            id: 'upsc-paper-1-gs',
            title: 'Paper 1 (GS)',
            badge: 'Merit Cutoff',
            specs: ['100 Que', '200 Marks', '2 Hours', 'MCQ Type', '-ve Marking'],
            bracketTitle: 'Core Subjects',
            subjects: [
              'Current Affairs',
              'History',
              'Geography',
              'Polity',
              'Economics',
              'General Science',
              'General Issues',
              'Social Development',
            ],
            realityCheckTitle: 'Paper 1 (GS) Reality Check: Cutoff Hovering Near ~88–95/200',
            realityCheckText:
              'You do not need 150/200 — accurate elimination across Polity, Economy, and Environment beats guessing blindly under -1/3rd negative marking.',
            passRateNote: 'Only Paper 1 score determines Prelims merit cutoff',
          },
          {
            id: 'upsc-paper-2-csat',
            title: 'Paper 2 (CSAT)',
            badge: 'Qualifying 33%',
            specs: ['80 Que', '200 Marks', '2 Hours', 'MCQ Type', '-ve Marking'],
            bracketTitle: 'Aptitude Areas',
            subjects: [
              'Comprehension',
              'Reasoning',
              'Mental Ability',
              'Numeracy (Class X level)',
            ],
            realityCheckTitle: 'Paper 2 (CSAT) Reality Check: The Silent Eliminator',
            realityCheckText:
              'Most people fail Prelims here because of Paper 2 CSAT, not GS. Even with 115+ in GS, scoring under 66.67 (33%) in CSAT disqualifies your paper immediately.',
            passRateNote: 'Must score >= 66.67/200 (33%) to get Paper 1 evaluated',
          },
        ],
      },
      {
        id: 'upsc-mains',
        name: 'MAINS',
        paperCount: 9,
        subtitle: 'Descriptive Pen-and-Paper · 5 Days · 7 Merit + 2 Qualifying Papers',
        layout: 'parallel-branches',
        realityCheckIcon: 'clock',
        realityCheckTitle:
          mainsStage?.realityCheckTitle ??
          'Reality Check: Answer Completion Beats Perfection',
        realityCheckText:
          mainsStage?.realityCheckText ??
          'Mains is an endurance test — writing ~3,500–4,000 structured words in 3 hours across 5 days. Completing all 20 questions per paper outperforms writing 15 long answers.',
        passRateNote:
          mainsStage?.passRateNote ?? '~2,800–3,000 candidates shortlisted for Interview',
        branches: [
          {
            id: 'upsc-mains-essay',
            title: 'Essay',
            paperCount: 1,
            subtitle: '250 Marks · 2 Essays · 3 Hrs',
            badge: 'Merit',
            marks: 250,
            subGroupsLayout: 'stack',
            subGroups: [
              {
                id: 'upsc-essay-structure',
                title: 'Section A & B',
                subtitle: '1,000–1,200 words each',
                items: [
                  'Philosophical & Abstract Themes',
                  'Socio-Economic & Governance Essays',
                  'Structured Flow & Balanced Examples',
                ],
                realityCheckTitle: 'Essay Reality Check: Highest ROI per Hour',
                realityCheckText:
                  'A 140+ score in Essay gives a massive 35–40 mark jump over average scores without requiring extra syllabus memorization.',
              },
            ],
            realityCheckTitle: 'Essay (1) Reality Check: Clarity Beats Flowery Prose',
            realityCheckText:
              'Examiners reward clear thesis structure, multi-dimensional perspectives (social, ethical, economic, global), and neat transitions over heavy vocabulary.',
            passRateNote: '250 marks counted directly toward Mains Total (1,750)',
          },
          {
            id: 'upsc-mains-language',
            title: 'Language',
            paperCount: 2,
            subtitle: '300 Marks Each · 25% Pass',
            badge: 'Qualifying',
            marks: 0,
            subGroupsLayout: 'grid-2',
            subGroups: [
              {
                id: 'upsc-lang-english',
                title: 'English',
                subtitle: 'Paper B · 300 Marks',
                items: [
                  'Comprehension',
                  'Writing',
                  'Usage',
                  'Vocabulary',
                  'Short Essay',
                ],
                realityCheckTitle: 'English Qualifying Paper Reality Check',
                realityCheckText:
                  'Needs 75/300 (25%) to pass. Marks are not added to rank, but failing English stops UPSC from checking your GS and Optional papers.',
              },
              {
                id: 'upsc-lang-indian',
                title: 'Indian Language',
                subtitle: 'Paper A · 300 Marks',
                items: [
                  'Comprehension',
                  'Translation & Usage',
                  'Precis Writing',
                  'Vocabulary',
                  'Short Essay',
                ],
                realityCheckTitle: 'Indian Language Paper Reality Check',
                realityCheckText:
                  'Choose any 8th Schedule language (exempt for select North-East states). Practice 2 previous papers to avoid rusty grammar or slow handwriting.',
              },
            ],
            realityCheckTitle: 'Language (2) Reality Check: Qualifying Gatekeeper',
            realityCheckText:
              'Both English and Indian Language require 25% (75/300). Marks do not add to the 1,750 merit total, yet failing either disqualifies the entire attempt.',
            passRateNote: 'Qualifying only · 0 marks added to Grand Total',
          },
          {
            id: 'upsc-mains-gs',
            title: 'GS',
            paperCount: 4,
            subtitle: '250 Marks Each · 1,000 Total',
            badge: 'Merit',
            marks: 1000,
            subGroupsLayout: 'grid-4',
            subGroups: [
              {
                id: 'upsc-gs-1',
                title: 'Mains GS-1',
                subtitle: '250 Marks · 3 Hours',
                items: [
                  'Heritage',
                  'Modern History',
                  'World History',
                  'Indian Society',
                  'Geography',
                ],
                realityCheckTitle: 'Mains GS-1 Reality Check: Diagrams & Maps Save Time',
                realityCheckText:
                  'Quick 15-second India/world outline maps in Geography and crisp timeline anchors in Modern History push GS-1 answers past 105+.',
              },
              {
                id: 'upsc-gs-2',
                title: 'Mains GS-2',
                subtitle: '250 Marks · 3 Hours',
                items: [
                  'Constitution',
                  'Polity',
                  'Governance',
                  'Social Justice',
                  'IR',
                ],
                realityCheckTitle: 'Mains GS-2 Reality Check: Cite Articles & SC Judgments',
                realityCheckText:
                  'Answers anchored with exact Constitutional Articles, Parliamentary Committee reports, and recent Supreme Court cases score noticeably higher.',
              },
              {
                id: 'upsc-gs-3',
                title: 'Mains GS-3',
                subtitle: '250 Marks · 3 Hours',
                items: [
                  'Economy',
                  'Sci & Tech',
                  'Environment',
                  'Disaster Management',
                  'Security',
                ],
                realityCheckTitle: 'Mains GS-3 Reality Check: Data & Budget Facts Matter',
                realityCheckText:
                  'GS-3 is notoriously tight on scoring — quoting verified Economic Survey figures, RBI metrics, and concrete policy schemes prevents generic 80-mark stagnation.',
              },
              {
                id: 'upsc-gs-4',
                title: 'Mains GS-4',
                subtitle: '250 Marks · 3 Hours',
                items: [
                  'Ethics',
                  'Attitude',
                  'Aptitude',
                  'Emotional Intelligence',
                  'Civil Service Values',
                ],
                realityCheckTitle: 'Mains GS-4 Reality Check: Case Studies Decide 120+ Scores',
                realityCheckText:
                  'Half of GS-4 consists of 6 real-world administrative dilemmas. Practical stakeholder matrices and calm lawful reasoning beat textbook definitions.',
              },
            ],
            realityCheckTitle: 'GS (4) Reality Check: 1,000 Marks Across 2 Days',
            realityCheckText:
              'Four consecutive 3-hour papers over Saturday & Sunday test mental stamina as much as knowledge. Completing all 20 questions per paper is essential.',
            passRateNote: '4 × 250 = 1,000 marks toward Mains Total',
          },
          {
            id: 'upsc-mains-optional',
            title: 'Optional',
            paperCount: 2,
            subtitle: '250 Marks Each · 500 Total',
            badge: 'Merit',
            marks: 500,
            subGroupsLayout: 'grid-2',
            subGroups: [
              {
                id: 'upsc-opt-1',
                title: 'Paper 1',
                subtitle: '250 Marks · Theory & Foundations',
                items: [
                  'Core Discipline Concepts',
                  'Thinkers & Frameworks',
                  'Analytical Questions',
                ],
                realityCheckTitle: 'Optional Paper 1 Reality Check',
                realityCheckText:
                  'Pick an optional with genuine personal interest and stable syllabus overlap — Paper 1 rewards conceptual depth and standard scholars.',
              },
              {
                id: 'upsc-opt-2',
                title: 'Paper 2',
                subtitle: '250 Marks · Applied & Indian Context',
                items: [
                  'Indian Case Applications',
                  'Contemporary Issues',
                  'Cross-Linkages with Paper 1',
                ],
                realityCheckTitle: 'Optional Paper 2 Reality Check',
                realityCheckText:
                  'Linking Paper 1 theories to current Indian case studies separates 295+ rank-makers from 230-mark plateaus.',
              },
            ],
            realityCheckTitle: 'Optional (2) Reality Check: The Biggest Rank Differentiator',
            realityCheckText:
              'Two papers of 250 marks each (500 total) — strong Optional performance (290–315/500) is the single strongest predictor of breaking into Top 100.',
            passRateNote: '2 × 250 = 500 marks toward Mains Total',
          },
        ],
      },
    ],
    finalMilestone: {
      arrowLabel: 'After Mains → INTERVIEW',
      title: 'INTERVIEW (Personality Test)',
      subtitle: '30-min UPSC Board Panel · Dholpur House, New Delhi · 275 Marks',
      primaryStageLabel: 'Mains Total',
      primaryStageMarks: 1750,
      interviewLabel: 'Interview',
      interviewMarks: 275,
      grandTotalLabel: 'Grand Total',
      realityCheckTitle:
        interviewStage?.realityCheckTitle ??
        'Reality Check: DAF Honesty Over Encyclopedic Recall',
      realityCheckText:
        interviewStage?.realityCheckText ??
        'The board tests administrative composure, balanced judgment, and authenticity around your Detailed Application Form (home state, degree, hobbies).',
      passRateNote: 'Final merit = Mains (1,750) + Interview (275) = 2,025 marks',
    },
  };
}

function createSscCglTree(exam: ExamRecord): ExamFlowchartTree {
  return {
    rootTitle: 'SSC CGL',
    cycleYear: exam.examDate.slice(0, 4) || '2027',
    stages: [
      {
        id: 'cgl-tier1',
        name: 'TIER-I (CBT)',
        paperCount: 1,
        subtitle: 'Qualifying Screening · 100 Qs · 200 Marks · 60 Mins',
        layout: 'paper-columns',
        realityCheckIcon: 'clock',
        realityCheckTitle: exam.flowchart[1]?.realityCheckTitle ?? 'Reality Check: Speed Under 60 Minutes',
        realityCheckText:
          exam.flowchart[1]?.realityCheckText ??
          'Tier-I is strictly qualifying, yet General cutoffs climb past 145–155/200. Finishing 100 questions in 60 minutes requires zero time traps.',
        passRateNote: exam.flowchart[1]?.passRateNote ?? '~5–7% advance to Tier-II',
        columns: [
          {
            id: 'cgl-t1-p1',
            title: 'Objective Screening Paper',
            badge: 'Qualifying',
            specs: ['100 Que', '200 Marks', '1 Hour', 'CBT MCQ', '-0.50 Negative'],
            bracketTitle: '4 Equal Sections (25 Qs each)',
            subjects: [
              'General Intelligence & Reasoning',
              'General Awareness',
              'Quantitative Aptitude',
              'English Comprehension',
            ],
            realityCheckTitle: 'Tier-I Reality Check: Normalized Scores Decide Entry',
            realityCheckText:
              'Accuracy in Reasoning & English secures 90+ marks fast, freeing 28+ minutes for Quantitative Aptitude.',
          },
        ],
      },
      {
        id: 'cgl-tier2',
        name: 'TIER-II (MERIT)',
        paperCount: 3,
        subtitle: 'Single-Day Merit Session · 390 Merit Marks + Qualifying Computer & Typing',
        layout: 'parallel-branches',
        realityCheckIcon: 'alert',
        realityCheckTitle: exam.flowchart[2]?.realityCheckTitle ?? 'Reality Check: Computer Module Disqualifies Top Scorers',
        realityCheckText:
          exam.flowchart[2]?.realityCheckText ??
          'Every year, hundreds of 320+ merit scorers lose MEA/Income Tax posts because they miss the Computer Knowledge or DEST typing threshold.',
        passRateNote: exam.flowchart[2]?.passRateNote ?? 'Final rank depends 100% on Tier-II 390 marks',
        branches: [
          {
            id: 'cgl-sec1',
            title: 'Section I',
            paperCount: 2,
            subtitle: '180 Marks · 1 Hour',
            badge: 'Merit',
            marks: 180,
            subGroupsLayout: 'grid-2',
            subGroups: [
              {
                id: 'cgl-math',
                title: 'Mathematical Abilities',
                subtitle: '30 Qs · 90 Marks',
                items: ['Arithmetic', 'Algebra & Geometry', 'Trigonometry', 'Mensuration & Stats'],
                realityCheckTitle: 'Math Module Reality Check',
                realityCheckText: '3 marks per question with -1 negative marking; avoid blind guesses.',
              },
              {
                id: 'cgl-reas',
                title: 'Reasoning & GI',
                subtitle: '30 Qs · 90 Marks',
                items: ['Analytical Puzzles', 'Syllogism & Logic', 'Coding & Series', 'Non-Verbal'],
                realityCheckTitle: 'Reasoning Module Reality Check',
                realityCheckText: 'Shared 60-minute timer with Math — wrap Reasoning in <= 22 minutes.',
              },
            ],
            realityCheckTitle: 'Section I Reality Check: Shared 60-Minute Timer',
            realityCheckText: 'Section I locks automatically after 60 minutes before Section II begins.',
          },
          {
            id: 'cgl-sec2',
            title: 'Section II',
            paperCount: 2,
            subtitle: '210 Marks · 1 Hour',
            badge: 'Merit',
            marks: 210,
            subGroupsLayout: 'grid-2',
            subGroups: [
              {
                id: 'cgl-eng',
                title: 'English Language',
                subtitle: '45 Qs · 135 Marks',
                items: ['Reading Comprehension', 'Cloze & Para Jumbles', 'Grammar & Voice', 'Vocabulary'],
                realityCheckTitle: 'English Weightage Reality Check',
                realityCheckText: 'Highest single-subject weightage (135/390 marks) in the entire CGL merit list.',
              },
              {
                id: 'cgl-ga',
                title: 'General Awareness',
                subtitle: '25 Qs · 75 Marks',
                items: ['Polity & History', 'Economy & Static GK', 'Science', 'Current Affairs'],
                realityCheckTitle: 'General Awareness Reality Check',
                realityCheckText: 'Decides tie-breakers between 4600 GP (Inspector/ASO) and 2400 GP posts.',
              },
            ],
            realityCheckTitle: 'Section II Reality Check: English Carries 35% of Total Merit',
            realityCheckText: 'High accuracy in the 45 English questions creates an unbeatable cushion.',
          },
          {
            id: 'cgl-sec3',
            title: 'Skill Gate',
            paperCount: 2,
            subtitle: 'Qualifying Mandatory',
            badge: 'Qualifying',
            marks: 0,
            subGroupsLayout: 'stack',
            subGroups: [
              {
                id: 'cgl-comp-dest',
                title: 'Computer + DEST Typing',
                subtitle: '20 Qs (60 Marks) + 2,000 Key Depressions',
                items: ['MS Office & Networking', 'Cyber Security Basics', '15-Min DEST Typing Test'],
                realityCheckTitle: 'Skill Gate Reality Check',
                realityCheckText: 'Higher Computer Proficiency cutoff applies to CSS/MEA ASO & Inspector posts.',
              },
            ],
            realityCheckTitle: 'Skill Gate Reality Check: Mandatory Pass',
            realityCheckText: 'Failing Computer Knowledge or DEST cancels eligibility regardless of Tier-II score.',
          },
        ],
      },
    ],
    finalMilestone: {
      arrowLabel: 'After Tier-II → POST PREFERENCE & DV',
      title: 'NO INTERVIEW (Direct Merit Allocation)',
      subtitle: 'Online Post Preference + Department Document Verification',
      primaryStageLabel: 'Tier-II Merit',
      primaryStageMarks: 390,
      interviewLabel: 'Interview',
      interviewMarks: 0,
      grandTotalLabel: 'Grand Total',
      realityCheckTitle: 'No Interview Advantage',
      realityCheckText:
        'All Group B & C SSC CGL posts have zero interview marks — final rank is 100% objective from Tier-II (390 marks).',
      passRateNote: 'Final merit = Tier-II (390) + Interview (0) = 390 marks',
    },
  };
}

function createIbpsPoTree(exam: ExamRecord): ExamFlowchartTree {
  return {
    rootTitle: 'IBPS PO',
    cycleYear: exam.examDate.slice(0, 4) || '2027',
    stages: [
      {
        id: 'ibps-prelims',
        name: 'PRELIMS',
        paperCount: 1,
        subtitle: 'Sectional-Timed CBT · 100 Qs · 100 Marks · 60 Mins',
        layout: 'paper-columns',
        realityCheckIcon: 'clock',
        realityCheckTitle: exam.flowchart[1]?.realityCheckTitle ?? 'Reality Check: 20-Min Sectional Locks',
        realityCheckText:
          exam.flowchart[1]?.realityCheckText ??
          'You cannot carry leftover minutes from English into Quant or Puzzles. Both sectional and overall cutoffs must be cleared.',
        passRateNote: exam.flowchart[1]?.passRateNote ?? '~10x vacancies shortlisted for Mains',
        columns: [
          {
            id: 'ibps-p1',
            title: 'Prelims CBT (3 Sections)',
            badge: 'Qualifying',
            specs: ['100 Que', '100 Marks', '60 Mins (20×3)', 'MCQ Type', '-0.25 Negative'],
            bracketTitle: 'Sectional Cutoffs',
            subjects: [
              'English Language (30 Qs)',
              'Quantitative Aptitude (35 Qs)',
              'Reasoning Ability (35 Qs)',
            ],
            realityCheckTitle: 'Prelims Reality Check: Puzzle Selection Matters',
            realityCheckText: 'Skipping one trap seating arrangement saves 6 minutes and secures 8+ clean marks.',
          },
        ],
      },
      {
        id: 'ibps-mains',
        name: 'MAINS',
        paperCount: 2,
        subtitle: 'Objective (200 Marks) + Descriptive (25 Marks) · 80% Final Weightage',
        layout: 'paper-columns',
        realityCheckIcon: 'alert',
        realityCheckTitle: exam.flowchart[2]?.realityCheckTitle ?? 'Reality Check: Mains Score Drives 80% of Rank',
        realityCheckText:
          exam.flowchart[2]?.realityCheckText ??
          'Scoring 15–20 marks above Mains cutoff practically guarantees final bank allotment even with an average interview.',
        passRateNote: exam.flowchart[2]?.passRateNote ?? '80:20 Mains-to-Interview final ratio',
        columns: [
          {
            id: 'ibps-mains-obj',
            title: 'Objective Paper',
            badge: '200 Marks',
            specs: ['155 Que', '200 Marks', '3 Hours', 'Sectional Timer', '-0.25 Negative'],
            bracketTitle: '4 Core Modules',
            subjects: [
              'Reasoning & Computer Aptitude',
              'General / Economy / Banking Awareness',
              'English Language',
              'Data Analysis & Interpretation',
            ],
            realityCheckTitle: 'Mains Objective Reality Check',
            realityCheckText: 'Banking & RBI circular awareness (last 6 months) delivers high marks in 35 minutes.',
          },
          {
            id: 'ibps-mains-desc',
            title: 'Descriptive Paper',
            badge: '25 Marks',
            specs: ['2 Que', '25 Marks', '30 Mins', 'Typed Online', 'Mandatory Cutoff'],
            bracketTitle: 'Writing Tasks',
            subjects: ['Formal Letter Writing', 'Socio-Economic / Banking Essay'],
            realityCheckTitle: 'Descriptive Typing Reality Check',
            realityCheckText: 'Typed immediately after 3 hours of Objective CBT — respect word limits and clean formatting.',
          },
        ],
      },
    ],
    finalMilestone: {
      arrowLabel: 'After Mains → INTERVIEW (80:20)',
      title: 'INTERVIEW (PSB Panel)',
      subtitle: '100 Marks (Min 40% Gen / 35% Reserved) · Weighted 20% in Final Merit',
      primaryStageLabel: 'Mains Total',
      primaryStageMarks: 225,
      interviewLabel: 'Interview',
      interviewMarks: 100,
      grandTotalLabel: 'Combined Scale',
      realityCheckTitle: 'Interview Reality Check: Banking Basics + Composure',
      realityCheckText:
        'Panels focus on RBI tools (Repo/CRR/SLR), NPA basics, your graduation subject, and calm customer-facing attitude.',
      passRateNote: 'Normalized 80% Mains + 20% Interview decides final Public Sector Bank allocation',
    },
  };
}

function createRbiGradeBTree(exam: ExamRecord): ExamFlowchartTree {
  return {
    rootTitle: 'RBI GRADE B',
    cycleYear: exam.examDate.slice(0, 4) || '2027',
    stages: [
      {
        id: 'rbi-phase1',
        name: 'PHASE I',
        paperCount: 1,
        subtitle: 'Objective Screening · 200 Qs · 200 Marks · 120 Mins',
        layout: 'paper-columns',
        realityCheckIcon: 'alert',
        realityCheckTitle: exam.flowchart[1]?.realityCheckTitle ?? 'Reality Check: GA Is 40% of Phase I',
        realityCheckText:
          exam.flowchart[1]?.realityCheckText ??
          'General Awareness alone carries 80/200 marks in 25 minutes — RBI circulars, PIB schemes, and Union Budget decide selection.',
        passRateNote: '~1.5–2% advance from Phase I to Phase II',
        columns: [
          {
            id: 'rbi-p1-col',
            title: 'Phase I Objective CBT',
            badge: 'Qualifying',
            specs: ['200 Que', '200 Marks', '2 Hours', 'Sectional Cutoffs', '-0.25 Negative'],
            bracketTitle: '4 Modules',
            subjects: [
              'General Awareness (80 Marks)',
              'Reasoning (60 Marks)',
              'English Language (30 Marks)',
              'Quantitative Aptitude (30 Marks)',
            ],
            realityCheckTitle: 'Phase I Reality Check',
            realityCheckText: 'Quant is famously tough; focus on clearing its sectional cutoff cleanly rather than chasing 30/30.',
          },
        ],
      },
      {
        id: 'rbi-phase2',
        name: 'PHASE II (MAINS)',
        paperCount: 3,
        subtitle: '50% Objective + 50% Typed Descriptive · 300 Merit Marks',
        layout: 'parallel-branches',
        realityCheckIcon: 'clock',
        realityCheckTitle: exam.flowchart[2]?.realityCheckTitle ?? 'Reality Check: Typed Descriptive Speed',
        realityCheckText:
          exam.flowchart[2]?.realityCheckText ??
          'You type 400–600 word structured answers on exam-center keyboards in ESI, Finance & Management, and English.',
        passRateNote: 'Phase II (300) + Interview (75) = 375 Final Merit',
        branches: [
          {
            id: 'rbi-esi',
            title: 'ESI',
            paperCount: 1,
            subtitle: '100 Marks · 120 Mins',
            badge: 'Merit',
            marks: 100,
            subGroupsLayout: 'stack',
            subGroups: [
              {
                id: 'rbi-esi-sub',
                title: 'Economic & Social Issues',
                items: ['Growth & Development', 'Monetary & Fiscal Policy', 'Poverty & Social Schemes', 'Balance of Payments'],
                realityCheckTitle: 'ESI Reality Check',
                realityCheckText: 'RBI reports and Economic Survey data anchor top descriptive answers.',
              },
            ],
            realityCheckTitle: 'ESI Reality Check',
            realityCheckText: '50 marks objective + 50 marks typed descriptive.',
          },
          {
            id: 'rbi-eng',
            title: 'English',
            paperCount: 1,
            subtitle: '100 Marks · 90 Mins',
            badge: 'Merit',
            marks: 100,
            subGroupsLayout: 'stack',
            subGroups: [
              {
                id: 'rbi-eng-sub',
                title: 'Descriptive Writing',
                items: ['Essay Writing', 'Precis Writing', 'Reading Comprehension'],
                realityCheckTitle: 'English Paper Reality Check',
                realityCheckText: 'Purely typed — structured paragraphs and clean grammar easily yield 65+ marks.',
              },
            ],
            realityCheckTitle: 'English Reality Check',
            realityCheckText: 'Often the highest-scoring paper in Phase II for clear writers.',
          },
          {
            id: 'rbi-fm',
            title: 'Finance & Mgmt',
            paperCount: 1,
            subtitle: '100 Marks · 120 Mins',
            badge: 'Merit',
            marks: 100,
            subGroupsLayout: 'stack',
            subGroups: [
              {
                id: 'rbi-fm-sub',
                title: 'F&M Core Areas',
                items: ['Financial Markets & Risk', 'Banking Regulation', 'Organizational Behavior', 'Corporate Governance & Ethics'],
                realityCheckTitle: 'F&M Reality Check',
                realityCheckText: 'Management is static and high-scoring — master core leadership & motivation models.',
              },
            ],
            realityCheckTitle: 'Finance & Management Reality Check',
            realityCheckText: '50 marks objective + 50 marks typed descriptive.',
          },
        ],
      },
    ],
    finalMilestone: {
      arrowLabel: 'After Phase II → INTERVIEW',
      title: 'INTERVIEW (RBI Central Board)',
      subtitle: '75 Marks · Bio-Data, Macroeconomics & Monetary Policy Discussion',
      primaryStageLabel: 'Phase II Total',
      primaryStageMarks: 300,
      interviewLabel: 'Interview',
      interviewMarks: 75,
      grandTotalLabel: 'Grand Total',
      realityCheckTitle: 'RBI Interview Reality Check',
      realityCheckText:
        'Psychometric test precedes the panel. Deep honesty on your graduation/work background and current inflation/RBI policy shines.',
      passRateNote: 'Final merit = Phase II (300) + Interview (75) = 375 marks',
    },
  };
}

function deriveGenericExamTree(exam: ExamRecord): ExamFlowchartTree {
  const cycleYear = exam.examDate.slice(0, 4) || '2027';
  // Exclude pure "Apply & Register" step 1 if there are 3+ stages so the tree focuses on exam stages cleanly
  const examStages =
    exam.flowchart.length >= 3 && /apply|register/i.test(exam.flowchart[0].title)
      ? exam.flowchart.slice(1)
      : exam.flowchart;

  // Separate final interview/allocation stage from written stages
  const lastStage = examStages[examStages.length - 1];
  const hasInterviewOrFinal = examStages.length >= 2;
  const writtenStages = hasInterviewOrFinal ? examStages.slice(0, -1) : examStages;

  const notebookStages: NotebookStageBranch[] = writtenStages.slice(0, 2).map((st) => {
    const subPapers = st.subPapers && st.subPapers.length > 0 ? st.subPapers : [];
    const columns: NotebookPaperColumn[] =
      subPapers.length > 0
        ? subPapers.map((sp, i) => ({
            id: `${st.id}-col-${i}`,
            title: sp.title,
            badge: sp.badge,
            specs: sp.meta
              .split(/[·,]/)
              .map((s) => s.trim())
              .filter(Boolean)
              .slice(0, 5),
            bracketTitle: 'Key Focus',
            subjects: sp.details
              .split(/[,.;]/)
              .map((s) => s.trim())
              .filter((s) => s.length > 2)
              .slice(0, 6),
            realityCheckTitle: st.realityCheckTitle,
            realityCheckText: st.realityCheckText,
            passRateNote: st.passRateNote,
          }))
        : [
            {
              id: `${st.id}-col-0`,
              title: st.title,
              badge: st.durationOrWeight,
              specs: st.durationOrWeight
                .split(/[·,]/)
                .map((s) => s.trim())
                .filter(Boolean)
                .slice(0, 4),
              bracketTitle: 'Stage Focus',
              subjects: st.subtitle
                .split(/[·,+]/)
                .map((s) => s.trim())
                .filter(Boolean)
                .slice(0, 5),
              realityCheckTitle: st.realityCheckTitle,
              realityCheckText: st.realityCheckText,
              passRateNote: st.passRateNote,
            },
          ];

    return {
      id: st.id,
      name: st.title.replace(/^Step \d+:\s*/i, '').toUpperCase().slice(0, 26),
      paperCount: Math.max(1, subPapers.length),
      subtitle: st.subtitle,
      layout: 'paper-columns',
      columns,
      realityCheckIcon: st.realityCheckIcon,
      realityCheckTitle: st.realityCheckTitle,
      realityCheckText: st.realityCheckText,
      passRateNote: st.passRateNote,
    };
  });

  // Extract reasonable numeric marks from weight text if available
  const extractMarks = (txt: string, fallback: number): number => {
    const m = txt.match(/([\d,]+)\s*marks/i);
    if (!m) return fallback;
    const parsed = Number(m[1].replace(/,/g, ''));
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const writtenMarks = writtenStages.reduce(
    (sum, s) => sum + extractMarks(s.durationOrWeight, 0),
    0,
  );
  const interviewMarks = lastStage ? extractMarks(lastStage.durationOrWeight, 0) : 0;

  return {
    rootTitle: exam.shortName.toUpperCase(),
    cycleYear,
    stages: notebookStages,
    finalMilestone: {
      arrowLabel: `After Written → ${(lastStage?.title || 'FINAL SELECTION').toUpperCase()}`,
      title: lastStage?.title || 'Final Merit & Selection',
      subtitle: lastStage?.subtitle || 'Final document verification & rank allotment',
      primaryStageLabel: 'Written / Exam Total',
      primaryStageMarks: writtenMarks > 0 ? writtenMarks : 100,
      interviewLabel: /interview|ssb|personality/i.test(lastStage?.title ?? '')
        ? 'Interview / SSB'
        : 'Final Stage',
      interviewMarks,
      grandTotalLabel: 'Grand Total',
      realityCheckTitle:
        lastStage?.realityCheckTitle ?? 'Reality Check: Final Merit Cutoff',
      realityCheckText:
        lastStage?.realityCheckText ??
        'Final allocation combines normalized written score with document, medical, or interview qualification.',
      passRateNote: lastStage?.passRateNote,
    },
  };
}

/**
 * Returns the structured hierarchical notebook-tree for any exam,
 * respecting Admin Editor overrides (`exam.flowchartTree`) first.
 */
export function buildExamFlowchartTree(exam: ExamRecord): ExamFlowchartTree {
  if (exam.flowchartTree) {
    return exam.flowchartTree;
  }
  switch (exam.id) {
    case 'upsc-cse':
      return createUpscCseTree(exam);
    case 'ssc-cgl':
      return createSscCglTree(exam);
    case 'ibps-po':
      return createIbpsPoTree(exam);
    case 'rbi-grade-b':
      return createRbiGradeBTree(exam);
    default:
      return deriveGenericExamTree(exam);
  }
}

/**
 * Helper used by Admin Editor to update a specific subject list or marks cleanly
 * while keeping immutability intact.
 */
export function updateTreeMarksAndMeta(
  tree: ExamFlowchartTree,
  patch: {
    cycleYear?: string;
    primaryStageMarks?: number;
    interviewMarks?: number;
    stagePaperCounts?: Record<string, number>;
    firstColumnSubjects?: string[];
  },
): ExamFlowchartTree {
  return {
    ...tree,
    cycleYear: patch.cycleYear !== undefined ? patch.cycleYear : tree.cycleYear,
    stages: tree.stages.map((st, stageIdx) => {
      const nextPaperCount =
        patch.stagePaperCounts && patch.stagePaperCounts[st.id] !== undefined
          ? Math.max(1, patch.stagePaperCounts[st.id])
          : st.paperCount;

      if (stageIdx === 0 && patch.firstColumnSubjects && st.columns && st.columns.length > 0) {
        const nextCols = st.columns.map((col, ci) =>
          ci === 0 ? { ...col, subjects: patch.firstColumnSubjects! } : col,
        );
        return { ...st, paperCount: nextPaperCount, columns: nextCols };
      }

      return { ...st, paperCount: nextPaperCount };
    }),
    finalMilestone: {
      ...tree.finalMilestone,
      primaryStageMarks:
        patch.primaryStageMarks !== undefined
          ? Math.max(0, patch.primaryStageMarks)
          : tree.finalMilestone.primaryStageMarks,
      interviewMarks:
        patch.interviewMarks !== undefined
          ? Math.max(0, patch.interviewMarks)
          : tree.finalMilestone.interviewMarks,
    },
  };
}

export type { NotebookMainsBranch, NotebookPaperColumn, NotebookStageBranch };
