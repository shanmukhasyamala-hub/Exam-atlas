import type {
  CareerJourneyBlueprint,
  CareerRole,
  ExamRecord,
} from '../types/atlas';

function buildCharteredAccountantJourney(career: CareerRole): CareerJourneyBlueprint {
  return {
    careerId: career.id,
    heading: 'Chartered Accountant (CA) Career-Journey Flowchart',
    subtitle: 'ICAI New Scheme Roadmap · Choose your entry route and click any exam node to inspect its full paper tree',
    governingBody: 'Institute of Chartered Accountants of India (ICAI)',
    routes: [
      {
        id: 'foundation-route',
        label: 'Foundation Route (After Class 12)',
        badge: 'Class 12 Entry',
        requirement: 'Register after Class 10; appear after Class 12 with 4-month study period',
        startsAtStageId: 'ca-stage-1-foundation',
        estimatedDuration: '~4–4.5 yrs total',
      },
      {
        id: 'direct-entry-route',
        label: 'Direct Entry Route (Graduates: min 55% Commerce / 60% Non-Commerce)',
        badge: 'Skips Foundation',
        requirement: 'B.Com/Commerce graduate >= 55% or Non-Commerce graduate >= 60% (or Inter pass of CS/CMA)',
        startsAtStageId: 'ca-stage-2-intermediate',
        estimatedDuration: '~3–3.5 yrs total',
      },
    ],
    stages: [
      {
        id: 'ca-stage-1-foundation',
        stageNumber: 1,
        title: 'CA Foundation',
        subtitle: 'Entry Exam • 4 Papers • 4-month min study period • Held 3x/year: Jan, May/June, Sept',
        metaChips: ['4 Papers (400 Marks)', '4-Month Study Period', '3x/Year: Jan · May/Jun · Sept'],
        examId: 'ca-foundation',
        mascotTip: 'Papers 1 & 2 are subjective; 3 & 4 are MCQs!',
        realityCheckTitle: 'Stage 1 Reality Check: Aggregate 50% Rule',
        realityCheckText:
          'You need >= 40% in each of the 4 papers AND >= 50% (200/400) overall aggregate. Business Laws and Quantitative Aptitude cause most first-attempt misses.',
      },
      {
        id: 'ca-stage-2-intermediate',
        stageNumber: 2,
        title: 'CA Intermediate',
        subtitle: '6 Papers across Group 1 & Group 2 • 8-month min study period • Held 3x/year',
        metaChips: ['6 Papers (2 Groups)', '8-Month Study Period', '30% Case MCQ + 70% Desc'],
        examId: 'ca-intermediate',
        mascotTip: 'Clear BOTH groups + ICITSS before starting your 2-year Articleship!',
        realityCheckTitle: 'Stage 2 Reality Check: Both Groups Before Articleship',
        realityCheckText:
          'Under ICAI’s New Scheme, passing both Group 1 and Group 2 is mandatory before beginning Articleship. Direct Entry graduates connect directly here after 8 months of study.',
      },
      {
        id: 'ca-stage-3-practical',
        stageNumber: 3,
        title: 'ICITSS (Orientation & IT Training) + Practical Branch',
        subtitle: 'Mandatory 4-week ICITSS followed by 24 months of real-world practice & online modules',
        metaChips: ['4-Week ICITSS', '2-Year Mandatory Articleship', 'SPOM Sets A–D'],
        parallelBranches: [
          {
            id: 'ca-branch-articleship',
            title: 'Articleship / Internship (2 Years mandatory under a practising CA)',
            subtitle: 'Statutory Audit, Direct & Indirect Tax, Corporate Law, Financial Advisory',
            badge: '24 Months Practical',
            details: [
              'Hands-on audit & tax filings in Big 4, mid-size, or boutique CA firms',
              'Option to do Industrial Training (9–12 months) in final year at MNCs/Banks',
              'Followed by 6-month dedicated study gap before appearing for CA Final',
            ],
          },
          {
            id: 'ca-branch-spom',
            title: 'Self-Paced Online Modules (SPOM: Sets A, B, C, D)',
            subtitle: 'Flexible online proctored exams completed during Articleship',
            badge: 'Mandatory Pass >= 50%',
            details: [
              'Set A: Corporate & Economic Laws (Compulsory)',
              'Set B: Strategic Cost & Performance Management (Compulsory)',
              'Set C & Set D: Elective Specialist + Multidisciplinary Modules',
            ],
          },
        ],
        calloutNote:
          'Note: Many students begin CA Final preparation during the last 6 months of Articleship so they enter the 6-month post-articleship study window ready for mock tests.',
        realityCheckTitle: 'Stage 3 Reality Check: Choose Your Articleship Firm Deliberately',
        realityCheckText:
          'Big 4 firms offer specialized exposure (e.g., Statutory Audit or Transfer Pricing) and strong brand recall, while top mid-size firms give end-to-end tax, GST, and audit breadth.',
      },
      {
        id: 'ca-stage-4-final',
        stageNumber: 4,
        title: 'CA Final',
        subtitle: '6 Papers across 2 Groups incl. Open-Book IBS Paper • Held 2x/year: May & Nov',
        metaChips: ['6 Papers (2 Groups)', 'Open-Book Paper 6 (IBS)', 'Held May & Nov'],
        examId: 'ca-final',
        mascotTip: 'Paper 6 (IBS) is Open-Book — carry neatly tabbed indices!',
        realityCheckTitle: 'Stage 4 Reality Check: AICITSS + Open-Book Indexing',
        realityCheckText:
          'Complete Advanced ICITSS (MCS + Advanced IT) before Final exams. Paper 6 (IBS) integrates Ind AS, Audit, and Tax into 4-hour multidisciplinary case studies.',
      },
      {
        id: 'ca-stage-5-membership',
        stageNumber: 5,
        title: 'ICAI Membership & Qualified CA Designation',
        subtitle: '~4–4.5 yrs via Foundation · ~3–3.5 yrs via Direct Entry',
        metaChips: ['ACA Membership', 'Certificate of Practice (COP) Option', 'ICAI Campus Placements'],
        isFinalDesignation: true,
        realityCheckTitle: 'Outcome Reality Check: Practice vs. Corporate Career',
        realityCheckText:
          'Newly qualified CAs can join Big 4/MNC finance teams via ICAI Campus Placement (₹10–16 LPA typical; ₹20L+ for rankers) or register a Certificate of Practice for independent advisory.',
      },
    ],
  };
}

