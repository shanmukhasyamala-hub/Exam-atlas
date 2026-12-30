import type { CareerCategory, CareerRole, SectorGroupId, SectorTier } from '../types/atlas';

export interface SectorGroupMeta {
  id: SectorGroupId;
  title: string;
  subtitle: string;
}

export const SECTOR_GROUPS: SectorGroupMeta[] = [
  {
    id: 'core-govt',
    title: 'Core Government & Public Service',
    subtitle: 'All-India civil services, staff selection, defence, law, railways, teaching & allied public cadres',
  },
  {
    id: 'finance-business',
    title: 'Finance, Business & Corporate',
    subtitle: 'Public banks, financial regulators, statutory accounting charters, insurance, MBA & corporate growth',
  },
  {
    id: 'tech-engineering',
    title: 'Tech, Engineering & Industrial',
    subtitle: 'Core PSU engineering, software/cloud, AI/ML, cybersecurity, semiconductors, EV & supply chain',
  },
  {
    id: 'science-health-creative',
    title: 'Science, Health & Creative',
    subtitle: 'Clinical medicine, nursing & allied health, national research labs, media, product & hospitality',
  },
];

/**
 * Tier 1 exams with complete verified Career-Journey Flowcharts, drill-down paper/syllabus trees,
 * category-wise attempts/age calculators, Day-in-the-Life snapshots, and official portal links.
 */
export const TIER1_VERIFIED_EXAM_IDS = new Set<string>([
  'upsc-cse',
  'state-psc',
  'ssc-cgl',
  'ssc-chsl',
  'sbi-po',
  'ibps-po',
  'rbi-grade-b',
  'sebi-grade-a',
  'ca-foundation',
  'ca-intermediate',
  'ca-final',
  'lic-aao',
  'cat-mba',
  'rrb-ntpc',
  'gate',
  'neet-ug',
  'clat-judiciary',
  'upsc-cds',
  'afcat',
  'ugc-net',
  'isro-icrb',
]);

export interface SectorDefinition {
  id: string;
  number: number;
  groupId: SectorGroupId;
  tier: SectorTier;
  name: string;
  shortName: string;
  subtitle: string;
  summary: string;
  primaryExams: string[];
  verifiedExamIds: string[];
  comingSoonExams: string[];
}

