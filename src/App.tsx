import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { INITIAL_EXAMS } from './data/exams';
import { ALL_CAREERS, CAREER_CATEGORIES } from './data/categories';
import type {
  AlertNotification,
  AppModeTab,
  AppliedNote,
  AuthUser,
  CareerRole,
  DecisionStatus,
  ExamRecord,
  MascotFetchRequest,
  MascotPose,
  PersistedAtlasState,
  UserProfile,
} from './types/atlas';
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
import { LandingPage } from './components/LandingPage';
import { TopNavbar } from './components/TopNavbar';
import { EligibilityStrip } from './components/EligibilityStrip';
import { JobsToExamsView } from './components/JobsToExamsView';
import { ExamsToJobsView } from './components/ExamsToJobsView';
import { AllCategoriesView } from './components/AllCategoriesView';
import { MyDecisionsCartView } from './components/MyDecisionsCartView';
import { AdminEditorView } from './components/AdminEditorView';
import { MascotCompanion } from './components/MascotCompanion';
import { AuthModal } from './components/AuthModal';
import { AccountDetailsModal } from './components/AccountDetailsModal';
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
  const [pendingEntry, setPendingEntry] = useState<{
    tab?: AppModeTab;
    categoryId?: string;
  } | null>(null);

  const [state, setState] = useState<PersistedAtlasState>(() => atlasRepository.load());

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

  // Merge base exams with Admin Editor overrides (including live flowchartTree overrides)
  const exams: ExamRecord[] = useMemo(() => {
    return INITIAL_EXAMS.map((base) => {
      const override = state.examOverrides[base.id];
      if (!override) return base;
      return {
        ...base,
        ...override,
        eligibility: override.eligibility
          ? { ...base.eligibility, ...override.eligibility }
          : base.eligibility,
        flowchart: override.flowchart ?? base.flowchart,
        flowchartTree: override.flowchartTree ?? base.flowchartTree,
      };
    });
  }, [state.examOverrides]);

  // Live eligibility count across all 360+ roles
  const eligibleCareersCount = useMemo(() => {
    return ALL_CAREERS.filter((c) => evaluateCareerEligibility(state.profile, c).eligible).length;
  }, [state.profile]);

  // Live countdown alerts (30d / 7d / 1d) + any live preview test alerts
  const alerts: AlertNotification[] = useMemo(() => {
    const autoAlerts = generateExamAlerts({
      exams,
      examCart: state.examCart,
      decisions: state.decisions,
      appliedNotes: state.appliedNotes,
      readAlertIds: state.readAlertIds,
      dismissedAlertIds: state.dismissedAlertIds,
    });
    const customAlerts = state.customTestAlerts
      .filter((a) => !state.dismissedAlertIds.includes(a.id))
      .map((a) => ({
        ...a,
        read: state.readAlertIds.includes(a.id) || a.read,
      }));
    return [...customAlerts, ...autoAlerts];
  }, [
    exams,
    state.examCart,
    state.decisions,
    state.appliedNotes,
    state.readAlertIds,
    state.dismissedAlertIds,
    state.customTestAlerts,
  ]);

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
        label: 'All 20 Categories',
        tip: 'Browsing all 20 Indian career domains — jump straight into any field!',
        pose: 'pointing',
      },
      decisions: {
        label: 'My Decisions & Cart',
        tip: 'Here are your saved decisions, exam cart countdowns, and applied notes.',
        pose: 'holding',
      },
      admin: {
        label: 'Admin Editor',
        tip: 'Verification studio ready — admins can edit live dates & tree marks.',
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
    setState((prev) => ({ ...prev, profile }));
    triggerMascot(
      'holding',
      `Eligibility updated for Age ${profile.age} · ${profile.qualification} · ${profile.category}.`,
      4000,
    );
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
    triggerMascot('pointing', `Exploring ${exam.shortName} — check unlocked jobs and sample questions below!`);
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

  const handleFlagOutdated = (
    targetType: 'career' | 'exam',
    targetId: string,
    targetTitle: string,
    note: string,
  ) => {
    setState((prev) => ({
      ...prev,
      flaggedIssues: [
        {
          id: `flag-${Date.now()}`,
          targetType,
          targetId,
          targetTitle,
          note,
          createdAt: new Date().toISOString().slice(0, 10),
          resolved: false,
        },
        ...prev.flaggedIssues,
      ],
    }));
    triggerMascot('holding', 'Flag logged for the Admin Editor review queue!');
  };

  const handleSaveExamOverride = (examId: string, patch: Partial<ExamRecord>) => {
    setState((prev) => ({
      ...prev,
      examOverrides: {
        ...prev.examOverrides,
        [examId]: {
          ...(prev.examOverrides[examId] ?? {}),
          ...patch,
        },
      },
    }));
    triggerMascot('holding', 'Exam record updated & Last Verified badge refreshed!');
  };

  const handleResolveFlag = (flagId: string) => {
    setState((prev) => ({
      ...prev,
      flaggedIssues: prev.flaggedIssues.map((f) =>
        f.id === flagId ? { ...f, resolved: true } : f,
      ),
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
        onToggleMascotPause={handleToggleMascotPause}
        onSelectTab={handleSelectTab}
        onGoHome={() => setStage('landing')}
        onOpenAuth={handleOpenAuth}
        onEditEligibility={handleEditEligibility}
        onOpenAccountDetails={() => setAccountDetailsOpen(true)}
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
            onFlagOutdated={handleFlagOutdated}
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
            onSelectExam={handleSelectExam}
            onSearchActive={handleSearchActive}
            onSetDecision={handleSetDecision}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
            onToggleExamCart={handleToggleExamCart}
            onSelectUnlockedCareer={handleOpenCareerFromAnywhere}
            onFlagOutdated={handleFlagOutdated}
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
            onOpenCategory={(catId) => {
              setSelectedCategoryId(catId);
              const first = ALL_CAREERS.find((c) => c.categoryId === catId);
              if (first) setSelectedCareerId(first.id);
              setActiveTab('jobs-to-exams');
              triggerMascot('pulling', 'Filtered directory to your chosen career domain!');
            }}
            onOpenCareer={handleOpenCareerFromAnywhere}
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
            onRemoveFromCart={handleToggleExamCart}
            onOpenExam={handleOpenExam}
            onOpenCareer={handleOpenCareerFromAnywhere}
            onSetDecision={handleSetDecision}
            onDeleteNote={handleDeleteNote}
          />
        )}

        {activeTab === 'admin' && (
          <AdminEditorView
            exams={exams}
            flaggedIssues={state.flaggedIssues}
            authUser={authUser}
            onRequestSignIn={() => handleOpenAuth('signin')}
            onFlagOutdated={handleFlagOutdated}
            onSaveExamOverride={handleSaveExamOverride}
            onResolveFlag={handleResolveFlag}
            onStartOfficialScan={() =>
              triggerMascot('curious', 'Sniffing official portals for recent exam date or rule updates...', 15000)
            }
            onFinishOfficialScan={(found) =>
              triggerMascot(
                found > 0 ? 'holding' : 'peeking',
                found > 0
                  ? `Found ${found} proposed official update(s) — review side-by-side before approving!`
                  : 'Official scan finished.',
              )
            }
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
