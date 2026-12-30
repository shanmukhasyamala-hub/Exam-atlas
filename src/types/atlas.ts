export type QualificationLevel =
  | '10th Pass'
  | '12th Pass'
  | 'Diploma'
  | 'Graduate (Any)'
  | 'B.Tech / B.E.'
  | 'MBBS / Medical'
  | 'LLB / Law'
  | 'Postgraduate'
  | 'CA / CMA / CS';

export type AttemptCategoryKey =
  | 'General'
  | 'EWS'
  | 'OBC'
  | 'SC'
  | 'ST'
  | 'PwBD_UR_EWS'
  | 'PwBD_OBC'
  | 'PwBD_SC_ST';

export type ReservationCategory = AttemptCategoryKey;

export interface CategoryAttemptRule {
  /** null means Unlimited / No fixed cap (subject to age limit if any) */
  maxAttempts: number | null;
  /** null means No upper age limit */
  upperAge: number | null;
  /** Optional short clarification (e.g. "Unlimited when reserved", "Post-wise 27–32 yrs") */
  note?: string;
}

export interface AttemptsPolicy {
  type: 'capped' | 'age-only' | 'unlimited';
  whatCountsAsAttempt: string;
  /** Optional extra note such as exam frequency / cycle info */
  cycleNote?: string;
  byCategory: Record<AttemptCategoryKey, CategoryAttemptRule>;
}

export interface OfficialSyncChange {
  id: string;
  examId: string;
  examShortName: string;
  field:
    | 'registrationDeadline'
    | 'examDate'
    | 'applicationFee'
    | 'ageLimit'
    | 'attemptsPolicy'
    | 'syllabusOrPatternChanges'
    | 'officialWebsite';
  label: string;
  oldValue: string;
  newValue: string;
  summary: string;
  officialSourceUrl: string;
  noticeTitle: string;
  detectedAt: string; // YYYY-MM-DD
}

export interface ExamOfficialSyncRecord {
  examId: string;
  lastSyncedAt: string; // ISO timestamp
  lastVerifiedDate: string; // YYYY-MM-DD
  officialSourceUrl: string;
  noticeTitle?: string;
  syllabusOrPatternNote?: string;
  recentOfficialChanges: OfficialSyncChange[];
}

export type AcademicStream =
  | 'Any'
  | 'Engineering & CS'
  | 'Commerce & Finance'
  | 'Arts & Humanities'
  | 'Science (PCM)'
  | 'Science (PCB / Medical)'
  | 'Law'
  | 'Agriculture & Life Sciences';

export interface UserProfile {
  name: string;
  age: number;
  qualification: QualificationLevel;
  isFinalYear: boolean;
  category: ReservationCategory;
  stream: AcademicStream;
}

export type DecisionStatus = 'Considering' | 'Target 2027' | 'Ruled Out';

export type SectorType = 'Government' | 'PSU' | 'Private' | 'Govt / Private' | 'Govt / PSU';

export interface AppliedNote {
  itemId: string;
  itemType: 'career' | 'exam';
  itemTitle: string;
  hasApplied: boolean;
  applicationId: string;
  appliedDate: string;
  examCenter: string;
  notes: string;
  updatedAt: string;
}

export interface FlowchartSubPaper {
  title: string;
  meta: string;
  details: string;
  badge?: string;
}

export interface FlowchartStage {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  durationOrWeight: string;
  layout?: 'single' | 'side-by-side' | 'qualifying-merit';
  subPapers?: FlowchartSubPaper[];
  realityCheckIcon: 'alert' | 'filter' | 'clock' | 'target' | 'award' | 'file';
  realityCheckTitle: string;
  realityCheckText: string;
  passRateNote?: string;
}

export interface NotebookPaperColumn {
  id: string;
  title: string;
  badge?: string;
  specs: string[];
  bracketTitle?: string;
  subjects: string[];
  realityCheckTitle: string;
  realityCheckText: string;
  passRateNote?: string;
}

export interface NotebookSubGroup {
  id: string;
  title: string;
  subtitle?: string;
  items: string[];
  realityCheckTitle: string;
  realityCheckText: string;
}

