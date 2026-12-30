import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { INITIAL_EXAMS } from './data/exams';
import { ALL_CAREERS, CAREER_CATEGORIES } from './data/categories';
import { db } from './lib/firebase';
import type {
  AlertNotification,
  AppModeTab,
  AppliedNote,
  AuthUser,
  ByokNoticeCheckResult,
  CareerCategory,
  CareerRole,
  DecisionStatus,
  ExamRecord,
  ExamRequestRecord,
  MascotFetchRequest,
  MascotPose,
  PersistedAtlasState,
  UserProfile,
} from './types/atlas';
import {
  buildCategorySwitchMascotTip,
  calculatePersonalAttempts,
  getAttemptsPolicyForCareer,
  getAttemptsPolicyForExam,
} from './utils/attempts';
import { resolveLinkedExam } from './utils/careerJourney';
import { evaluateCareerEligibility } from './utils/eligibility';
import { generateExamAlerts } from './utils/countdown';
import { atlasRepository } from './utils/storage';
import {
  createGuestUser,
  loadUserVaultState,
  purgeLegacyMockAuthStorage,
  saveUserVaultState,
  signOutFirebase,
  subscribeToFirebaseAuth,
} from './utils/authClient';
import {
  clearByokApiKey,
  loadByokApiKey,
  loadPersonalExamOverrides,
  removePersonalExamOverride,
  runByokOfficialNoticeCheck,
  saveByokApiKey,
  savePersonalExamOverride,
  type ByokSyncController,
  type PersonalExamOverrideEntry,
} from './services/byokNoticeCheck';
import { loadRequestedExams, submitExamRequest } from './services/examRequests';
import { LandingPage } from './components/LandingPage';
import { TopNavbar } from './components/TopNavbar';
import { EligibilityStrip } from './components/EligibilityStrip';
import { JobsToExamsView } from './components/JobsToExamsView';
import { ExamsToJobsView } from './components/ExamsToJobsView';
import { AllCategoriesView } from './components/AllCategoriesView';
import { MyDecisionsCartView } from './components/MyDecisionsCartView';
import { MascotCompanion } from './components/MascotCompanion';
import { AuthModal } from './components/AuthModal';
import { AccountDetailsModal } from './components/AccountDetailsModal';
import { AiSyncSettingsModal } from './components/AiSyncSettingsModal';
import type { ActiveRealityCheck } from './components/ExamFlowchart';