function buildIasJourney(career: CareerRole): CareerJourneyBlueprint {
  return {
    careerId: career.id,
    heading: `${career.title} Career-Journey Flowchart`,
    subtitle: 'UPSC Civil Services Roadmap · Click UPSC CSE to explore the full 11-paper Prelims, Mains & Interview tree',
    governingBody: 'Union Public Service Commission (UPSC) & DoPT',
    routes: [
      {
        id: 'ias-standard-grad',
        label: 'Graduate Entry Route (Any Bachelor’s Degree)',
        badge: 'Age 21–32 (Gen)',
        requirement: 'Any recognized undergraduate degree (final-year students may appear for Prelims)',
        startsAtStageId: 'ias-stage-1-grad',
        estimatedDuration: '~1.5–3 yrs prep + 1-yr exam cycle',
      },
      {
        id: 'ias-direct-exam',
        label: 'Already Graduated — Direct UPSC Cycle',
        badge: 'Start Exam Prep',
        requirement: 'Completed Bachelor’s degree; eligible to file OTR and appear in upcoming May Prelims',
        startsAtStageId: 'ias-stage-2-upsc',
        estimatedDuration: '~12-month UPSC exam cycle',
      },
    ],
    stages: [
      {
        id: 'ias-stage-1-grad',
        stageNumber: 1,
        title: 'Undergraduate Degree (Any Discipline)',
        subtitle: 'Arts, Science, Engineering, Commerce, or Medicine from any recognized university',
        metaChips: ['No % Cutoff', 'Optional Subject Foundation', 'Final-Year Eligible'],
        realityCheckTitle: 'Stage 1 Reality Check: Pick a Degree You Can Fall Back On',
        realityCheckText:
          'Because UPSC final selection is under 0.2%, treat your graduation degree as both an optional-subject anchor and a strong career backup.',
      },
      {
        id: 'ias-stage-2-upsc',
        stageNumber: 2,
        title: 'UPSC Civil Services Examination (Prelims + Mains + Interview)',
        subtitle: '3-Stage Annual Selection • 2 Prelims Papers → 9 Mains Papers → 275-Mark Personality Test',
        metaChips: ['Prelims (2)', 'Mains (9 · 1750 Marks)', 'Interview (275 Marks)'],
        examId: 'upsc-cse',
        mascotTip: 'Watch out for Prelims Paper 2 (CSAT) — 33% qualifying cutoff!',
        realityCheckTitle: 'Stage 2 Reality Check: One-Year Marathon Cycle',
        realityCheckText:
          'Prelims (May), Mains (Sept), and Interviews (Jan–Apr) span nearly 12 months. Missing any single stage resets the candidate back to Prelims.',
      },
      {
        id: 'ias-stage-3-lbsnaa',
        stageNumber: 3,
        title: 'LBSNAA Mussoorie Induction & District Training',
        subtitle: '2-Year Probation combining Foundation Course, Phase I, District Attachment & Phase II',
        metaChips: ['15-Week Foundation Course', '1-Year District Field Training', 'State Cadre Allocation'],
        parallelBranches: [
          {
            id: 'ias-branch-lbsnaa',
            title: 'LBSNAA Mussoorie Academic Phases',
            subtitle: 'Public Administration, Law, Policy & Bharat Darshan',
            badge: 'Paid Probation',
            details: [
              'Common Foundation Course across IAS, IPS, IFS & Group A services',
              'Bharat Darshan national exposure tour across rural & industrial India',
            ],
          },
          {
            id: 'ias-branch-district',
            title: 'District Field Training (Assistant Collector)',
            subtitle: 'Hands-on revenue, law & order, and district treasury postings',
            badge: '12 Months Field',
            details: [
              'Attached directly under an experienced District Magistrate (DM)',
              'Independent charge of Tehsil / Sub-Division before confirmation',
            ],
          },
        ],
        realityCheckTitle: 'Stage 3 Reality Check: Cadre Allocation Lasts a Career',
        realityCheckText:
          'Home-cadre allotment requires top ranks and zone-preference strategy; most officers spend 25+ years serving in their allotted state cadre.',
      },
      {
        id: 'ias-stage-4-final',
        stageNumber: 4,
        title: `${career.title} (SDM → DM → Secretary)`,
        subtitle: 'Pay Level 10 starting (~₹95k–₹1.15L/mo gross) + official residence & high public responsibility',
        metaChips: ['All India Service', 'District Magistrate Track', 'Central Deputation'],
        isFinalDesignation: true,
        realityCheckTitle: 'Outcome Reality Check: Impact with 24×7 Accountability',
        realityCheckText:
          'Unmatched civic impact during disasters, elections, and infrastructure delivery—balanced by frequent transfers and round-the-clock public scrutiny.',
      },
    ],
  };
}