export const SECTOR_DEFINITIONS: SectorDefinition[] = [
  // ================= Core Government & Public Service (1–8) =================
  {
    id: 'civil-services',
    number: 1,
    groupId: 'core-govt',
    tier: 'tier1',
    name: 'Civil Services & Administration',
    shortName: 'Civil Services',
    subtitle: 'UPSC CSE, State PSC',
    summary:
      'All-India, Central Group A, and State Executive services governing districts, revenue, diplomacy, and public welfare.',
    primaryExams: ['UPSC CSE', 'State PSC'],
    verifiedExamIds: ['upsc-cse', 'state-psc'],
    comingSoonExams: ['UPSC EPFO EO/AO'],
  },
  {
    id: 'central-govt-ssc',
    number: 2,
    groupId: 'core-govt',
    tier: 'tier1',
    name: 'Central Govt & Staff Selection',
    shortName: 'Central Govt & SSC',
    subtitle: 'SSC CGL, CHSL, MTS, GD',
    summary:
      'Central ministries, income tax & GST inspectorates, CBI/ED sub-inspectors, secretariat assistants, and central clerical cadres.',
    primaryExams: ['SSC CGL', 'SSC CHSL', 'SSC MTS', 'SSC GD'],
    verifiedExamIds: ['ssc-cgl', 'ssc-chsl'],
    comingSoonExams: ['SSC MTS', 'SSC GD Constable', 'SSC Stenographer'],
  },
  {
    id: 'defence-forces',
    number: 3,
    groupId: 'core-govt',
    tier: 'tier1',
    name: 'Defence & Armed Forces',
    shortName: 'Defence Forces',
    subtitle: 'CDS, AFCAT, NDA, Agniveer',
    summary:
      'Commissioned officers across the Indian Army, Navy, Air Force, and Coast Guard through SSB interviews and academies.',
    primaryExams: ['UPSC CDS', 'AFCAT', 'NDA', 'Agniveer'],
    verifiedExamIds: ['upsc-cds', 'afcat'],
    comingSoonExams: ['UPSC NDA & NA', 'Agniveer (Army/Navy/IAF)', 'Indian Coast Guard'],
  },
  {
    id: 'police-intelligence',
    number: 4,
    groupId: 'core-govt',
    tier: 'tier2',
    name: 'Police, Paramilitary & Intelligence',
    shortName: 'Police & Intelligence',
    subtitle: 'CAPF, SI, Constable, IB',
    summary:
      'Central Armed Police Forces (CRPF, BSF, CISF, ITBP, SSB), Intelligence Bureau (IB ACIO), CPO Sub-Inspectors, and State Police.',
    primaryExams: ['UPSC CAPF (AC)', 'SSC CPO SI', 'IB ACIO', 'State Police Constable'],
    verifiedExamIds: [],
    comingSoonExams: ['UPSC CAPF (AC)', 'SSC CPO (SI)', 'IB ACIO Grade II', 'State Police SI & Constable'],
  },
  {
    id: 'railways-transport',
    number: 5,
    groupId: 'core-govt',
    tier: 'tier1',
    name: 'Railways & Metro Transport',
    shortName: 'Railways & Metro',
    subtitle: 'RRB NTPC, JE, ALP, RPF',
    summary:
      'Station operations, traffic control, locomotive engineering, metro rail corporations (DMRC/BMRCL), and railway protection.',
    primaryExams: ['RRB NTPC', 'RRB JE', 'RRB ALP', 'RPF'],
    verifiedExamIds: ['rrb-ntpc'],
    comingSoonExams: ['RRB JE', 'RRB ALP & Technician', 'RPF SI & Constable'],
  },
  {
    id: 'law-legal',
    number: 6,
    groupId: 'core-govt',
    tier: 'tier1',
    name: 'Law & Judiciary',
    shortName: 'Law & Judiciary',
    subtitle: 'CLAT, State Judicial Services, Corporate Law',
    summary:
      'National Law Universities (NLUs), Civil Judges (PCS-J), public prosecutors, Supreme/High Court litigation, and corporate law firms.',
    primaryExams: ['CLAT', 'State Judicial Services (PCS-J)', 'AIBE'],
    verifiedExamIds: ['clat-judiciary'],
    comingSoonExams: ['AILET (NLU Delhi)', 'CLAT PG (LLM)', 'AIBE (Bar Council)'],
  },
  {
    id: 'teaching-education',
    number: 7,
    groupId: 'core-govt',
    tier: 'tier1',
    name: 'Teaching & Higher Education',
    shortName: 'Teaching & Academia',
    subtitle: 'CTET, UGC NET, KVS/NVS, State TET',
    summary:
      'University assistant professors, JRF researchers, central schools (KVS/NVS/EMRS), and state government school teachers.',
    primaryExams: ['UGC NET / JRF', 'CTET', 'KVS / NVS', 'State TET'],
    verifiedExamIds: ['ugc-net'],
    comingSoonExams: ['CTET (CBSE)', 'KVS / NVS Recruitment', 'State TET & B.Ed Entrance'],
  },
  {
    id: 'agriculture-forestry',
    number: 8,
    groupId: 'core-govt',
    tier: 'tier2',
    name: 'Agriculture, Forestry & Allied Govt',
    shortName: 'Agriculture & Forestry',
    subtitle: 'IBPS AFO, State AO, IFS, Food Safety',
    summary:
      'Agricultural Field Officers, Indian Forest Service (IFoS), State Agriculture Officers, FSSAI Food Safety Officers, and ICAR scientists.',
    primaryExams: ['IBPS SO (AFO)', 'State Agriculture Officer', 'UPSC IFoS', 'FSSAI Food Safety'],
    verifiedExamIds: [],
    comingSoonExams: ['IBPS SO (AFO)', 'UPSC Indian Forest Service (IFoS)', 'FSSAI Food Safety Officer', 'State Agriculture Officer'],
  },

  // ================= Finance, Business & Corporate (9–16) =================
  {
    id: 'public-banking',
    number: 9,
    groupId: 'finance-business',
    tier: 'tier1',
    name: 'Public Sector & Retail Banking',
    shortName: 'Public & Retail Banking',
    subtitle: 'IBPS/SBI PO & Clerk, RRB PO',
    summary:
      'Probationary Officers, Branch Managers, Specialist Officers, and Customer Service Associates across SBI, public sector, and regional rural banks.',
    primaryExams: ['SBI PO', 'IBPS PO', 'SBI / IBPS Clerk', 'IBPS RRB PO'],
    verifiedExamIds: ['sbi-po', 'ibps-po'],
    comingSoonExams: ['SBI Clerk (Junior Associate)', 'IBPS Clerk', 'IBPS RRB PO & Office Assistant'],
  },
  {
    id: 'regulatory-banking',
    number: 10,
    groupId: 'finance-business',
    tier: 'tier1',
    name: 'Regulatory & Central Banking',
    shortName: 'Regulatory Banking',
    subtitle: 'RBI Grade B, SEBI, NABARD, SIDBI',
    summary:
      'India’s premier financial regulators governing monetary policy, capital markets, rural development finance, and MSME banking.',
    primaryExams: ['RBI Grade B', 'SEBI Grade A', 'NABARD Grade A', 'SIDBI Grade A'],
    verifiedExamIds: ['rbi-grade-b', 'sebi-grade-a'],
    comingSoonExams: ['NABARD Grade A & B', 'SIDBI Grade A', 'RBI Assistant', 'IFSCA Grade A'],
  },
  {
    id: 'accounting-tax',
    number: 11,
    groupId: 'finance-business',
    tier: 'tier1',
    name: 'Accounting, Audit & Taxation',
    shortName: 'Accounting & Tax',
    subtitle: 'CA, CMA, CS, Tax/Audit Roles',
    summary:
      'Statutory chartered qualifications (ICAI CA, ICMAI CMA, ICSI CS), Big 4 audit, corporate tax advisory, and CAG government audit.',
    primaryExams: ['ICAI CA', 'ICMAI CMA', 'ICSI CS', 'SSC CGL (Audit)'],
    verifiedExamIds: ['ca-foundation', 'ca-intermediate', 'ca-final'],
    comingSoonExams: ['ICMAI CMA (Foundation/Inter/Final)', 'ICSI Company Secretary (CS)', 'US CPA / US CMA'],
  },
  {
    id: 'insurance-risk',
    number: 12,
    groupId: 'finance-business',
    tier: 'tier1',
    name: 'Insurance & Risk Management',
    shortName: 'Insurance & Risk',
    subtitle: 'LIC AAO/ADO, NIACL, Actuary',
    summary:
      'Public sector life & general insurance officers, underwriting specialists, claims assessors, and Institute of Actuaries of India fellows.',
    primaryExams: ['LIC AAO', 'LIC ADO', 'NIACL AO', 'IAI ACET (Actuary)'],
    verifiedExamIds: ['lic-aao'],
    comingSoonExams: ['NIACL AO / Assistant', 'LIC ADO', 'IAI ACET (Actuarial Science)', 'UIIC / OICL AO'],
  },
  {
    id: 'fintech-analytics',
    number: 13,
    groupId: 'finance-business',
    tier: 'tier2',
    name: 'FinTech & Financial Analytics',
    shortName: 'FinTech & Analytics',
    subtitle: 'Credit, Risk, Investment Banking, Wealth',
    summary:
      'Credit underwriting, market risk modeling, investment banking, wealth advisory, UPI/payments tech, and global CFA/FRM credentials.',
    primaryExams: ['CFA Levels I–III', 'GARP FRM', 'NISM Series', 'CFP India'],
    verifiedExamIds: [],
    comingSoonExams: ['CFA Program (Levels I–III)', 'GARP FRM (Part I & II)', 'NISM Research & Investment Adviser', 'CFP India'],
  },
  {
    id: 'mba-management',
    number: 14,
    groupId: 'finance-business',
    tier: 'tier1',
    name: 'MBA, Management & Consulting',
    shortName: 'MBA & Consulting',
    subtitle: 'CAT, XAT, SNAP, GMAT, Strategy/Ops',
    summary:
      'IIMs & premier B-schools leading into management consulting, corporate strategy, brand leadership, general management, and operations.',
    primaryExams: ['CAT', 'XAT', 'SNAP', 'GMAT'],
    verifiedExamIds: ['cat-mba'],
    comingSoonExams: ['XAT (XLRI)', 'SNAP (Symbiosis)', 'GMAT Focus Edition', 'NMAT / CMAT'],
  },
  {
    id: 'sales-retail-bd',
    number: 15,
    groupId: 'finance-business',
    tier: 'tier2',
    name: 'Sales, Retail & Business Development',
    shortName: 'Sales & Retail BD',
    subtitle: 'FMCG, SaaS, Real Estate, B2B',
    summary:
      'Area sales leadership in FMCG, B2B SaaS account executives, enterprise partnerships, retail merchandising, and real estate advisory.',
    primaryExams: ['Direct Industry Hiring', 'CAT / CMAT (Sales Track)', 'RERA / Channel Certs'],
    verifiedExamIds: [],
    comingSoonExams: ['FMCG Territory & Area Sales Track', 'B2B SaaS Account Executive Roadmap', 'Retail Operations & Merchandising'],
  },
  {
    id: 'ecommerce-startups',
    number: 16,
    groupId: 'finance-business',
    tier: 'tier2',
    name: 'E-commerce, Quick Commerce & Tech Startups',
    shortName: 'E-commerce & Startups',
    subtitle: 'Operations, Growth, Supply',
    summary:
      'Category management, dark-store & city operations, founder’s office generalist tracks, marketplace growth, and D2C brand scaling.',
    primaryExams: ['Direct Case & Portfolio Hiring', 'PM / Ops Case Rounds'],
    verifiedExamIds: [],
    comingSoonExams: ['Category & Growth Ops Roadmap', 'Quick-Commerce City Ops Track', 'Founder’s Office & Chief of Staff Path'],
  },

  // ================= Tech, Engineering & Industrial (17–25) =================
  {
    id: 'ai-ml-data',
    number: 17,
    groupId: 'tech-engineering',
    tier: 'tier2',
    name: 'AI, Machine Learning & Data Science',
    shortName: 'AI, ML & Data Science',
    subtitle: 'AI/ML Eng, Data Analytics, BI',
    summary:
      'Applied machine learning, LLM engineering, MLOps, statistical data science, business intelligence, and IIT/IISc GATE DA pathways.',
    primaryExams: ['GATE DA (Data Science & AI)', 'Technical ML Coding Rounds'],
    verifiedExamIds: [],
    comingSoonExams: ['GATE DA (Data Science & AI)', 'Applied ML & LLM Engineer Track', 'Data Analytics & BI Roadmap'],
  },
  {
    id: 'software-cloud-gcc',
    number: 18,
    groupId: 'tech-engineering',
    tier: 'tier2',
    name: 'Software Development, Cloud & GCCs',
    shortName: 'Software & Cloud GCCs',
    subtitle: 'Full-Stack, DevOps, Global Capability Centres',
    summary:
      'Product software engineering, distributed backends, cloud architecture, DevOps/SRE, and India’s rapidly expanding Global Capability Centres.',
    primaryExams: ['DSA & System Design Rounds', 'AWS / GCP / CKA Certs', 'GATE CS'],
    verifiedExamIds: [],
    comingSoonExams: ['Product SDE & GCC Hiring Roadmap', 'Cloud & DevOps (AWS/Azure/CKA)', 'NIMCET (MCA at NITs)'],
  },
  {
    id: 'cybersecurity-infosec',
    number: 19,
    groupId: 'tech-engineering',
    tier: 'tier2',
    name: 'Cybersecurity & Information Security',
    shortName: 'Cybersecurity',
    subtitle: 'SOC, Ethical Hacking, Cloud Security',
    summary:
      'Security Operations Centres (SOC), red-team penetration testing, cloud security engineering, CERT-In / NTRO roles, and CISSP/OSCP tracks.',
    primaryExams: ['CompTIA Security+ / CEH', 'OSCP', 'CISSP / CISA', 'CERT-In / NTRO'],
    verifiedExamIds: [],
    comingSoonExams: ['SOC Analyst & Incident Response', 'OSCP / Ethical Hacking Track', 'CISSP & Cloud Security Roadmap'],
  },
  {
    id: 'core-engineering-psu',
    number: 20,
    groupId: 'tech-engineering',
    tier: 'tier1',
    name: 'Core Engineering, PSUs & Infrastructure',
    shortName: 'Core Eng & PSUs',
    subtitle: 'GATE, ESE, Civil/Mech/Elec, Construction',
    summary:
      'Maharatna PSU Executive Trainees (ONGC, NTPC, IOCL, BHEL, GAIL), UPSC Engineering Services (IES), State PWD/Irrigation AEE, and SSC JE.',
    primaryExams: ['GATE', 'UPSC ESE (IES)', 'SSC JE', 'State AE/JE'],
    verifiedExamIds: ['gate'],
    comingSoonExams: ['UPSC ESE (IES)', 'SSC JE (Civil/Mech/Elec)', 'State PWD / Irrigation AEE'],
  },
  {
    id: 'electronics-vlsi',
    number: 21,
    groupId: 'tech-engineering',
    tier: 'tier2',
    name: 'Electronics, Semiconductors & VLSI',
    shortName: 'Semiconductors & VLSI',
    subtitle: 'Embedded, IoT, Chip Design',
    summary:
      'RTL chip design, physical verification, semiconductor fabrication & ATMP plants, embedded firmware, and industrial IoT hardware.',
    primaryExams: ['GATE EC / EE', 'VLSI Technical Interviews', 'NIELIT'],
    verifiedExamIds: [],
    comingSoonExams: ['VLSI RTL & Verification Track', 'Embedded Systems & Firmware Roadmap', 'Semiconductor Fab & Process Engineering'],
  },
  {
    id: 'automobile-ev',
    number: 22,
    groupId: 'tech-engineering',
    tier: 'tier2',
    name: 'Automobile & Electric Vehicles (EV)',
    shortName: 'Auto & EV',
    subtitle: 'Automotive Eng, EV Charging & Service',
    summary:
      'EV powertrains, battery management systems (BMS), charging infrastructure, automotive R&D, and motor vehicle inspector cadres.',
    primaryExams: ['GATE ME / EE', 'RTO Motor Vehicle Inspector (MVI)', 'OEM GET Exams'],
    verifiedExamIds: [],
    comingSoonExams: ['EV Powertrain & BMS Engineering', 'State RTO Motor Vehicle Inspector (MVI)', 'Automotive OEM GET Roadmap'],
  },
  {
    id: 'manufacturing-ops',
    number: 23,
    groupId: 'tech-engineering',
    tier: 'tier2',
    name: 'Manufacturing & Industrial Operations',
    shortName: 'Manufacturing & Ops',
    subtitle: 'Production, Quality, Supply Chain',
    summary:
      'Plant production engineering, Six Sigma quality assurance, industrial automation, safety officers, and factory operations leadership.',
    primaryExams: ['GATE PI / ME', 'Six Sigma Black Belt', 'Factory Safety Exams'],
    verifiedExamIds: [],
    comingSoonExams: ['Production & Plant Operations Track', 'Quality Assurance & Six Sigma Roadmap', 'Industrial Safety & HSE Officer'],
  },
  {
    id: 'renewable-green-tech',
    number: 24,
    groupId: 'tech-engineering',
    tier: 'tier2',
    name: 'Renewable Energy & Green Tech',
    shortName: 'Renewable & Green Tech',
    subtitle: 'Solar, Wind, Battery Storage, ESG',
    summary:
      'Utility-scale solar & wind engineering, green hydrogen, grid-scale battery storage, BEE Energy Auditors, and corporate ESG/climate strategy.',
    primaryExams: ['BEE Energy Auditor Exam', 'GATE EE / ES', 'ESG / Climate Certs'],
    verifiedExamIds: [],
    comingSoonExams: ['BEE Certified Energy Manager / Auditor', 'Solar & Wind Utility Project Track', 'Carbon Accounting & ESG Analyst'],
  },
  {
    id: 'logistics-supply-chain',
    number: 25,
    groupId: 'tech-engineering',
    tier: 'tier2',
    name: 'Logistics, Warehousing & Supply Chain',
    shortName: 'Logistics & Supply Chain',
    subtitle: 'WMS/ERP, Fleet, Aviation/Merchant Navy',
    summary:
      'Port & maritime operations, Merchant Navy (IMU CET), DGCA aviation & AAI ATC, ERP/WMS logistics, and national freight corridors.',
    primaryExams: ['IMU CET (Merchant Navy)', 'AAI ATC', 'APICS CSCP', 'DGCA CPL'],
    verifiedExamIds: [],
    comingSoonExams: ['IMU CET (Merchant Navy)', 'AAI Junior Executive (ATC)', 'DGCA Commercial Pilot (CPL)', 'APICS CSCP Supply Chain'],
  },

  // ================= Science, Health & Creative (26–30) =================
  {
    id: 'medical-healthcare',
    number: 26,
    groupId: 'science-health-creative',
    tier: 'tier1',
    name: 'Medical & Clinical Healthcare',
    shortName: 'Medical & Clinical',
    subtitle: 'NEET UG/PG, MBBS, Dental, Pharma',
    summary:
      'MBBS physicians, MD/MS specialists, dental surgeons (BDS/MDS), UPSC Combined Medical Services (CMS), and clinical pharmacy.',
    primaryExams: ['NEET UG', 'NEET PG / INI-CET', 'UPSC CMS', 'GPAT'],
    verifiedExamIds: ['neet-ug'],
    comingSoonExams: ['NEET PG / INI-CET', 'UPSC CMS (Combined Medical Services)', 'GPAT (M.Pharm) & Drug Inspector'],
  },
  {
    id: 'nursing-allied-health',
    number: 27,
    groupId: 'science-health-creative',
    tier: 'tier2',
    name: 'Nursing & Allied Health Sciences',
    shortName: 'Nursing & Allied Health',
    subtitle: 'B.Sc Nursing, Physio, Lab/Radiology Tech',
    summary:
      'AIIMS Nursing Officers (NORCET), military nursing, physiotherapists, clinical lab technologists, radiographers, and hospital operations.',
    primaryExams: ['AIIMS NORCET', 'Military Nursing Service (MNS)', 'State Paramedical / B.Sc Nursing'],
    verifiedExamIds: [],
    comingSoonExams: ['AIIMS NORCET (Nursing Officer)', 'Military Nursing Service (MNS)', 'Physiotherapy & Paramedical CETs'],
  },
  {
    id: 'space-research',
    number: 28,
    groupId: 'science-health-creative',
    tier: 'tier1',
    name: 'Space, Research & Scientific Labs',
    shortName: 'Space & Research Labs',
    subtitle: 'ISRO, DRDO, BARC, Biotech, CSIR NET',
    summary:
      'National scientists and engineers at ISRO, DRDO, BARC, CSIR labs, IISc/TIFR research fellowships, and biotechnology R&D.',
    primaryExams: ['ISRO ICRB', 'BARC OCES/DGFS', 'CSIR NET', 'DRDO CEPTAM'],
    verifiedExamIds: ['isro-icrb'],
    comingSoonExams: ['BARC OCES / DGFS', 'CSIR UGC NET (Life/Physical Sciences)', 'DRDO Scientist B / CEPTAM', 'IIT JAM / TIFR GS'],
  },
  {
    id: 'digital-marketing-media',
    number: 29,
    groupId: 'science-health-creative',
    tier: 'tier2',
    name: 'Digital Marketing, Media & Content',
    shortName: 'Marketing & Media',
    subtitle: 'SEO, Performance Marketing, Creator Economy',
    summary:
      'Performance marketing, organic SEO & growth, brand journalism, IIMC mass communication, PR strategy, and digital creator businesses.',
    primaryExams: ['CUET PG (IIMC / Mass Comm)', 'Portfolio & Performance Case Hiring'],
    verifiedExamIds: [],
    comingSoonExams: ['IIMC / CUET PG Mass Communication', 'Performance Marketing & SEO Track', 'Brand Strategy & Creator Economy'],
  },
  {
    id: 'ux-product-hospitality',
    number: 30,
    groupId: 'science-health-creative',
    tier: 'tier2',
    name: 'UI/UX, Product & Hospitality/Tourism',
    shortName: 'UX, Product & Hospitality',
    subtitle: 'Product Management, Design, Hotel Mgmt, Aviation',
    summary:
      'UI/UX interaction design (UCEED/CEED/NID), tech product management, NCHMCT luxury hotel management, and aviation hospitality.',
    primaryExams: ['CEED / UCEED (IIT Design)', 'NID DAT', 'NCHMCT JEE (Hotel Mgmt)'],
    verifiedExamIds: [],
    comingSoonExams: ['UCEED / CEED (IIT Design)', 'NID DAT & NIFT', 'NCHMCT JEE (IHM Hotel Management)', 'Product Management Case Track'],
  },
];

