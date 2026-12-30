import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  RecaptchaVerifier,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type ConfirmationResult,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  auth,
  getFirebaseConfigError,
  googleProvider,
} from '../lib/firebase';
import type {
  AuthProviderType,
  AuthUser,
  PersistedAtlasState,
} from '../types/atlas';
import { DEFAULT_PERSISTED_STATE, DEFAULT_USER_PROFILE } from './storage';

const LEGACY_AUTH_SESSION_KEY = 'exam_atlas_auth_session_v1';
const LEGACY_LOCAL_USERS_KEY = 'exam_atlas_local_accounts_v1';
const USER_VAULT_PREFIX = 'exam_atlas_user_vault_v1:';

export interface AuthValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Purges any legacy mock/demo auth keys from localStorage so stale fake sessions
 * can never reappear after upgrading to real Firebase Auth.
 */
export function purgeLegacyMockAuthStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LEGACY_AUTH_SESSION_KEY);
    window.localStorage.removeItem(LEGACY_LOCAL_USERS_KEY);
  } catch {
    // Ignore storage access restrictions
  }
}

/**
 * Reads configured admin email from VITE_ADMIN_EMAIL env var.
 */
export function getConfiguredAdminEmail(): string {
  const envVal =
    typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_ADMIN_EMAIL;
  return (envVal && envVal.trim()) || '';
}

/**
 * Checks whether the current real signed-in Firebase user matches VITE_ADMIN_EMAIL.
 */