function buildBankPoJourney(career: CareerRole): CareerJourneyBlueprint {
  return {
    careerId: career.id,
    heading: `${career.title} Career-Journey Flowchart`,
    subtitle: 'Public Sector Banking Officer Track · Click IBPS PO to open the complete Prelims, Mains & Interview paper tree',
    governingBody: 'IBPS / State Bank of India (SBI)',
    routes: [
      {
        id: 'bank-po-grad',
        label: 'Direct Graduate Officer Route (IBPS / SBI PO)',
        badge: 'Age 20–30 (Gen)',
        requirement: 'Any recognized Bachelor’s degree; strong speed in Quant, Reasoning & English',
        startsAtStageId: 'bank-stage-1-exam',
        estimatedDuration: '~6–10 months to joining',
      },
    ],
    stages: [
      {
        id: 'bank-stage-1-exam',
        stageNumber: 1,
        title: 'IBPS PO / SBI PO Examination',
        subtitle: 'Prelims (60-Min Speed CBT) → Mains (Objective + Descriptive Essay/Letter) → Interview',
        metaChips: ['Prelims (100 Qs)', 'Mains (225 Marks)', 'Interview (100 Marks · 80:20)'],
        examId: 'ibps-po',
        mascotTip: 'Prelims is sectional-timed (20 min each); Mains carries 80% final weight!',
        realityCheckTitle: 'Stage 1 Reality Check: Fast Hiring Cycle',
        realityCheckText:
          'Unlike 12–18 month UPSC/SSC cycles, IBPS/SBI PO moves from Prelims in October to final bank allotment by April 1.',
      },
      {
        id: 'bank-stage-2-probation',
        stageNumber: 2,
        title: '2-Year Officer Probation & Branch Rotation',
        subtitle: 'Induction at Bank Staff College + hands-on Credit, Operations, Forex & Rural Branch stints',
        metaChips: ['Scale I Officer', 'Rural / Semi-Urban Posting', 'JAIIB & CAIIB Increments'],
        parallelBranches: [
          {
            id: 'bank-branch-rotations',
            title: 'Branch & Credit Desk Rotations',
            subtitle: 'SME loan appraisals, KYC compliance, and customer operations',
            details: [
              'Mandatory rural/semi-urban branch exposure early in career',
              'Learn core banking software (Finacle/BaNCS) and NPA recovery basics',
            ],
          },
          {
            id: 'bank-branch-certs',
            title: 'JAIIB & CAIIB Certifications (IIBF)',
            subtitle: 'Salary increments + faster Scale II promotion eligibility',
            badge: 'High ROI',
            details: [
              'Clearing JAIIB & CAIIB adds immediate pay increments',
              'Builds technical foundation for Treasury, Credit, or Risk verticals',
            ],
          },
        ],
        realityCheckTitle: 'Stage 2 Reality Check: Target Pressure vs. Job Stability',
        realityCheckText:
          'Retail branch roles include cross-selling targets and late evenings during audit/March closings; moving to Regional Office or Credit desks improves predictability.',
      },
      {
        id: 'bank-stage-3-final',
        stageNumber: 3,
        title: 'Confirmed Probationary Officer (Scale I → Branch Manager → AGM/GM)',
        subtitle: '₹72k–₹85k/mo starting gross + leased accommodation, medical & concessional staff loans',
        metaChips: ['Fast Scale II–IV Ladder', 'Leased Housing Allowance', 'PSU Stability'],
        isFinalDesignation: true,
        realityCheckTitle: 'Outcome Reality Check: Rapid Promotion Ladder',
        realityCheckText:
          'High-performing POs reach Scale II/III Branch Manager within 4–7 years, outpacing clerical and many Group B administrative pay ladders.',
      },
    ],
  };
}