function shouldAutostartMainApp(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

export default function App() {
  const [stage, setStage] = useState<'landing' | 'app'>(() =>
    shouldAutostartMainApp() ? 'app' : 'landing',
  );
  const [activeTab, setActiveTab] = useState<AppModeTab>('jobs-to-exams');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedCareerId, setSelectedCareerId] = useState<string>('chartered-accountant');
  const [selectedExamId, setSelectedExamId] = useState<string>('upsc-cse');

  // Strict Firebase Auth state populated ONLY from onAuthStateChanged(auth, ...)
  // Guest mode stays strictly separate as a read-only local session (never persisted as real auth)
  const [authUser, setAuthUser] = useState<AuthUser | null>(() =>
    shouldAutostartMainApp() ? createGuestUser() : null,
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');
  const [accountDetailsOpen, setAccountDetailsOpen] = useState(false);
  const [aiSyncSettingsOpen, setAiSyncSettingsOpen] = useState(false);
  const [pendingEntry, setPendingEntry] = useState<{
    tab?: AppModeTab;
    categoryId?: string;
  } | null>(null);

  const [state, setState] = useState<PersistedAtlasState>(() => atlasRepository.load());

  // Strictly local-only BYOK Gemini API key & personal browser overrides (NEVER sent to Firestore/backend)
  const [byokApiKey, setByokApiKey] = useState<string>(() => loadByokApiKey());
  const [personalOverrides, setPersonalOverrides] = useState<
    Record<string, PersonalExamOverrideEntry>
  >(() => loadPersonalExamOverrides());
  const [checkingExamIds, setCheckingExamIds] = useState<Record<string, boolean>>({});
  const [byokCheckResults, setByokCheckResults] = useState<
    Record<string, ByokNoticeCheckResult>
  >({});

  // Tier 2 "Request this exam" votes (localStorage + Firestore `exam_requests` mirror)
  const [requestedExams, setRequestedExams] = useState<Record<string, ExamRequestRecord>>(() =>
    loadRequestedExams(),
  );

  // Subscribe strictly to real Firebase onAuthStateChanged(auth, ...) and purge any legacy mock sessions
  useEffect(() => {
    purgeLegacyMockAuthStorage();
    const unsubscribe = subscribeToFirebaseAuth((fbUser) => {
      if (fbUser) {
        setAuthUser(fbUser);
        const vault = loadUserVaultState(fbUser.uid);
        setState({
          ...vault,
          profile: {
            ...vault.profile,
            name: fbUser.displayName,
          },
        });
      } else {
        setAuthUser((prev) => (prev?.isGuest ? prev : null));
      }
    });
    return () => unsubscribe();
  }, []);

  // Free-roaming Labrador Puppy Companion state
  const [mascotPose, setMascotPose] = useState<MascotPose>('peeking');
  const [mascotTip, setMascotTip] = useState<string | null>(() =>
    shouldAutostartMainApp()
      ? 'Welcome! Click any career roadmap exam box to drill straight into its full flowchart.'
      : 'Ready to map your next Indian career or exam move? Sign in or enter as Guest!',
  );
  const [mascotPaused, setMascotPaused] = useState(false);
  const [fetchRequest, setFetchRequest] = useState<MascotFetchRequest | null>(null);
  const poseResetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fetchCounterRef = useRef<number>(1);

  const triggerMascot = useCallback(
    (pose: MascotPose, tip: string | null, revertAfterMs = 5500) => {
      if (poseResetTimer.current) {
        clearTimeout(poseResetTimer.current);
        poseResetTimer.current = null;
      }
      setMascotPose(pose);
      if (tip !== undefined) setMascotTip(tip);
      if (revertAfterMs > 0 && pose !== 'peeking' && pose !== 'resting') {
        poseResetTimer.current = setTimeout(() => {
          setMascotPose('peeking');
        }, revertAfterMs);
      }
    },
    [],
  );

  /**
   * Global click/action hook: runs the puppy to a clicked icon/tab, grabs a ghost clone,
   * drags it along a smooth curved path to its destination, and celebrates on arrival.
   */
  const triggerMascotFetch = useCallback(
    (
      targetElement: HTMLElement | null | undefined,
      label: string,
      callback?: () => void,
      options?: {
        destSelector?: string;
        destPoint?: { x: number; y: number };
        arrivalPose?: MascotPose;
        arrivalTip?: string;
      },
    ) => {
      if (mascotPaused || !targetElement) {
        callback?.();
        return;
      }
      const rect = targetElement.getBoundingClientRect();
      fetchCounterRef.current += 1;
      setFetchRequest({
        id: fetchCounterRef.current,
        label,
        startRect: {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        },
        destSelector: options?.destSelector,
        destPoint: options?.destPoint,
        arrivalPose: options?.arrivalPose ?? 'celebrating',
        arrivalTip: options?.arrivalTip,
        onArrive: callback,
      });
    },
    [mascotPaused],
  );

  // Persist state automatically to the active user's vault (or local guest storage)
  useEffect(() => {
    if (authUser && !authUser.isGuest) {
      saveUserVaultState(authUser.uid, state);
    } else {
      atlasRepository.save(state);
    }
  }, [state, authUser]);

  // Merge built-in verified exams with strictly local personal overrides saved explicitly by this user.
  // Zero background AI calls run on load; shared verified data is never silently overwritten.
  const exams: ExamRecord[] = useMemo(() => {
    return INITIAL_EXAMS.map((base) => {
      const personal = personalOverrides[base.id];
      if (!personal) return base;
      const patch = personal.patch;
      return {
        ...base,
        ...patch,
        eligibility: patch.eligibility
          ? { ...base.eligibility, ...patch.eligibility }
          : base.eligibility,
        attemptsPolicy: patch.attemptsPolicy ?? base.attemptsPolicy,
        flowchart: patch.flowchart ?? base.flowchart,
        flowchartTree: patch.flowchartTree ?? base.flowchartTree,
        lastVerified: personal.savedDate,
        recentOfficialChanges:
          personal.changes.length > 0
            ? [...personal.changes, ...(base.recentOfficialChanges ?? [])]
            : base.recentOfficialChanges,
      };
    });
  }, [personalOverrides]);

  const sendBrowserNotification = useCallback(
    (title: string, body: string) => {
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        window.Notification.permission === 'granted'
      ) {
        try {
          new window.Notification(title, {
            body,
            icon: '/assets/aistudio/image_ab5addb5.png',
          });
        } catch {
          // Ignore browser restrictions inside sandboxed iframes
        }
      }
    },
    [],
  );

  // Optional BYOK handlers (100% client-side; zero API key required out of the box)
  const handleSaveByokKey = useCallback(
    (rawKey: string) => {
      const cleaned = saveByokApiKey(rawKey);
      setByokApiKey(cleaned);
      triggerMascot(
        'holding',
        'Saved your Gemini API key locally in this browser! Click "Check Latest Notice" on any exam.',
        4800,
      );
    },
    [triggerMascot],
  );

  const handleClearByokKey = useCallback(() => {
    clearByokApiKey();
    setByokApiKey('');
    triggerMascot(
      'peeking',
      'Cleared your local API key. Exam Atlas will use built-in verified dates.',
      4000,
    );
  }, [triggerMascot]);

  const handleCheckLatestNotice = useCallback(
    async (examId: string) => {
      const exam = exams.find((e) => e.id === examId);
      if (!exam || checkingExamIds[examId]) return;

      if (!byokApiKey.trim()) {
        setAiSyncSettingsOpen(true);
        return;
      }

      setCheckingExamIds((prev) => ({ ...prev, [examId]: true }));
      const result = await runByokOfficialNoticeCheck(exam, byokApiKey);
      setCheckingExamIds((prev) => ({ ...prev, [examId]: false }));
      setByokCheckResults((prev) => ({ ...prev, [examId]: result }));

      if (result.status === 'changes-detected') {
        triggerMascot('celebrating', 'New notice spotted—check the official link!', 6500);
      } else if (result.status === 'no-changes') {
        triggerMascot(
          'pointing',
          `Checked ${exam.shortName}'s official portal — your verified dates are up to date!`,
          4500,
        );
      } else if (result.status === 'error') {
        triggerMascot(
          'holding',
          `Could not complete the AI check for ${exam.shortName} — your verified dates remain intact.`,
          4800,
        );
      }
    },
    [exams, checkingExamIds, byokApiKey, triggerMascot],
  );

  const handleSaveToPersonalView = useCallback(
    (examId: string, result: ByokNoticeCheckResult) => {
      if (!result.proposedPatch) return;
      const updated = savePersonalExamOverride(examId, {
        patch: result.proposedPatch,
        savedAt: new Date().toISOString(),
        savedDate: result.checkedDate,
        noticeTitle: result.noticeTitle,
        officialSourceUrl: result.officialSourceUrl,
        changes: result.detectedChanges,
      });
      setPersonalOverrides(updated);
      setByokCheckResults((prev) => {
        const next = { ...prev };
        delete next[examId];
        return next;
      });
      triggerMascot(
        'holding',
        'Saved to your personal browser view! Shared verified dates remain untouched.',
        4800,
      );
    },
    [triggerMascot],
  );

  const handleResetPersonalView = useCallback(
    (examId: string) => {
      const updated = removePersonalExamOverride(examId);
      setPersonalOverrides(updated);
      triggerMascot('peeking', 'Restored Exam Atlas verified default dates.', 3600);
    },
    [triggerMascot],
  );

  const handleDismissCheckResult = useCallback((examId: string) => {
    setByokCheckResults((prev) => {
      const next = { ...prev };
      delete next[examId];
      return next;
    });
  }, []);

  const byokSync: ByokSyncController = useMemo(
    () => ({
      hasByokKey: byokApiKey.trim().length > 0,
      checkingExamIds,
      checkResults: byokCheckResults,
      personalOverrides,
      onCheckLatestNotice: (examId) => void handleCheckLatestNotice(examId),
      onOpenAiSyncSettings: () => setAiSyncSettingsOpen(true),
      onSaveToPersonalView: handleSaveToPersonalView,
      onResetPersonalView: handleResetPersonalView,
      onDismissCheckResult: handleDismissCheckResult,
    }),
    [
      byokApiKey,
      checkingExamIds,
      byokCheckResults,
      personalOverrides,
      handleCheckLatestNotice,
      handleSaveToPersonalView,
      handleResetPersonalView,
      handleDismissCheckResult,
    ],
  );

  const handleRequestExam = useCallback(
    (sector: CareerCategory, examLabel: string) => {
      const record = submitExamRequest({
        sectorId: sector.id,
        sectorName: sector.name,
        label: examLabel,
        userId: authUser && !authUser.isGuest ? authUser.uid : null,
      });
      setRequestedExams((prev) => ({
        ...prev,
        [record.key]: record,
      }));
      triggerMascot('pointing', 'Got it! Added to our priority list.', 4800);
    },
    [authUser, triggerMascot],
  );

  // Live eligibility count across all 360+ roles
  const eligibleCareersCount = useMemo(() => {
    return ALL_CAREERS.filter((c) => evaluateCareerEligibility(state.profile, c).eligible).length;
  }, [state.profile]);

  // Live countdown alerts (30d / 7d / 1d) + official sync notices + any live preview test alerts
  const alerts: AlertNotification[] = useMemo(() => {
    const autoAlerts = generateExamAlerts({
      exams,
      examCart: state.examCart,
      decisions: state.decisions,
      appliedNotes: state.appliedNotes,
      readAlertIds: state.readAlertIds,
      dismissedAlertIds: state.dismissedAlertIds,
    });
    const officialAlerts = state.officialUpdateAlerts
      .filter((a) => !state.dismissedAlertIds.includes(a.id))
      .map((a) => ({
        ...a,
        read: state.readAlertIds.includes(a.id) || a.read,
      }));
    const customAlerts = state.customTestAlerts
      .filter((a) => !state.dismissedAlertIds.includes(a.id))
      .map((a) => ({
        ...a,
        read: state.readAlertIds.includes(a.id) || a.read,
      }));
    return [...officialAlerts, ...customAlerts, ...autoAlerts];
  }, [
    exams,
    state.examCart,
    state.decisions,
    state.appliedNotes,
    state.readAlertIds,
    state.dismissedAlertIds,
    state.officialUpdateAlerts,
    state.customTestAlerts,
  ]);

  // Navigation & Auth Helpers
  const enterAppDirect = useCallback(
    (options?: { tab?: AppModeTab; categoryId?: string }) => {
      setStage('app');
      if (options?.tab) setActiveTab(options.tab);
      if (options?.categoryId) {
        setSelectedCategoryId(options.categoryId);
        const firstInCat = ALL_CAREERS.find((c) => c.categoryId === options.categoryId);
        if (firstInCat) setSelectedCareerId(firstInCat.id);
      }
    },
    [],
  );

  const handleEnterApp = (options?: { tab?: AppModeTab; categoryId?: string }) => {
    if (!authUser) {
      setPendingEntry(options ?? { tab: 'jobs-to-exams' });
      setAuthModalMode('signin');
      setAuthModalOpen(true);
      return;
    }
    enterAppDirect(options);
    triggerMascot(
      'pointing',
      'Here is your Atlas! Click any exam box in a career roadmap for its full flowchart.',
      4500,
    );
  };

  const handleOpenAuth = (mode: 'signin' | 'signup' = 'signin') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = (user: AuthUser) => {
    setAuthUser(user);
    const vault = loadUserVaultState(user.uid);
    setState({
      ...vault,
      profile: {
        ...vault.profile,
        name: user.displayName,
      },
    });
    if (stage === 'landing' || pendingEntry) {
      enterAppDirect(pendingEntry ?? { tab: 'jobs-to-exams' });
      setPendingEntry(null);
    }
    triggerMascot('celebrating', `Welcome to Exam Atlas, ${user.displayName}!`, 5000);
  };

  const handleContinueAsGuest = (guestUser: AuthUser) => {
    setAuthUser(guestUser);
    setState(atlasRepository.load());
    if (stage === 'landing' || pendingEntry) {
      enterAppDirect(pendingEntry ?? { tab: 'jobs-to-exams' });
      setPendingEntry(null);
    }
    triggerMascot(
      'pointing',
      'Browsing in Read-Only Local Guest mode — sign in anytime from the top bar!',
      4500,
    );
  };

  const handleSignOut = async () => {
    try {
      await signOutFirebase();
    } catch {
      // Even if Firebase signOut throws on network disconnect, clear local UI session cleanly
    }
    setAccountDetailsOpen(false);
    setAuthUser(null);
    setPendingEntry(null);
    setState(atlasRepository.load());
    setStage('landing');
    triggerMascot('peeking', 'Signed out cleanly. You can sign back in anytime!', 4000);
  };

  const handleEditEligibility = () => {
    if (stage !== 'app') setStage('app');
    setTimeout(() => {
      const strip = document.getElementById('eligibility-strip');
      strip?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const ageInput = strip?.querySelector<HTMLInputElement>('input[type="number"]');
      ageInput?.focus();
    }, 60);
    triggerMascot('pointing', 'Update your Age, Degree, or Category here for instant eligibility!', 4500);
  };

  const handleSelectTab = (tab: AppModeTab, triggerEl?: HTMLElement | null) => {
    setActiveTab(tab);

    const tabMeta: Record<AppModeTab, { label: string; tip: string; pose: MascotPose }> = {
      'jobs-to-exams': {
        label: 'Jobs to Exams',
        tip: 'Pulled Jobs to Exams open — click any exam node in the roadmap to drill down!',
        pose: 'pointing',
      },
      'exams-to-jobs': {
        label: 'Exams to Jobs',
        tip: 'Reverse Match open — pick an exam to see every career it unlocks!',
        pose: 'pointing',
      },
      categories: {
        label: 'All 30 Sectors',
        tip: 'Browsing all 30 high-demand Indian sectors — Tier 1 verified roadmaps & Tier 2 exam requests!',
        pose: 'pointing',
      },
      decisions: {
        label: 'My Decisions & Cart',
        tip: 'Here are your saved decisions, exam cart countdowns, and applied notes.',
        pose: 'holding',
      },
    };

    const meta = tabMeta[tab];
    if (triggerEl) {
      const rect = triggerEl.getBoundingClientRect();
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
      const pullX = rect.left + rect.width / 2 > vw * 0.55 ? rect.left - 110 : rect.right + 110;
      triggerMascotFetch(triggerEl, meta.label, undefined, {
        destSelector: `[data-mascot-target="tab-${tab}"]`,
        destPoint: {
          x: Math.max(90, Math.min(vw - 90, pullX)),
          y: rect.bottom + 42,
        },
        arrivalPose: meta.pose,
        arrivalTip: meta.tip,
      });
    } else {
      triggerMascot(meta.pose, meta.tip, 4000);
    }
  };

  const handleUpdateProfile = (profile: UserProfile) => {
    const categoryChanged = profile.category !== state.profile.category;
    setState((prev) => ({ ...prev, profile }));

    if (categoryChanged) {
      let focusName = 'UPSC CSE';
      let focusPolicy = getAttemptsPolicyForExam(
        exams.find((e) => e.id === 'upsc-cse') ?? exams[0],
      );

      if (activeTab === 'exams-to-jobs') {
        const activeExam = exams.find((e) => e.id === selectedExamId) ?? exams[0];
        if (activeExam) {
          focusName = activeExam.shortName;
          focusPolicy = getAttemptsPolicyForExam(activeExam);
        }
      } else if (activeTab === 'jobs-to-exams') {
        const activeCareer = ALL_CAREERS.find((c) => c.id === selectedCareerId);
        if (activeCareer) {
          const linked = resolveLinkedExam(activeCareer, exams);
          focusName = linked ? linked.shortName : activeCareer.title;
          focusPolicy = getAttemptsPolicyForCareer(activeCareer, linked);
        }
      }

      const tip = buildCategorySwitchMascotTip(focusName, profile.category, focusPolicy);
      triggerMascot('pointing', tip, 5200);
    } else {
      triggerMascot(
        'holding',
        `Eligibility updated for Age ${profile.age} · ${profile.qualification} · ${profile.category}.`,
        4000,
      );
    }
  };

  const handleChangeUsedAttempts = (itemKey: string, nextUsed: number, label: string) => {
    const prevUsed = state.usedAttempts[itemKey] ?? 0;
    const sanitized = Math.max(0, Math.min(50, Math.floor(nextUsed)));
    const nextUsedMap = {
      ...state.usedAttempts,
      [itemKey]: sanitized,
    };

    setState((prev) => ({
      ...prev,
      usedAttempts: nextUsedMap,
    }));

    // Non-blocking mirror to Firestore user profile doc when signed in
    if (authUser && !authUser.isGuest && db) {
      void setDoc(
        doc(db, 'users', authUser.uid),
        { usedAttempts: nextUsedMap },
        { merge: true },
      ).catch(() => {
        // Local vault already persisted; ignore offline/permission failures silently
      });
    }

    // Check remaining attempts to give a smart, calm puppy tip
    const matchingExam = exams.find((e) => e.id === itemKey);
    const matchingCareer = ALL_CAREERS.find((c) => c.id === itemKey);
    const policy = matchingExam
      ? getAttemptsPolicyForExam(matchingExam)
      : matchingCareer
        ? getAttemptsPolicyForCareer(matchingCareer, resolveLinkedExam(matchingCareer, exams))
        : null;

    if (policy) {
      const calc = calculatePersonalAttempts({
        policy,
        age: state.profile.age,
        category: state.profile.category,
        usedAttempts: sanitized,
        examOrRoleName: label,
      });
      if (calc.isExhausted && sanitized > prevUsed) {
        triggerMascot(
          'alert',
          `0 attempts left for ${label} at ${sanitized} used. Reminder: Just applying without sitting the exam doesn't count as an attempt!`,
          6000,
        );
        return;
      }
    }

    if (sanitized > prevUsed) {
      triggerMascot(
        'holding',
        "Reminder: Just applying without sitting the exam doesn't count as an attempt!",
        5500,
      );
    } else if (sanitized < prevUsed) {
      triggerMascot(
        'pointing',
        `Updated attempts used for ${label} to ${sanitized}.`,
        3600,
      );
    }
  };

  const handleSelectCareer = (career: CareerRole) => {
    setSelectedCareerId(career.id);
    triggerMascot(
      'pointing',
      `Viewing ${career.title} roadmap — click any exam node to open its full flowchart!`,
    );
  };

  const handleJourneyExamDrillDown = (
    examId: string,
    stageTitle: string,
    mascotTip: string | undefined,
    triggerEl: HTMLElement | null | undefined,
    openView: () => void,
  ) => {
    const exam = exams.find((e) => e.id === examId);
    const tip =
      mascotTip ??
      `Opened ${exam?.shortName ?? stageTitle}'s complete exam flowchart and syllabus!`;

    if (triggerEl && !mascotPaused) {
      const rect = triggerEl.getBoundingClientRect();
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
      triggerMascotFetch(triggerEl, exam?.shortName ?? stageTitle, openView, {
        destPoint: {
          x: Math.min(vw - 96, Math.max(110, rect.right - 20)),
          y: Math.max(110, Math.min(window.innerHeight - 130, rect.top + 20)),
        },
        arrivalPose: 'celebrating',
        arrivalTip: tip,
      });
    } else {
      openView();
      triggerMascot('celebrating', tip, 5500);
    }
  };

  const handleSelectExam = (exam: ExamRecord) => {
    setSelectedExamId(exam.id);
    triggerMascot('pointing', `Exploring ${exam.shortName} — check unlocked jobs, attempts, and sample questions below!`);
  };

  const handleOpenExam = (examId: string) => {
    setSelectedExamId(examId);
    setActiveTab('exams-to-jobs');
    triggerMascot('pulling', 'Opened the full exam dossier and vertical flowchart!');
  };

  const handleOpenCareerFromAnywhere = (career: CareerRole) => {
    setSelectedCategoryId(career.categoryId);
    setSelectedCareerId(career.id);
    setActiveTab('jobs-to-exams');
    triggerMascot('pointing', `Viewing ${career.title} — scroll for its Career-Journey Flowchart.`);
  };

  const handleSetDecision = (itemId: string, status: DecisionStatus | undefined) => {
    setState((prev) => {
      const next = { ...prev.decisions };
      if (!status) {
        delete next[itemId];
      } else {
        next[itemId] = status;
      }
      return { ...prev, decisions: next };
    });

    if (status === 'Target 2027') {
      triggerMascot('celebrating', 'Marked as Target 2027! Countdown alerts will keep you on track.');
    } else if (status === 'Considering') {
      triggerMascot('pointing', 'Added to Considering — compare its Day in the Life before committing.');
    } else if (status === 'Ruled Out') {
      triggerMascot('holding', 'Ruled out cleanly. Clarity comes from crossing off what does not fit.');
    }
  };

  const handleSaveNote = (note: AppliedNote) => {
    setState((prev) => ({
      ...prev,
      appliedNotes: {
        ...prev.appliedNotes,
        [note.itemId]: note,
      },
    }));
    if (note.hasApplied) {
      triggerMascot('celebrating', `Application saved for ${note.itemTitle}! Best of luck!`);
    } else {
      triggerMascot('holding', `Saved your personal note for ${note.itemTitle}.`);
    }
  };

  const handleDeleteNote = (itemId: string) => {
    setState((prev) => {
      const next = { ...prev.appliedNotes };
      delete next[itemId];
      return { ...prev, appliedNotes: next };
    });
    triggerMascot('peeking', 'Note removed from your Atlas.', 2800);
  };

  const handleToggleExamCart = (examId: string, triggerEl?: HTMLElement | null) => {
    const exists = state.examCart.includes(examId);
    const exam = exams.find((e) => e.id === examId);
    setState((prev) => ({
      ...prev,
      examCart: exists
        ? prev.examCart.filter((id) => id !== examId)
        : [...prev.examCart, examId],
    }));

    if (!exists) {
      const tip = `Delivered ${exam?.shortName ?? 'exam'} to My Decisions & Cart with live countdowns!`;
      if (triggerEl) {
        triggerMascotFetch(triggerEl, exam?.shortName ?? 'Exam Card', undefined, {
          destSelector: '[data-mascot-target="tab-decisions"]',
          arrivalPose: 'celebrating',
          arrivalTip: tip,
        });
      } else {
        triggerMascot('celebrating', tip);
      }
    } else {
      triggerMascot('peeking', `Removed ${exam?.shortName ?? 'exam'} from your Exam Cart.`, 2800);
    }
  };

  const handleToggleBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      triggerMascot('alert', 'Browser notifications are unavailable here — in-app bell alerts remain active!');
      return;
    }

    if (state.browserNotificationsEnabled) {
      setState((prev) => ({ ...prev, browserNotificationsEnabled: false }));
      return;
    }

    try {
      const perm = await window.Notification.requestPermission();
      if (perm === 'granted') {
        setState((prev) => ({ ...prev, browserNotificationsEnabled: true }));
        sendBrowserNotification(
          'Exam Atlas Alerts Enabled',
          'You will be alerted at 30, 7, and 1 day before tracked exam deadlines.',
        );
        triggerMascot('celebrating', 'Browser exam countdown alerts enabled!');
      } else {
        triggerMascot('alert', 'Browser permission declined — in-app bell alerts will still notify you.');
      }
    } catch {
      triggerMascot('alert', 'In-app Notification Bell is active for all 30/7/1-day deadlines.');
    }
  };

  const handleTriggerTestAlert = () => {
    const testId = `test-alert-${Date.now()}`;
    const testAlert: AlertNotification = {
      id: testId,
      examId: 'upsc-cds',
      examShortName: 'UPSC CDS',
      milestoneType: 'test',
      daysLeft: 7,
      threshold: 7,
      title: 'Live Alert Preview — UPSC CDS Deadline',
      message:
        'Sample 7-day countdown reminder: verify OTR form, photo upload, and preferred exam city.',
      createdAt: new Date().toISOString(),
      read: false,
      dismissed: false,
    };

    setState((prev) => ({
      ...prev,
      customTestAlerts: [testAlert, ...prev.customTestAlerts].slice(0, 5),
    }));

    if (state.browserNotificationsEnabled) {
      sendBrowserNotification(testAlert.title, testAlert.message);
    }
    triggerMascot('alert', 'Live test notification sent! Check your alert bell list.');
  };

  const handleMarkAlertRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      readAlertIds: prev.readAlertIds.includes(id)
        ? prev.readAlertIds
        : [...prev.readAlertIds, id],
    }));
  };

  const handleMarkAllAlertsRead = () => {
    const allIds = alerts.map((a) => a.id);
    setState((prev) => ({
      ...prev,
      readAlertIds: Array.from(new Set([...prev.readAlertIds, ...allIds])),
    }));
  };

  const handleDismissAlert = (id: string) => {
    setState((prev) => ({
      ...prev,
      dismissedAlertIds: prev.dismissedAlertIds.includes(id)
        ? prev.dismissedAlertIds
        : [...prev.dismissedAlertIds, id],
    }));
  };

  const handleFlowchartNodeInspect = (
    check: ActiveRealityCheck,
    el?: HTMLElement | null,
  ) => {
    const tip = `${check.nodeLabel}: ${check.title}`;
    if (el && !mascotPaused) {
      const rect = el.getBoundingClientRect();
      triggerMascotFetch(el, check.nodeLabel, undefined, {
        destPoint: {
          x: Math.min(window.innerWidth - 70, rect.right + 26),
          y: Math.min(window.innerHeight - 90, Math.max(96, rect.top + rect.height / 2)),
        },
        arrivalPose: 'pointing',
        arrivalTip: tip,
      });
    } else {
      triggerMascot('pointing', tip);
    }
  };

  const handleExpandFlowchart = (
    expanded: boolean,
    triggerEl?: HTMLElement | null,
  ) => {
    const tip = expanded
      ? 'Pulled the full notebook-tree open! Click any stage or press Esc to return.'
      : 'Returned cleanly to handbook view.';
    if (expanded && triggerEl && !mascotPaused) {
      triggerMascotFetch(triggerEl, 'Full-Page Tree', undefined, {
        destPoint: {
          x: Math.round(window.innerWidth * 0.5),
          y: 120,
        },
        arrivalPose: 'pointing',
        arrivalTip: tip,
      });
    } else {
      triggerMascot('pulling', tip, 3500);
    }
  };

  const handleSearchActive = (query: string) => {
    if (query.trim().length > 0) {
      triggerMascot('curious', `Sniffing out matches for "${query.trim()}"...`, 3000);
    }
  };

  const handleHoverIneligible = (suggestion: string) => {
    triggerMascot('alert', suggestion, 6000);
  };

  const handleToggleMascotPause = useCallback(() => {
    setMascotPaused((prev) => {
      const next = !prev;
      if (!next) {
        setMascotPose('peeking');
        setMascotTip('Awake and roaming! Click any tab, career exam node, or cart button.');
      }
      return next;
    });
  }, []);

  const authModals = (
    <>
      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingEntry(null);
        }}
        onAuthSuccess={handleAuthSuccess}
        onContinueAsGuest={handleContinueAsGuest}
        onAuthActivity={(tip) => triggerMascot('alert', tip, 6000)}
        onAuthError={(msg) => triggerMascot('alert', msg, 6000)}
      />
      {authUser && (
        <AccountDetailsModal
          open={accountDetailsOpen}
          user={authUser}
          profile={state.profile}
          cartCount={state.examCart.length}
          decisionsCount={Object.keys(state.decisions).length}
          onClose={() => setAccountDetailsOpen(false)}
          onSignOut={handleSignOut}
          onSwitchAccount={() => handleOpenAuth('signin')}
        />
      )}
      <AiSyncSettingsModal
        open={aiSyncSettingsOpen}
        savedApiKey={byokApiKey}
        onSaveKey={handleSaveByokKey}
        onClearKey={handleClearByokKey}
        onClose={() => setAiSyncSettingsOpen(false)}
      />
    </>
  );

  if (stage === 'landing') {
    return (
      <>
        <LandingPage
          categories={CAREER_CATEGORIES}
          totalCareers={ALL_CAREERS.length}
          totalExams={exams.length}
          profile={state.profile}
          authUser={authUser}
          onEnterApp={handleEnterApp}
          onOpenAuth={handleOpenAuth}
          onUpdateProfile={handleUpdateProfile}
        />
        {authModals}
        <MascotCompanion
          pose={mascotPose}
          tip={mascotTip}
          paused={mascotPaused}
          fetchRequest={fetchRequest}
          onTogglePause={handleToggleMascotPause}
          onDismissTip={() => setMascotTip(null)}
          onPetPuppy={() =>
            triggerMascot(
              'celebrating',
              "Woof! Click Enter Exam Atlas or Sign In and I'll guide you through!",
              3500,
            )
          }
          onFetchComplete={(nextPose, nextTip) => {
            triggerMascot(nextPose, nextTip ?? mascotTip, 4200);
          }}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9F7F2] text-[#1C2A39] flex flex-col">
      <TopNavbar
        activeTab={activeTab}
        profile={state.profile}
        authUser={authUser}
        cartCount={state.examCart.length}
        alerts={alerts}
        browserNotificationsEnabled={state.browserNotificationsEnabled}
        mascotPaused={mascotPaused}
        hasByokKey={byokApiKey.trim().length > 0}
        onToggleMascotPause={handleToggleMascotPause}
        onSelectTab={handleSelectTab}
        onGoHome={() => setStage('landing')}
        onOpenAuth={handleOpenAuth}
        onEditEligibility={handleEditEligibility}
        onOpenAccountDetails={() => setAccountDetailsOpen(true)}
        onOpenAiSyncSettings={() => setAiSyncSettingsOpen(true)}
        onSignOut={handleSignOut}
        onToggleBrowserNotifications={handleToggleBrowserNotifications}
        onTriggerTestAlert={handleTriggerTestAlert}
        onMarkAlertRead={handleMarkAlertRead}
        onMarkAllAlertsRead={handleMarkAllAlertsRead}
        onDismissAlert={handleDismissAlert}
        onOpenExamFromAlert={handleOpenExam}
        onOpenNotificationPanel={(triggerEl) => {
          const tip = 'Checking your approaching 30-day & 7-day exam milestones!';
          if (triggerEl && !mascotPaused) {
            const rect = triggerEl.getBoundingClientRect();
            triggerMascotFetch(triggerEl, 'Exam Alerts', undefined, {
              destSelector: '[data-mascot-target="notification-bell"]',
              destPoint: {
                x: Math.max(110, rect.left - 96),
                y: rect.bottom + 54,
              },
              arrivalPose: 'alert',
              arrivalTip: tip,
            });
          } else {
            triggerMascot('alert', tip);
          }
        }}
      />

      <EligibilityStrip
        profile={state.profile}
        eligibleCareersCount={eligibleCareersCount}
        totalCareersCount={ALL_CAREERS.length}
        onChange={handleUpdateProfile}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 pb-28">
        {activeTab === 'jobs-to-exams' && (
          <JobsToExamsView
            categories={CAREER_CATEGORIES}
            careers={ALL_CAREERS}
            exams={exams}
            profile={state.profile}
            selectedCategoryId={selectedCategoryId}
            selectedCareerId={selectedCareerId}
            decisions={state.decisions}
            appliedNotes={state.appliedNotes}
            examCart={state.examCart}
            usedAttempts={state.usedAttempts}
            requestedExams={requestedExams}
            byokSync={byokSync}
            onSelectCategory={(catId) => {
              setSelectedCategoryId(catId);
              if (catId !== 'all') {
                const first = ALL_CAREERS.find((c) => c.categoryId === catId);
                if (first) setSelectedCareerId(first.id);
              }
            }}
            onSelectCareer={handleSelectCareer}
            onSearchActive={handleSearchActive}
            onSetDecision={handleSetDecision}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
            onToggleExamCart={handleToggleExamCart}
            onOpenExam={handleOpenExam}
            onChangeUsedAttempts={handleChangeUsedAttempts}
            onRequestExam={handleRequestExam}
            onHoverIneligible={handleHoverIneligible}
            onFlowchartNodeInspect={handleFlowchartNodeInspect}
            onExpandFlowchart={handleExpandFlowchart}
            onJourneyExamDrillDown={handleJourneyExamDrillDown}
          />
        )}

        {activeTab === 'exams-to-jobs' && (
          <ExamsToJobsView
            exams={exams}
            careers={ALL_CAREERS}
            profile={state.profile}
            selectedExamId={selectedExamId}
            decisions={state.decisions}
            appliedNotes={state.appliedNotes}
            examCart={state.examCart}
            usedAttempts={state.usedAttempts}
            byokSync={byokSync}
            onSelectExam={handleSelectExam}
            onSearchActive={handleSearchActive}
            onSetDecision={handleSetDecision}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
            onToggleExamCart={handleToggleExamCart}
            onSelectUnlockedCareer={handleOpenCareerFromAnywhere}
            onChangeUsedAttempts={handleChangeUsedAttempts}
            onHoverIneligible={handleHoverIneligible}
            onFlowchartNodeInspect={handleFlowchartNodeInspect}
            onExpandFlowchart={handleExpandFlowchart}
          />
        )}

        {activeTab === 'categories' && (
          <AllCategoriesView
            categories={CAREER_CATEGORIES}
            careers={ALL_CAREERS}
            profile={state.profile}
            requestedExams={requestedExams}
            onOpenCategory={(catId) => {
              setSelectedCategoryId(catId);
              const first = ALL_CAREERS.find((c) => c.categoryId === catId);
              if (first) setSelectedCareerId(first.id);
              setActiveTab('jobs-to-exams');
              triggerMascot('pulling', 'Filtered directory to your chosen career sector!');
            }}
            onOpenCareer={handleOpenCareerFromAnywhere}
            onRequestExam={handleRequestExam}
            onSearchActive={handleSearchActive}
          />
        )}

        {activeTab === 'decisions' && (
          <MyDecisionsCartView
            exams={exams}
            careers={ALL_CAREERS}
            profile={state.profile}
            examCart={state.examCart}
            decisions={state.decisions}
            appliedNotes={state.appliedNotes}
            usedAttempts={state.usedAttempts}
            onRemoveFromCart={handleToggleExamCart}
            onOpenExam={handleOpenExam}
            onOpenCareer={handleOpenCareerFromAnywhere}
            onSetDecision={handleSetDecision}
            onDeleteNote={handleDeleteNote}
          />
        )}
      </main>

      {authModals}

      <MascotCompanion
        pose={mascotPose}
        tip={mascotTip}
        paused={mascotPaused}
        fetchRequest={fetchRequest}
        onTogglePause={handleToggleMascotPause}
        onDismissTip={() => setMascotTip(null)}
        onIdleSleep={() => setMascotTip(null)}
        onWakeFromIdle={() => setMascotPose('peeking')}
        onPetPuppy={() =>
          triggerMascot(
            'celebrating',
            "Woof! Click any tab, career exam node, or cart button and I'll fetch it!",
            3800,
          )
        }
        onFetchComplete={(nextPose, nextTip) => {
          triggerMascot(nextPose, nextTip ?? mascotTip, 4500);
        }}
      />
    </div>
  );
}