export function isAdminUser(user: AuthUser | null): boolean {
  if (!user || user.isGuest || !user.email) return false;
  const adminEmail = getConfiguredAdminEmail();
  if (!adminEmail) return false;
  return user.email.trim().toLowerCase() === adminEmail.trim().toLowerCase();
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

/**
 * Formats any Firebase Auth error so the exact error code and message are always
 * visible verbatim to the user inside the error banner — never hidden or swallowed.
 */
export function formatFirebaseAuthError(err: unknown): string {
  if (err && typeof err === 'object') {
    const code = 'code' in err && typeof (err as { code?: unknown }).code === 'string'
      ? (err as { code: string }).code
      : '';
    const message = 'message' in err && typeof (err as { message?: unknown }).message === 'string'
      ? (err as { message: string }).message
      : '';

    if (code && message) {
      if (code === 'auth/unauthorized-domain' && typeof window !== 'undefined') {
        return `${code}: ${message} (Add "${window.location.hostname}" under Firebase Console -> Authentication -> Settings -> Authorized domains.)`;
      }
      return message.includes(code) ? message : `${code}: ${message}`;
    }
    if (message) return message;
    if (code) return code;
  }
  if (typeof err === 'string' && err.trim()) return err;
  return 'auth/unknown-error: An unexpected authentication error occurred.';
}

function resolveProviderType(fbUser: FirebaseUser): AuthProviderType {
  const providerIds = fbUser.providerData.map((p) => p?.providerId).filter(Boolean);
  if (providerIds.includes('google.com')) return 'google';
  if (providerIds.includes('phone')) return 'phone';
  return 'password';
}

/**
 * Maps a real Firebase Auth User object directly into our AuthUser shape.
 * Populates ONLY from the real returned displayName, email, phoneNumber, and photoURL.
 */
export function mapFirebaseUserToAuthUser(fbUser: FirebaseUser): AuthUser {
  const fallbackName =
    fbUser.displayName?.trim() ||
    fbUser.email?.split('@')[0] ||
    fbUser.phoneNumber ||
    'User';

  return {
    uid: fbUser.uid,
    displayName: fallbackName,
    email: fbUser.email ?? null,
    phoneNumber: fbUser.phoneNumber ?? null,
    photoURL: fbUser.photoURL ?? null,
    provider: resolveProviderType(fbUser),
    isGuest: false,
    createdAt: fbUser.metadata.creationTime ?? new Date().toISOString(),
  };
}

/**
 * Subscribes strictly to Firebase onAuthStateChanged(auth, ...).
 * Returns an unsubscribe function cleanly.
 */
export function subscribeToFirebaseAuth(
  onUserChange: (user: AuthUser | null) => void,
): () => void {
  if (!auth) {
    onUserChange(null);
    return () => {};
  }
  return onAuthStateChanged(auth, (fbUser) => {
    if (!fbUser) {
      onUserChange(null);
      return;
    }
    onUserChange(mapFirebaseUserToAuthUser(fbUser));
  });
}

function requireFirebaseAuth() {
  if (!auth) {
    throw new Error(
      getFirebaseConfigError() ??
        'auth/configuration-not-found: Firebase Auth is not initialized.',
    );
  }
  return auth;
}

/**
 * Real Google Sign-In via signInWithPopup(auth, googleProvider).
 * Never falls back to a mock user — throws exact Firebase error on failure.
 */
export async function signInWithGoogleFirebase(): Promise<AuthUser> {
  const firebaseAuth = requireFirebaseAuth();
  const credential = await signInWithPopup(firebaseAuth, googleProvider);
  return mapFirebaseUserToAuthUser(credential.user);
}

/**
 * Real Email & Password Sign-In via signInWithEmailAndPassword.
 */
export async function signInWithEmailFirebase(
  email: string,
  password: string,
): Promise<AuthUser> {
  const emailCheck = validateEmailInput(email);
  if (!emailCheck.valid) throw new Error(emailCheck.error);
  const passCheck = validatePasswordInput(password, false);
  if (!passCheck.valid) throw new Error(passCheck.error);

  const firebaseAuth = requireFirebaseAuth();
  const credential = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
  return mapFirebaseUserToAuthUser(credential.user);
}

/**
 * Real Email & Password Sign-Up via createUserWithEmailAndPassword + updateProfile.
 */
export async function createAccountWithEmailFirebase(
  fullName: string,
  email: string,
  password: string,
): Promise<AuthUser> {
  const nameTrimmed = fullName.trim();
  if (nameTrimmed.length < 2) {
    throw new Error('Please enter your full name (at least 2 characters).');
  }
  const emailCheck = validateEmailInput(email);
  if (!emailCheck.valid) throw new Error(emailCheck.error);
  const passCheck = validatePasswordInput(password, true);
  if (!passCheck.valid) throw new Error(passCheck.error);

  const firebaseAuth = requireFirebaseAuth();
  const credential = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
  await updateProfile(credential.user, { displayName: nameTrimmed });
  await credential.user.reload();

  const refreshed = firebaseAuth.currentUser ?? credential.user;
  return {
    ...mapFirebaseUserToAuthUser(refreshed),
    displayName: refreshed.displayName?.trim() || nameTrimmed,
  };
}

/**
 * Real Firebase Password Reset Email.
 */
export async function sendPasswordResetFirebase(email: string): Promise<string> {
  const emailCheck = validateEmailInput(email);
  if (!emailCheck.valid) throw new Error(emailCheck.error);

  const firebaseAuth = requireFirebaseAuth();
  await sendPasswordResetEmail(firebaseAuth, email.trim());
  return `Password reset email sent to ${email.trim()}. Check your inbox (or spam folder).`;
}

/**
 * Real Phone OTP SMS via RecaptchaVerifier + signInWithPhoneNumber.
 */
export async function sendPhoneOtpFirebase(
  countryCode: string,
  digits: string,
  recaptchaContainerId: string,
  existingVerifier?: RecaptchaVerifier | null,
): Promise<{
  confirmationResult: ConfirmationResult;
  verifier: RecaptchaVerifier;
  formattedPhone: string;
}> {
  const cleaned = digits.replace(/\D/g, '');
  if (countryCode === '+91') {
    const check = validateIndianPhoneInput(cleaned);
    if (!check.valid) throw new Error(check.error);
  } else if (cleaned.length < 7 || cleaned.length > 15) {
    throw new Error('Enter a valid mobile phone number.');
  }

  const firebaseAuth = requireFirebaseAuth();

  if (existingVerifier) {
    try {
      existingVerifier.clear();
    } catch {
      // Ignore cleanup error if already cleared
    }
  }

  const verifier = new RecaptchaVerifier(firebaseAuth, recaptchaContainerId, {
    size: 'invisible',
  });

  const e164Phone = `${countryCode}${cleaned}`;
  const formattedPhone =
    countryCode === '+91' && cleaned.length === 10
      ? `${countryCode} ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`
      : `${countryCode} ${cleaned}`;

  try {
    const confirmationResult = await signInWithPhoneNumber(firebaseAuth, e164Phone, verifier);
    return { confirmationResult, verifier, formattedPhone };
  } catch (err) {
    try {
      verifier.clear();
    } catch {
      // Ignore cleanup error
    }
    throw err;
  }
}

/**
 * Real Phone OTP Verification via confirmationResult.confirm(code).
 */
export async function verifyPhoneOtpFirebase(
  confirmationResult: ConfirmationResult,
  otpInput: string,
): Promise<AuthUser> {
  const check = validateOtpCode(otpInput);
  if (!check.valid) throw new Error(check.error);

  const credential = await confirmationResult.confirm(otpInput.trim());
  return mapFirebaseUserToAuthUser(credential.user);
}

/**
 * Real Firebase signOut(auth) — completely clears authentication state.
 */
export async function signOutFirebase(): Promise<void> {
  purgeLegacyMockAuthStorage();
  if (auth) {
    await firebaseSignOut(auth);
  }
}

/**
 * Creates a strictly separate, read-only local Guest marker (never named Aarav or impersonating a real user).
 */
export function createGuestUser(): AuthUser {
  return {
    uid: 'guest-local',
    displayName: 'Guest',
    email: null,
    phoneNumber: null,
    photoURL: null,
    provider: 'guest',
    isGuest: true,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Per-account user vault mirroring users/{uid}/ state cleanly in localStorage.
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

export function getUserInitials(user: AuthUser): string {
  const source = user.displayName?.trim() || user.email?.trim() || user.phoneNumber?.trim() || 'U';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