function buildIsroScientistJourney(career: CareerRole): CareerJourneyBlueprint {
  return {
    careerId: career.id,
    heading: `${career.title} Career-Journey Flowchart`,
    subtitle: 'Department of Space Recruitment Track · Click ISRO ICRB or GATE to inspect full exam blueprints',
    governingBody: 'Indian Space Research Organisation (ISRO — ICRB)',
    routes: [
      {
        id: 'isro-icrb-route',
        label: 'ISRO ICRB Direct Exam Route (B.E./B.Tech >= 65% / 6.84 CGPA)',
        badge: 'Primary Route',
        requirement: 'B.E./B.Tech in Mechanical, ECE, CS, Electrical, or Aerospace with >= 65% aggregate',
        startsAtStageId: 'isro-stage-1-exam',
        estimatedDuration: '~6–9 months selection cycle',
      },
      {
        id: 'isro-gate-route',
        label: 'GATE Shortlist / M.Tech Research Route',
        badge: 'Alternative Track',
        requirement: 'High GATE score used for specialized ISRO/DRDO/IIST recruitment cycles',
        startsAtStageId: 'isro-stage-1-gate',
        estimatedDuration: '~8–12 months',
      },
    ],
    stages: [
      {
        id: 'isro-stage-1-exam',
        stageNumber: 1,
        title: 'ISRO ICRB Written Exam + Technical Panel Interview',
        subtitle: '80 Technical + 15 Aptitude Qs (50% Weight) → Senior Scientist Whiteboard Interview (50% Weight)',
        metaChips: ['120 Mins CBT/OMR', '50% Written + 50% Interview', 'No Calculator'],
        examId: 'isro-icrb',
        mascotTip: 'Prepare 4–5 core engineering subjects deeply for the whiteboard panel!',
        realityCheckTitle: 'Stage 1 Reality Check: 65% B.Tech Cutoff Is Non-Negotiable',
        realityCheckText:
          'ISRO enforces a strict 65% / 6.84 CGPA graduation bar with zero rounding up. In the interview, derivations from first principles decide final merit.',
      },
      {
        id: 'isro-stage-1-gate',
        stageNumber: 2,
        title: 'GATE Engineering Exam (Parallel / Backup PSU & M.Tech Pathway)',
        subtitle: '65 Questions • 100 Marks • Unlocks DRDO, BARC, IIT M.Tech & select ISRO cycles',
        metaChips: ['100 Marks · 3 Hours', 'Valid 3 Years', 'DRDO / BARC / PSUs'],
        examId: 'gate',
        mascotTip: 'ISRO and GATE syllabi overlap ~85% — prep once, unlock both!',
        realityCheckTitle: 'Stage 2 Reality Check: Strong Overlap With ICRB',
        realityCheckText:
          'Solving past 15 years of 1-mark GATE questions prepares you simultaneously for ISRO ICRB, BARC OCES, and DRDO Scientist B.',
      },
      {
        id: 'isro-stage-3-final',
        stageNumber: 3,
        title: 'Scientist / Engineer "SC" (VSSC · URSC · SAC · SDSC)',
        subtitle: 'Gazetted Group A (Pay Level 10, ~₹95k–₹1.1L/mo gross) + merit-based promotion without vacancy waiting',
        metaChips: ['Pay Level 10 Gazetted', 'Merit Promotions (SC → SD → SE)', 'National Space Missions'],
        isFinalDesignation: true,
        realityCheckTitle: 'Outcome Reality Check: Merit Promotions Without Vacancy Bottlenecks',
        realityCheckText:
          'ISRO uses flexible complementing merit reviews every 4–5 years, letting strong engineers advance purely on mission and R&D impact.',
      },
    ],
  };
}