export interface NotebookMainsBranch {
  id: string;
  title: string;
  paperCount: number;
  subtitle?: string;
  badge?: string;
  marks?: number;
  subGroupsLayout?: 'stack' | 'grid-2' | 'grid-4';
  subGroups?: NotebookSubGroup[];
  realityCheckTitle: string;
  realityCheckText: string;
  passRateNote?: string;
}

export interface NotebookStageBranch {
  id: string;
  name: string;
  paperCount: number;
  subtitle: string;
  layout: 'paper-columns' | 'parallel-branches';
  columns?: NotebookPaperColumn[];
  branches?: NotebookMainsBranch[];
  realityCheckIcon: 'alert' | 'filter' | 'clock' | 'target' | 'award' | 'file';
  realityCheckTitle: string;
  realityCheckText: string;
  passRateNote?: string;
}

export interface NotebookFinalMilestone {
  arrowLabel: string;
  title: string;
  subtitle: string;
  primaryStageLabel: string;
  primaryStageMarks: number;
  interviewLabel: string;
  interviewMarks: number;
  grandTotalLabel: string;
  realityCheckTitle: string;
  realityCheckText: string;
  passRateNote?: string;
}

export interface ExamFlowchartTree {
  rootTitle: string;
  cycleYear: string;
  stages: NotebookStageBranch[];
  finalMilestone: NotebookFinalMilestone;
}

export interface MascotFetchRequest {
  id: number;
  label: string;
  startRect: { left: number; top: number; width: number; height: number };
  destSelector?: string;
  destPoint?: { x: number; y: number };
  arrivalPose?: MascotPose;
  arrivalTip?: string;
  onArrive?: () => void;
}

export interface SampleQuestion {
  id: string;
  stageTag: string;
  question: string;
  options: string[];
  correctIndex: number;
  whyExplanation: string;
}

export interface ExamEligibilityRule {
  minAge: number;
  maxAge: number;
  obcRelaxation: number;
  scStRelaxation: number;
  minQualification: QualificationLevel;
  allowsFinalYear: boolean;
  requiredStreams?: AcademicStream[];
  qualificationNote: string;
}

export interface ExamRecord {
  id: string;
  shortName: string;
  name: string;
  conductingBody: string;
  categoryIds: string[];
  sector: SectorType;
  frequency: string;
  registrationDeadline: string; // YYYY-MM-DD
  examDate: string; // YYYY-MM-DD
  applicationFee: string;
  eligibility: ExamEligibilityRule;
  passingCriteria?: string;
  syllabusSummary: string;
  attemptsLimit: string;
  attemptsPolicy?: AttemptsPolicy;
  officialWebsite: string;
  lastVerified: string; // YYYY-MM-DD
  lastSyncedAt?: string; // ISO timestamp
  recentOfficialChanges?: OfficialSyncChange[];
  overview: string;
  unlockedJobIds: string[];
  unlockedJobLabels: string[];
  flowchart: FlowchartStage[];
  flowchartTree?: ExamFlowchartTree;
  sampleQuestions: SampleQuestion[];
}

export interface CareerRole {
  id: string;
  // 20-point handbook structure
  title: string;
  categoryId: string;
  categoryName: string;
  description: string;
  mainResponsibilities: string[];
  sector: SectorType;
  minQualification: QualificationLevel;
  preferredQualification: string;
  ageLimitText: string;
  minAge: number;
  maxAge: number;
  obcRelaxation?: number;
  scStRelaxation?: number;
  allowsFinalYear?: boolean;
  requiredStreams?: AcademicStream[];
  requiredSkills: string[];
  competitiveExams: string[]; // Exam IDs or display names
  primaryExamId?: string;
  entranceExams: string[];
  certifications: string[];
  selectionProcess: string;
  salaryRange: string;
  salarySourceNote: string;
  opportunities: string;
  growthPromotions: string;
  workEnvironment: string;
  officialWebsite: string;
  relatedExams: string[];
  furtherStudyOptions: string[];
  attemptsPolicy?: AttemptsPolicy;
  // Extra signature decision-guide field
  dayInTheLife: string;
}

export type SectorGroupId =
  | 'core-govt'
  | 'finance-business'
  | 'tech-engineering'
  | 'science-health-creative';

export type SectorTier = 'tier1' | 'tier2';

