import type { AuthUser, PersistedAtlasState } from '../types/atlas';
import { DEFAULT_PERSISTED_STATE, DEFAULT_USER_PROFILE } from './storage';

const AUTH_SESSION_KEY = 'exam_atlas_auth_session_v1';
const LOCAL_USERS_KEY = 'exam_atlas_local_accounts_v1';
const USER_VAULT_PREFIX = 'exam_atlas_user_vault_v1:';

interface StoredLocalAccount {
  uid: string;
  displayName: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface AuthValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Reads configured admin email from VITE_ADMIN_EMAIL env var (defaults cleanly for local preview).
 */
export function getConfiguredAdminEmail(): string {
  const envVal =
    typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_ADMIN_EMAIL;
  return (envVal && envVal.trim()) || 'admin@examatlas.in';
}

/**
 * Checks whether the current signed-in user matches the configured VITE_ADMIN_EMAIL.
 */
export function isAdminUser(user: AuthUser | null): boolean {
  if (!user || user.isGuest || !user.email) return false;
  return user.email.trim().toLowerCase() === getConfiguredAdminEmail().trim().toLowerCase();
}

export function validateEmailInput(email: string): AuthValidationResult {
  const trimmed = email.trim();
  if (!trimmed) return { valid: false, error: 'Please enter your email address.' };
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!pattern.test(trimmed)) {
    return { valid: false, error: 'Please enter a valid email address (e.g., name@domain.com).' };
  }
  return { valid: true };
}

export function validatePasswordInput(password: string, isSignUp: boolean): AuthValidationResult {
  if (!password) return { valid: false, error: 'Please enter your password.' };
  if (isSignUp && password.length < 6) {
    return { valid: false, error: 'Password must be at least 6 characters long.' };
  }
  return { valid: true };
}

export function validateIndianPhoneInput(digits: string): AuthValidationResult {
  const cleaned = digits.replace(/\D/g, '');
  if (cleaned.length !== 10) {
    return { valid: false, error: 'Enter a valid 10-digit mobile number (e.g., 9876543210).' };
  }
  if (!/^[6-9]\d{9}$/.test(cleaned)) {
    return { valid: false, error: 'Indian mobile numbers should start with 6, 7, 8, or 9.' };
  }
  return { valid: true };
}

export function validateOtpCode(code: string): AuthValidationResult {
  const cleaned = code.replace(/\D/g, '');
  if (cleaned.length !== 6) {
    return { valid: false, error: 'Enter the 6-digit verification OTP sent to your phone.' };
  }
  return { valid: true };
}

function simpleLocalHash(raw: string): string {
  // Deterministic lightweight hash for local preview accounts (never used for production server auth)
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `lh_${(h >>> 0).toString(16)}`;
}

function loadLocalAccounts(): StoredLocalAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalAccounts(accounts: StoredLocalAccount[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore quota limits
  }
}

export function loadPersistedAuthUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function savePersistedAuthUser(user: AuthUser | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!user) {
      window.localStorage.removeItem(AUTH_SESSION_KEY);
    } else {
      window.localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(user));
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Per-account user vault mirroring users/{uid}/ state cleanly in localStorage
 * when offline or running in local preview mode.
 */
export function loadUserVaultState(uid: string): PersistedAtlasState {
  if (typeof window === 'undefined') return DEFAULT_PERSISTED_STATE;
  try {
    const raw = window.localStorage.getItem(`${USER_VAULT_PREFIX}${uid}`);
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
      readAlertIds: Array.isArray(parsed.readAlertIds) ? parsed.readAlertIds : [],
      dismissedAlertIds: Array.isArray(parsed.dismissedAlertIds) ? parsed.dismissedAlertIds : [],
      customTestAlerts: Array.isArray(parsed.customTestAlerts) ? parsed.customTestAlerts : [],
      flaggedIssues: Array.isArray(parsed.flaggedIssues) ? parsed.flaggedIssues : [],
      browserNotificationsEnabled: Boolean(parsed.browserNotificationsEnabled),
    };
  } catch {
    return DEFAULT_PERSISTED_STATE;
  }
}