function buildStationMasterJourney(career: CareerRole): CareerJourneyBlueprint {
  return {
    careerId: career.id,
    heading: `${career.title} Career-Journey Flowchart`,
    subtitle: 'Indian Railways Operations Track · Click RRB NTPC to inspect CBT-1, CBT-2 & CBAT Psycho Test details',
    governingBody: 'Railway Recruitment Boards (RRB — Ministry of Railways)',
    routes: [
      {
        id: 'rrb-grad-route',
        label: 'Graduate Entry Route (Level 6 Station Master)',
        badge: 'Graduate · Age 18–33',
        requirement: 'Any recognized Bachelor’s degree + strict A2 medical eyesight standard (6/9 without glasses)',
        startsAtStageId: 'rrb-stage-1-ntpc',
        estimatedDuration: '~10–14 months cycle',
      },
    ],
    stages: [
      {
        id: 'rrb-stage-1-ntpc',
        stageNumber: 1,
        title: 'RRB NTPC (CBT-1 → CBT-2 → CBAT Psycho Test)',
        subtitle: 'Screening CBT-1 → Merit CBT-2 (70% Weight) → 5-Battery CBAT Psycho Test (30% Weight)',
        metaChips: ['CBT-1 (100 Qs)', 'CBT-2 (120 Qs · 70%)', 'CBAT Psycho (30%)'],
        examId: 'rrb-ntpc',
        mascotTip: 'Station Master requires passing all 5 CBAT psycho batteries (T-score >= 42)!',
        realityCheckTitle: 'Stage 1 Reality Check: Check A2 Vision Before Applying',
        realityCheckText:
          'A2 railway medical demands 6/9 distant vision without glasses and strict color-vision clearance—candidates with spectacles are disqualified for Station Master.',
      },
      {
        id: 'rrb-stage-2-training',
        stageNumber: 2,
        title: 'Zonal Railway Training Institute (ZRTI) & Line Training',
        subtitle: 'Signaling rules, train-control panel operations, safety protocols & station attachment',
        metaChips: ['~3 Months ZRTI', 'Safety & Signaling Exams', 'Paid Stipend'],
        realityCheckTitle: 'Stage 2 Reality Check: Zero-Error Safety Culture',
        realityCheckText:
          'You control live track routing and train crossings—passing ZRTI operational safety tests is mandatory before taking independent station charge.',
      },
      {
        id: 'rrb-stage-3-final',
        stageNumber: 3,
        title: 'Station Master (Pay Level 6 → Station Superintendent → Traffic Inspector)',
        subtitle: '₹62k–₹78k/mo gross + Night Duty Allowance, Railway Quarters & Free Family Passes',
        metaChips: ['Pay Level 6', 'Railway Quarters + Travel Passes', 'Rotating 8-Hr Shifts'],
        isFinalDesignation: true,
        realityCheckTitle: 'Outcome Reality Check: Shift Roster + High Stability',
        realityCheckText:
          'Early postings are often at smaller junctions on rotating day/night shifts, paired with lifelong job security and railway family welfare benefits.',
      },
    ],
  };
}