export interface CareerCategory {
  id: string;
  number: number;
  groupId: SectorGroupId;
  groupTitle: string;
  tier: SectorTier;
  name: string;
  shortName: string;
  /** Concise exam/role scope subtitle shown under sector heading */
  subtitle: string;
  summary: string;
  primaryExams: string[];
  verifiedExamIds: string[];
  comingSoonExams: string[];
  roleCount: number;
}

export interface ExamRequestRecord {
  key: string;
  label: string;
  sectorId: string;
  sectorName: string;
  requestedAt: string;
}

export interface ByokNoticeCheckResult {
  examId: string;
  status: 'no-changes' | 'changes-detected' | 'error';
  checkedAt: string;
  checkedDate: string;
  noticeTitle: string;
  officialSourceUrl: string;
  detectedChanges: OfficialSyncChange[];
  proposedPatch?: Partial<ExamRecord>;
  error?: string;
}

export interface EligibilityResult {
  eligible: boolean;
  statusLabel: 'Eligible' | 'Not Eligible';
  effectiveMaxAge: number;
  reasons: string[];
  suggestion?: string;
}

export interface CountdownSummary {
  registrationDaysLeft: number;
  examDaysLeft: number;
  nextMilestoneLabel: string;
  nextMilestoneDays: number;
  urgency: 'critical' | 'soon' | 'upcoming' | 'passed';
}

export interface AlertNotification {
  id: string;
  examId: string;
  examShortName: string;
  milestoneType: 'registration' | 'exam' | 'test' | 'official-update';
  daysLeft: number;
  threshold: 1 | 7 | 30 | 0;
  title: string;
  message: string;
  sourceUrl?: string;
  createdAt: string;
  read: boolean;
  dismissed: boolean;
}

export type MascotPose =
  | 'peeking'
  | 'pulling'
  | 'pointing'
  | 'holding'
  | 'curious'
  | 'alert'
  | 'celebrating'
  | 'resting';

export type AppModeTab =
  | 'jobs-to-exams'
  | 'exams-to-jobs'
  | 'categories'
  | 'decisions';

export interface CareerJourneyRouteOption {
  id: string;
  label: string;
  badge: string;
  requirement: string;
  startsAtStageId: string;
  estimatedDuration: string;
}

export interface CareerJourneyParallelBranch {
  id: string;
  title: string;
  subtitle: string;
  details: string[];
  badge?: string;
}

export interface CareerJourneyStageNode {
  id: string;
  stageNumber: number;
  title: string;
  subtitle: string;
  metaChips: string[];
  /** When set, clicking this stage drills down into that ExamRecord's full flowchart */
  examId?: string;
  mascotTip?: string;
  /** Optional parallel training/practical branch rendered alongside or inside this stage */
  parallelBranches?: CareerJourneyParallelBranch[];
  calloutNote?: string;
  isFinalDesignation?: boolean;
  realityCheckTitle: string;
  realityCheckText: string;
}

export interface CareerJourneyBlueprint {
  careerId: string;
  heading: string;
  subtitle: string;
  governingBody: string;
  routes: CareerJourneyRouteOption[];
  stages: CareerJourneyStageNode[];
}

export type AuthProviderType = 'google' | 'password' | 'phone' | 'guest';

export interface AuthUser {
  uid: string;
  displayName: string;
  email?: string | null;
  phoneNumber?: string | null;
  photoURL?: string | null;
  provider: AuthProviderType;
  isGuest: boolean;
  createdAt: string;
}

export interface PersistedAtlasState {
  profile: UserProfile;
  decisions: Record<string, DecisionStatus>; // keyed by careerId or examId
  appliedNotes: Record<string, AppliedNote>;
  examCart: string[]; // examIds
  /** Auto-applied official updates merged onto base exams */
  examOverrides: Record<string, Partial<ExamRecord>>;
  /** Per-exam "Attempts Already Used" counter (keyed by examId or careerId) */
  usedAttempts: Record<string, number>;
  /** Sync metadata & recent official change log per examId */
  officialSyncCache: Record<string, ExamOfficialSyncRecord>;
  /** Auto-generated alerts when an official update changes a tracked exam */
  officialUpdateAlerts: AlertNotification[];
  readAlertIds: string[];
  dismissedAlertIds: string[];
  customTestAlerts: AlertNotification[];
  browserNotificationsEnabled: boolean;
}