export function saveUserVaultState(uid: string, state: PersistedAtlasState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${USER_VAULT_PREFIX}${uid}`, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function createGuestUser(): AuthUser {
  return {
    uid: 'guest-local',
    displayName: 'Guest Reader',
    email: null,
    phoneNumber: null,
    photoURL: null,
    provider: 'guest',
    isGuest: true,
    createdAt: new Date().toISOString(),
  };
}

export async function signInWithGoogleLocal(): Promise<AuthUser> {
  await new Promise((r) => setTimeout(r, 380));
  const user: AuthUser = {
    uid: 'google-reader-01',
    displayName: 'Aarav Sharma',
    email: 'aarav.sharma@examatlas.in',
    photoURL: null,
    provider: 'google',
    isGuest: false,
    createdAt: new Date().toISOString(),
  };
  savePersistedAuthUser(user);
  return user;
}

export async function createAccountWithEmailLocal(
  fullName: string,
  email: string,
  password: string,
): Promise<{ user?: AuthUser; error?: string }> {
  const nameTrimmed = fullName.trim();
  if (nameTrimmed.length < 2) {
    return { error: 'Please enter your full name (at least 2 characters).' };
  }
  const emailCheck = validateEmailInput(email);
  if (!emailCheck.valid) return { error: emailCheck.error };
  const passCheck = validatePasswordInput(password, true);
  if (!passCheck.valid) return { error: passCheck.error };

  await new Promise((r) => setTimeout(r, 360));

  const normalizedEmail = email.trim().toLowerCase();
  const accounts = loadLocalAccounts();
  if (accounts.some((a) => a.email === normalizedEmail)) {
    return {
      error: 'An account with this email already exists. Switch to Sign In instead.',
    };
  }

  const uid = `email-${simpleLocalHash(normalizedEmail)}`;
  const createdAt = new Date().toISOString();
  accounts.push({
    uid,
    displayName: nameTrimmed,
    email: normalizedEmail,
    passwordHash: simpleLocalHash(password),
    createdAt,
  });
  saveLocalAccounts(accounts);

  const user: AuthUser = {
    uid,
    displayName: nameTrimmed,
    email: normalizedEmail,
    provider: 'password',
    isGuest: false,
    createdAt,
  };
  savePersistedAuthUser(user);
  return { user };
}

export async function signInWithEmailLocal(
  email: string,
  password: string,
): Promise<{ user?: AuthUser; error?: string }> {
  const emailCheck = validateEmailInput(email);
  if (!emailCheck.valid) return { error: emailCheck.error };
  const passCheck = validatePasswordInput(password, false);
  if (!passCheck.valid) return { error: passCheck.error };

  await new Promise((r) => setTimeout(r, 340));

  const normalizedEmail = email.trim().toLowerCase();

  // Built-in admin demo account so owners can verify Admin Editor gating effortlessly
  const adminEmail = getConfiguredAdminEmail().toLowerCase();
  if (normalizedEmail === adminEmail) {
    if (password !== 'atlas2027') {
      return { error: 'Incorrect password for this account. Try again or use Forgot Password.' };
    }
    const adminUser: AuthUser = {
      uid: 'admin-owner-01',
      displayName: 'Atlas Admin',
      email: adminEmail,
      provider: 'password',
      isGuest: false,
      createdAt: new Date().toISOString(),
    };
    savePersistedAuthUser(adminUser);
    return { user: adminUser };
  }

  const accounts = loadLocalAccounts();
  const match = accounts.find((a) => a.email === normalizedEmail);
  if (!match) {
    return {
      error: 'No account found for this email. Click "Create Account" to register in seconds.',
    };
  }
  if (match.passwordHash !== simpleLocalHash(password)) {
    return { error: 'Wrong password. Double-check your password or click "Forgot Password?".' };
  }

  const user: AuthUser = {
    uid: match.uid,
    displayName: match.displayName,
    email: match.email,
    provider: 'password',
    isGuest: false,
    createdAt: match.createdAt,
  };
  savePersistedAuthUser(user);
  return { user };
}

export async function sendPasswordResetLocal(email: string): Promise<{ ok: boolean; message: string }> {
  const emailCheck = validateEmailInput(email);
  if (!emailCheck.valid) {
    return { ok: false, message: emailCheck.error ?? 'Enter a valid email first.' };
  }
  await new Promise((r) => setTimeout(r, 280));
  return {
    ok: true,
    message: `Password reset instructions sent to ${email.trim()}. Check your inbox (or spam folder).`,
  };
}

export const DEMO_PHONE_OTP = '123456';

export async function sendPhoneOtpLocal(
  countryCode: string,
  digits: string,
): Promise<{ ok: boolean; formattedPhone?: string; demoOtp?: string; error?: string }> {
  const check = validateIndianPhoneInput(digits);
  if (!check.valid) return { ok: false, error: check.error };
  await new Promise((r) => setTimeout(r, 340));
  const cleaned = digits.replace(/\D/g, '');
  return {
    ok: true,
    formattedPhone: `${countryCode} ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`,
    demoOtp: DEMO_PHONE_OTP,
  };
}

export async function verifyPhoneOtpLocal(
  formattedPhone: string,
  otpInput: string,
  expectedOtp = DEMO_PHONE_OTP,
): Promise<{ user?: AuthUser; error?: string }> {
  const check = validateOtpCode(otpInput);
  if (!check.valid) return { error: check.error };
  await new Promise((r) => setTimeout(r, 300));
  if (otpInput.trim() !== expectedOtp) {
    return { error: 'Invalid or expired OTP code. Please check the 6-digit code and try again.' };
  }
  const cleanDigits = formattedPhone.replace(/\D/g, '');
  const user: AuthUser = {
    uid: `phone-${cleanDigits}`,
    displayName: `Reader (${cleanDigits.slice(-4)})`,
    phoneNumber: formattedPhone,
    provider: 'phone',
    isGuest: false,
    createdAt: new Date().toISOString(),
  };
  savePersistedAuthUser(user);
  return { user };
}

export function getUserInitials(user: AuthUser): string {
  const parts = user.displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