function buildCivilJudgeJourney(career: CareerRole): CareerJourneyBlueprint {
  return {
    careerId: career.id,
    heading: `${career.title} Career-Journey Flowchart`,
    subtitle: 'State Judicial Services (PCS-J) Roadmap · Click CLAT / Judicial Services Exam to view paper-wise breakdown',
    governingBody: 'State Public Service Commissions & High Courts',
    routes: [
      {
        id: 'judge-5yr-route',
        label: 'After Class 12 (5-Year Integrated BA/BBA LLB via CLAT)',
        badge: 'Class 12 Entry',
        requirement: 'Clear CLAT / state law entrance -> 5-yr LLB -> State PCS-J Judicial Services Exam',
        startsAtStageId: 'judge-stage-1-llb',
        estimatedDuration: '~6–7 yrs total',
      },
      {
        id: 'judge-3yr-route',
        label: 'After Graduation (3-Year LLB → PCS-J)',
        badge: 'Graduate Entry',
        requirement: 'Any Bachelor’s degree -> 3-yr LLB + Bar Council enrollment -> State PCS-J',
        startsAtStageId: 'judge-stage-2-exam',
        estimatedDuration: '~4–5 yrs total',
      },
    ],
    stages: [
      {
        id: 'judge-stage-1-llb',
        stageNumber: 1,
        title: 'LLB Degree & Bar Council Registration',
        subtitle: '5-Year Integrated LLB (via CLAT) or 3-Year LLB from a BCI-recognized law college',
        metaChips: ['BCI Approved LLB', 'AIBE Certificate', 'Bare Act Foundations'],
        realityCheckTitle: 'Stage 1 Reality Check: Master Bare Acts Early',
        realityCheckText:
          'Judicial exams test statutory precision across BNSS/CrPC, BNS/IPC, BSA/Evidence, CPC, Constitution, and Contract Act—start Bare Act indexing during LLB.',
      },
      {
        id: 'judge-stage-2-exam',
        stageNumber: 2,
        title: 'State Judicial Services Examination (PCS-J / CLAT-Law Track)',
        subtitle: 'Prelims (MCQ) → Mains (Civil, Criminal, Language & Judgment Writing) → High Court Viva-Voce',
        metaChips: ['Prelims MCQ', 'Mains Judgment Writing', 'High Court Panel Viva'],
        examId: 'clat-judiciary',
        mascotTip: 'Judgment writing & local state land/rent laws decide PCS-J Mains!',
        realityCheckTitle: 'Stage 2 Reality Check: Local State Laws & Regional Language',
        realityCheckText:
          'Each state tests its own Tenancy/Revenue/Excise statutes plus translation in the regional language—choose 2–3 states with overlapping syllabi.',
      },
      {
        id: 'judge-stage-3-academy',
        stageNumber: 3,
        title: 'State Judicial Academy Induction Training (1 Year)',
        subtitle: 'Courtroom procedure, evidence appreciation, sentencing workshops & senior judge attachment',
        metaChips: ['12-Month Academy', 'Paid Probation', 'District Court Posting'],
        realityCheckTitle: 'Stage 3 Reality Check: Independent Bench From Year 1',
        realityCheckText:
          'Right after induction, you preside over your own courtroom adjudicating civil disputes and criminal trials with full judicial independence.',
      },
      {
        id: 'judge-stage-4-final',
        stageNumber: 4,
        title: 'Civil Judge (Junior Division) → CJM → District & Sessions Judge → High Court',
        subtitle: '₹1.1L–₹1.4L/mo starting gross (SNJPC revised scales) + official residence, vehicle & staff',
        metaChips: ['Constitutional Dignity', 'SNJPC Pay Scales', 'High Court Elevation Path'],
        isFinalDesignation: true,
        realityCheckTitle: 'Outcome Reality Check: Heavy Docket, Immense Respect',
        realityCheckText:
          'Daily dockets involve dozens of hearings and evening judgment dictation, balanced by deep constitutional prestige and lifelong security.',
      },
    ],
  };
}