const GROUP_TITLE_MAP = new Map<SectorGroupId, string>(
  SECTOR_GROUPS.map((g) => [g.id, g.title]),
);

export const SECTOR_BY_ID = new Map<string, SectorDefinition>(
  SECTOR_DEFINITIONS.map((s) => [s.id, s]),
);

/**
 * Deterministically assigns any legacy CareerRole into its exact matching sector among the 30 sectors.
 */
export function resolveSectorIdForCareer(career: CareerRole): string {
  const id = career.id.toLowerCase();
  const title = career.title.toLowerCase();
  const examId = (career.primaryExamId ?? '').toLowerCase();
  const oldCat = career.categoryId.toLowerCase();

  // Protect specialized domains from generic fallback examIds (e.g. CMA/CS/CPA, Media, Manufacturing)
  if (
    oldCat === 'accounting-tax' ||
    title.includes('accountant') ||
    title.includes('company secretary') ||
    title.includes('cma') ||
    title.includes('cpa') ||
    title.includes('acca')
  ) {
    return 'accounting-tax';
  }
  if (oldCat === 'media-journalism') {
    return 'digital-marketing-media';
  }
  if (oldCat === 'manufacturing-trades') {
    if (title.includes('auto') || title.includes('ev') || title.includes('vehicle')) {
      return 'automobile-ev';
    }
    if (title.includes('solar') || title.includes('wind') || title.includes('green')) {
      return 'renewable-green-tech';
    }
    return 'manufacturing-ops';
  }

  // Direct exam-based routing for crisp Tier 1 accuracy
  if (examId === 'upsc-cse' || examId === 'state-psc') {
    if (title.includes('dsp') || title.includes('police')) return 'police-intelligence';
    return 'civil-services';
  }
  if (examId === 'ssc-cgl' || examId === 'ssc-chsl') {
    return 'central-govt-ssc';
  }
  if (examId === 'upsc-cds' || examId === 'afcat') return 'defence-forces';
  if (examId === 'rrb-ntpc') return 'railways-transport';
  if (examId === 'clat-judiciary') return 'law-legal';
  if (examId === 'ugc-net') return 'teaching-education';
  if (examId === 'sbi-po' || examId === 'ibps-po') {
    if (title.includes('agri') || title.includes('afo')) return 'agriculture-forestry';
    return 'public-banking';
  }
  if (examId === 'rbi-grade-b' || examId === 'sebi-grade-a') {
    if (
      title.includes('cfa') ||
      title.includes('frm') ||
      title.includes('cfp') ||
      title.includes('equity') ||
      title.includes('wealth') ||
      title.includes('risk') ||
      title.includes('financial')
    ) {
      return 'fintech-analytics';
    }
    return 'regulatory-banking';
  }
  if (examId === 'ca-foundation' || examId === 'ca-intermediate' || examId === 'ca-final') {
    return 'accounting-tax';
  }
  if (examId === 'lic-aao') return 'insurance-risk';
  if (examId === 'cat-mba') {
    if (title.includes('investment banker') || title.includes('wealth')) return 'fintech-analytics';
    if (title.includes('product manager')) return 'ux-product-hospitality';
    if (title.includes('sales') || title.includes('retail') || title.includes('business development')) {
      return 'sales-retail-bd';
    }
    if (title.includes('e-commerce') || title.includes('ecommerce') || title.includes('growth')) {
      return 'ecommerce-startups';
    }
    return 'mba-management';
  }
  if (examId === 'neet-ug') {
    if (
      title.includes('nurse') ||
      title.includes('nursing') ||
      title.includes('physio') ||
      title.includes('lab') ||
      title.includes('radiolog') ||
      title.includes('paramedic') ||
      title.includes('optometrist') ||
      title.includes('audiologist')
    ) {
      return 'nursing-allied-health';
    }
    return 'medical-healthcare';
  }
  if (examId === 'isro-icrb') {
    if (title.includes('embedded') || title.includes('vlsi')) return 'electronics-vlsi';
    return 'space-research';
  }

  // Keyword & legacy category mapping into exact 30 sectors
  if (oldCat === 'civil-services') return 'civil-services';
  if (oldCat === 'police-security') return 'police-intelligence';
  if (oldCat === 'defence-forces') return 'defence-forces';
  if (oldCat === 'railways-transport') {
    if (
      title.includes('pilot') ||
      title.includes('navy') ||
      title.includes('shipping') ||
      title.includes('logistics') ||
      title.includes('supply') ||
      title.includes('atc') ||
      title.includes('airport')
    ) {
      return 'logistics-supply-chain';
    }
    return 'railways-transport';
  }
  if (oldCat === 'law-legal') return 'law-legal';
  if (oldCat === 'teaching-education') return 'teaching-education';
  if (oldCat === 'agriculture-environment') {
    if (title.includes('solar') || title.includes('renewable') || title.includes('climate') || title.includes('esg')) {
      return 'renewable-green-tech';
    }
    return 'agriculture-forestry';
  }
  if (oldCat === 'accounting-tax') return 'accounting-tax';
  if (oldCat === 'insurance-risk') return 'insurance-risk';
  if (oldCat === 'banking-finance') {
    if (title.includes('rbi') || title.includes('sebi') || title.includes('nabard') || title.includes('sidbi') || title.includes('ifsca')) {
      return 'regulatory-banking';
    }
    if (title.includes('bank') || title.includes('clerk') || title.includes('po') || title.includes('treasury')) {
      return 'public-banking';
    }
    return 'fintech-analytics';
  }
  if (oldCat === 'govt-psu') {
    if (
      title.includes('engineer') ||
      title.includes('ongc') ||
      title.includes('ntpc') ||
      title.includes('bhel') ||
      title.includes('gail') ||
      title.includes('hpcl') ||
      title.includes('iocl')
    ) {
      return 'core-engineering-psu';
    }
    return 'central-govt-ssc';
  }
  if (oldCat === 'science-research') return 'space-research';
  if (oldCat === 'medical-healthcare') {
    if (
      title.includes('nurse') ||
      title.includes('nursing') ||
      title.includes('physio') ||
      title.includes('lab') ||
      title.includes('radiolog') ||
      title.includes('paramedic') ||
      title.includes('optometrist') ||
      title.includes('audiologist')
    ) {
      return 'nursing-allied-health';
    }
    return 'medical-healthcare';
  }
  if (oldCat === 'media-journalism') return 'digital-marketing-media';
  if (oldCat === 'creative-design' || oldCat === 'hospitality-aviation') {
    if (title.includes('pilot') || title.includes('atc') || title.includes('cargo')) {
      return 'logistics-supply-chain';
    }
    if (title.includes('seo') || title.includes('marketing') || title.includes('content') || title.includes('copywriter')) {
      return 'digital-marketing-media';
    }
    return 'ux-product-hospitality';
  }
  if (oldCat === 'business-sales') {
    if (title.includes('e-commerce') || title.includes('startup') || title.includes('founder') || title.includes('marketplace')) {
      return 'ecommerce-startups';
    }
    if (title.includes('supply') || title.includes('logistics') || title.includes('warehouse')) {
      return 'logistics-supply-chain';
    }
    if (title.includes('digital marketing') || title.includes('seo') || title.includes('social media')) {
      return 'digital-marketing-media';
    }
    return 'sales-retail-bd';
  }
  if (oldCat === 'mba-management') {
    if (title.includes('product manager')) return 'ux-product-hospitality';
    if (title.includes('supply') || title.includes('logistics')) return 'logistics-supply-chain';
    if (title.includes('sales') || title.includes('retail')) return 'sales-retail-bd';
    if (title.includes('startup') || title.includes('e-commerce')) return 'ecommerce-startups';
    return 'mba-management';
  }
  if (oldCat === 'manufacturing-trades') {
    if (title.includes('auto') || title.includes('ev') || title.includes('vehicle')) {
      return 'automobile-ev';
    }
    if (title.includes('solar') || title.includes('wind') || title.includes('green')) {
      return 'renewable-green-tech';
    }
    return 'manufacturing-ops';
  }

  // Engineering, Emerging, Professional Certifications granular routing
  if (title.includes('cyber') || title.includes('soc') || title.includes('hacker') || title.includes('cissp') || title.includes('cisa') || title.includes('forensics')) {
    return 'cybersecurity-infosec';
  }
  if (title.includes('ai ') || title.includes('machine learning') || title.includes('mlops') || title.includes('data') || title.includes('prompt') || id.includes('ml-engineer')) {
    return 'ai-ml-data';
  }
  if (title.includes('vlsi') || title.includes('semiconductor') || title.includes('embedded') || title.includes('iot') || title.includes('ece') || title.includes('chip')) {
    return 'electronics-vlsi';
  }
  if (title.includes('electric vehicle') || title.includes('ev ') || title.includes('automotive') || title.includes('powertrain')) {
    return 'automobile-ev';
  }
  if (title.includes('renewable') || title.includes('solar') || title.includes('climate') || title.includes('esg') || title.includes('carbon')) {
    return 'renewable-green-tech';
  }
  if (title.includes('supply chain') || title.includes('logistics') || title.includes('drone') || title.includes('cscp')) {
    return 'logistics-supply-chain';
  }
  if (title.includes('software') || title.includes('front-end') || title.includes('back-end') || title.includes('cloud') || title.includes('devops') || title.includes('mobile') || title.includes('qa') || title.includes('blockchain') || title.includes('ar / vr') || title.includes('low-code') || title.includes('database')) {
    return 'software-cloud-gcc';
  }
  if (title.includes('fintech') || title.includes('cfa') || title.includes('frm') || title.includes('cfp') || title.includes('valuer') || title.includes('insolvency') || title.includes('fraud') || title.includes('sebi')) {
    return 'fintech-analytics';
  }
  if (title.includes('six sigma') || title.includes('production') || title.includes('quality')) {
    return 'manufacturing-ops';
  }
  if (title.includes('spacetech') || title.includes('quantum') || title.includes('bioinformatics') || title.includes('aerospace')) {
    return 'space-research';
  }
  if (title.includes('pmp') || title.includes('scrum') || title.includes('patent')) {
    return 'mba-management';
  }

  return 'core-engineering-psu';
}

export function buildTieredSectorCategories(careers: CareerRole[]): CareerCategory[] {
  return SECTOR_DEFINITIONS.map((def) => ({
    id: def.id,
    number: def.number,
    groupId: def.groupId,
    groupTitle: GROUP_TITLE_MAP.get(def.groupId) ?? 'Core Sectors',
    tier: def.tier,
    name: def.name,
    shortName: def.shortName,
    subtitle: def.subtitle,
    summary: def.summary,
    primaryExams: def.primaryExams,
    verifiedExamIds: def.verifiedExamIds,
    comingSoonExams: def.comingSoonExams,
    roleCount: careers.filter((c) => c.categoryId === def.id).length,
  }));
}
