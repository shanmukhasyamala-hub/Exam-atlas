import type { PersistedAtlasState, UserProfile } from '../types/atlas';

export const STORAGE_KEY = 'exam_atlas_state_v1';

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Student',
  age: 21,
  qualification: 'B.Tech / B.E.',
  isFinalYear: false,
  category: 'General',
  stream: 'Engineering & CS',
};

export const DEFAULT_PERSISTED_STATE: PersistedAtlasState = {
  profile: DEFAULT_USER_PROFILE,
  decisions: {
    'upsc-cse': 'Target 2027',
    'ssc-cgl': 'Considering',
    ias: 'Target 2027',
  },
  appliedNotes: {},
  // Pre-seed two realistic tracked exams (including one closing soon so countdowns & bell badge work immediately)
  examCart: ['upsc-cds', 'upsc-cse', 'ssc-cgl'],
  examOverrides: {},
  usedAttempts: {},
  officialSyncCache: {},
  officialUpdateAlerts: [],
  readAlertIds: [],
  dismissedAlertIds: [],
  customTestAlerts: [],
  browserNotificationsEnabled: false,
};

/**
 * Repository contract designed so localStorage can be swapped cleanly
 * with a Firestore adapter in the future without altering UI components.
 */
export interface AtlasRepository {
  load(): PersistedAtlasState;
  save(state: PersistedAtlasState): void;
  reset(): PersistedAtlasState;
}

export class LocalStorageAtlasRepository implements AtlasRepository {
  load(): PersistedAtlasState {
    if (typeof window === 'undefined') return DEFAULT_PERSISTED_STATE;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_PERSISTED_STATE;
      const parsed = JSON.parse(raw) as Partial<PersistedAtlasState>;
      return {
        ...DEFAULT_PERSISTED_STATE,
        ...parsed,
        profile: {
          ...DEFAULT_USER_PROFILE,
          ...(parsed.profile ?? {}),
        },
        decisions: parsed.decisions ?? DEFAULT_PERSISTED_STATE.decisions,
        appliedNotes: parsed.appliedNotes ?? {},
        examCart: Array.isArray(parsed.examCart) ? parsed.examCart : DEFAULT_PERSISTED_STATE.examCart,
        examOverrides: parsed.examOverrides ?? {},
        usedAttempts: parsed.usedAttempts ?? {},
        officialSyncCache: parsed.officialSyncCache ?? {},
        officialUpdateAlerts: Array.isArray(parsed.officialUpdateAlerts)
          ? parsed.officialUpdateAlerts
          : [],
        readAlertIds: Array.isArray(parsed.readAlertIds) ? parsed.readAlertIds : [],
        dismissedAlertIds: Array.isArray(parsed.dismissedAlertIds) ? parsed.dismissedAlertIds : [],
        customTestAlerts: Array.isArray(parsed.customTestAlerts) ? parsed.customTestAlerts : [],
        browserNotificationsEnabled: Boolean(parsed.browserNotificationsEnabled),
      };
    } catch {
      return DEFAULT_PERSISTED_STATE;
    }
  }

  save(state: PersistedAtlasState): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }

  reset(): PersistedAtlasState {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    return DEFAULT_PERSISTED_STATE;
  }
}

export const atlasRepository: AtlasRepository = new LocalStorageAtlasRepository();