function buildMbbsDoctorJourney(career: CareerRole): CareerJourneyBlueprint {
  return {
    careerId: career.id,
    heading: `${career.title} Career-Journey Flowchart`,
    subtitle: 'Medical Qualification & Clinical Practice Track · Click NEET-UG to inspect the full 720-mark Physics, Chemistry & Biology tree',
    governingBody: 'National Medical Commission (NMC) & NTA',
    routes: [
      {
        id: 'mbbs-neet-route',
        label: 'Class 12 PCB Route (NEET-UG → MBBS)',
        badge: 'Mandatory National Route',
        requirement: 'Class 12 with Physics, Chemistry & Biology (min 50% Gen / 40% reserved), age >= 17',
        startsAtStageId: 'mbbs-stage-1-neet',
        estimatedDuration: '5.5 yrs MBBS (+ 3 yrs MD/MS optional)',
      },
    ],
    stages: [
      {
        id: 'mbbs-stage-1-neet',
        stageNumber: 1,
        title: 'NEET-UG National Medical Entrance Exam',
        subtitle: '720 Marks • 180 Questions • Physics (45), Chemistry (45), Biology (90) • Single Pen-and-Paper Exam',
        metaChips: ['720 Marks', 'Biology = 50% Weight', 'NCERT Line-by-Line'],
        examId: 'neet-ug',
        mascotTip: 'Biology carries 360/720 marks — master NCERT word-for-word!',
        realityCheckTitle: 'Stage 1 Reality Check: 650+/720 Cutoff for Govt MBBS Seats',
        realityCheckText:
          'Government medical colleges charge ₹10k–₹1L/year whereas private MBBS seats often cost ₹75L–₹1.2Cr total—making top-percentile NEET scores life-changing.',
      },
      {
        id: 'mbbs-stage-2-degree',
        stageNumber: 2,
        title: '4.5 Years MBBS + 1-Year Compulsory Rotating Medical Internship (CRMI)',
        subtitle: 'Pre-clinical, Para-clinical & Hospital Ward Postings + NExT Licentiate Exit',
        metaChips: ['4.5 Yrs Academic', '1-Year Hospital Internship', 'NMC Registration'],
        parallelBranches: [
          {
            id: 'mbbs-branch-wards',
            title: 'Clinical Ward Postings & CRMI Internship',
            subtitle: 'Medicine, Surgery, Pediatrics, OBG, Emergency & Rural Health',
            badge: '12 Months Mandatory',
            details: [
              'Direct patient diagnosis, emergency room duties, and night calls',
              'Required for permanent NMC / State Medical Council registration',
            ],
          },
          {
            id: 'mbbs-branch-pg',
            title: 'NEET-PG / INI-CET Specialization Track (Optional)',
            subtitle: '3-Year MD / MS Residency for Specialist Consultants',
            badge: 'Most Graduates Pursue',
            details: [
              'Most Indian doctors pursue MD/MS (Internal Medicine, Surgery, Radiology, Pediatrics)',
              'Or join UPSC CMS / State Medical Officer cadres directly after MBBS',
            ],
          },
        ],
        realityCheckTitle: 'Stage 2 Reality Check: Long Runway Before Peak Earnings',
        realityCheckText:
          'Medicine requires patience—independent specialist income typically matures in your late 20s/early 30s, but offers lifetime demand and autonomy.',
      },
      {
        id: 'mbbs-stage-3-final',
        stageNumber: 3,
        title: 'Registered Medical Practitioner (MBBS Doctor / Medical Officer / Specialist)',
        subtitle: 'Govt Medical Officer (₹85k–₹1.3L/mo) · Specialist Consultant (₹1.8L–₹5L+/mo)',
        metaChips: ['NMC Registered Doctor', 'Govt CMS / Private Hospital', 'Independent Clinic Option'],
        isFinalDesignation: true,
        realityCheckTitle: 'Outcome Reality Check: Deep Meaning, Physically Demanding',
        realityCheckText:
          'Long ward rounds and on-call nights are real, paired with unmatched patient trust and career resilience across India and abroad.',
      },
    ],
  };
}

/**
 * Resolves the best matching ExamRecord for a given examId or CareerRole.
 */
export function resolveLinkedExam(
  career: CareerRole,
  exams: ExamRecord[],
): ExamRecord | undefined {
  if (career.id === 'chartered-accountant') {
    return exams.find((e) => e.id === 'ca-foundation') ?? exams[0];
  }
  if (career.primaryExamId) {
    const exact = exams.find((e) => e.id === career.primaryExamId);
    if (exact) return exact;
  }
  // Fuzzy fallback by competitive exam display names
  const joined = career.competitiveExams.join(' ').toLowerCase();
  const byName = exams.find(
    (e) =>
      joined.includes(e.shortName.toLowerCase()) ||
      joined.includes(e.id.replace('-', ' ')),
  );
  if (byName) return byName;

  // Category fallback
  return exams.find((e) => e.categoryIds.includes(career.categoryId));
}

/**
 * Builds an interactive Career-Journey Flowchart blueprint for ANY career in "Jobs to Exams".
 * Flagship careers get bespoke multi-route blueprints; all remaining 360+ roles inherit
 * an authentic structured roadmap with clickable drill-down into their linked exam's full flowchart.
 */
export function buildCareerJourneyBlueprint(
  career: CareerRole,
  exams: ExamRecord[],
): CareerJourneyBlueprint {
  if (career.id === 'chartered-accountant') {
    return buildCharteredAccountantJourney(career);
  }
  if (career.id === 'ias' || career.id === 'ips' || career.id === 'ifs' || career.id === 'irs') {
    return buildIasJourney(career);
  }
  if (career.id === 'bank-po') {
    return buildBankPoJourney(career);
  }
  if (career.id === 'isro-scientist') {
    return buildIsroScientistJourney(career);
  }
  if (career.id === 'station-master') {
    return buildStationMasterJourney(career);
  }
  if (career.id === 'civil-judge') {
    return buildCivilJudgeJourney(career);
  }
  if (career.id === 'mbbs-doctor') {
    return buildMbbsDoctorJourney(career);
  }

  const linkedExam = resolveLinkedExam(career, exams);
  const examName = linkedExam?.shortName ?? career.competitiveExams[0] ?? 'Qualifying Assessment';
  const isPrivateDirect = career.sector === 'Private' && !linkedExam;

  return {
    careerId: career.id,
    heading: `${career.title} Career-Journey Flowchart`,
    subtitle: linkedExam
      ? `End-to-end roadmap · Click ${linkedExam.shortName} below to drill into its complete exam flowchart & syllabus`
      : 'Step-by-step qualification, selection, and career progression map',
    governingBody: linkedExam?.conductingBody ?? career.categoryName,
    routes: [
      {
        id: 'primary-route',
        label: `Primary Pathway (${career.minQualification} Entry)`,
        badge: career.sector,
        requirement: `${career.minQualification} · Age ${career.ageLimitText}`,
        startsAtStageId: `${career.id}-stage-1-qual`,
        estimatedDuration: linkedExam ? `Exam cycle: ${linkedExam.frequency}` : 'Portfolio + Interview',
      },
      ...(linkedExam
        ? [
            {
              id: 'direct-exam-route',
              label: `Already Qualified — Direct ${linkedExam.shortName} Track`,
              badge: 'Jump to Exam',
              requirement: `Meet ${career.minQualification} eligibility and apply before ${linkedExam.registrationDeadline}`,
              startsAtStageId: `${career.id}-stage-2-exam`,
              estimatedDuration: '6–12 months selection cycle',
            },
          ]
        : []),
    ],
    stages: [
      {
        id: `${career.id}-stage-1-qual`,
        stageNumber: 1,
        title: `Eligibility & Core Foundation (${career.minQualification})`,
        subtitle: career.preferredQualification,
        metaChips: [
          `Min: ${career.minQualification}`,
          `Age: ${career.ageLimitText}`,
          ...career.requiredSkills.slice(0, 2),
        ],
        realityCheckTitle: 'Stage 1 Reality Check: Verify Qualification & Skills Early',
        realityCheckText: `Core skills that separate shortlisted candidates: ${career.requiredSkills.join(', ')}.`,
      },
      {
        id: `${career.id}-stage-2-exam`,
        stageNumber: 2,
        title: linkedExam
          ? `${linkedExam.shortName} — ${linkedExam.name}`
          : `${examName} & Selection Rounds`,
        subtitle: linkedExam
          ? `${linkedExam.frequency} · Fee: ${linkedExam.applicationFee}`
          : career.selectionProcess,
        metaChips: linkedExam
          ? [
              linkedExam.conductingBody.split('(')[0].trim(),
              `Reg Deadline: ${linkedExam.registrationDeadline}`,
              `${linkedExam.flowchart.length} Selection Stages`,
            ]
          : [career.sector, isPrivateDirect ? 'Portfolio + Interviews' : 'Competitive Selection'],
        examId: linkedExam?.id,
        mascotTip: linkedExam
          ? `Click to explore ${linkedExam.shortName}'s complete paper-by-paper flowchart!`
          : undefined,
        realityCheckTitle: linkedExam
          ? `${linkedExam.shortName} Reality Check`
          : 'Selection Process Reality Check',
        realityCheckText:
          linkedExam?.flowchart[1]?.realityCheckText ??
          linkedExam?.flowchart[0]?.realityCheckText ??
          career.selectionProcess,
      },
      {
        id: `${career.id}-stage-3-induction`,
        stageNumber: 3,
        title: 'Verification, Training & Onboarding',
        subtitle:
          career.certifications.length > 0 && career.certifications[0] !== 'None'
            ? `Induction & Credentials: ${career.certifications.join(', ')}`
            : `Selection Milestones: ${career.selectionProcess}`,
        metaChips: [
          career.sector,
          career.entranceExams[0] && career.entranceExams[0] !== 'None'
            ? career.entranceExams[0]
            : 'Document / Medical Verification',
        ],
        realityCheckTitle: 'Stage 3 Reality Check: Day-to-Day Work Environment',
        realityCheckText: career.workEnvironment,
      },
      {
        id: `${career.id}-stage-4-outcome`,
        stageNumber: 4,
        title: `${career.title} Designation & Progression`,
        subtitle: career.growthPromotions,
        metaChips: [career.salaryRange.split(';')[0].trim(), career.sector],
        isFinalDesignation: true,
        realityCheckTitle: 'Outcome Reality Check: Honest Day in the Life',
        realityCheckText: career.dayInTheLife,
      },
    ],
  };
}
