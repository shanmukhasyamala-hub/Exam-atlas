import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ConfirmationResult, RecaptchaVerifier } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  Phone,
  X,
} from 'lucide-react';
import type { AuthUser } from '../types/atlas';
import {
  createAccountWithEmailFirebase,
  createGuestUser,
  formatFirebaseAuthError,
  sendPasswordResetFirebase,
  sendPhoneOtpFirebase,
  signInWithEmailFirebase,
  signInWithGoogleFirebase,
  verifyPhoneOtpFirebase,
} from '../utils/authClient';
import { BrandLogo } from './BrandLogo';

interface AuthModalProps {
  open: boolean;
  initialMode?: 'signin' | 'signup';
  onClose: () => void;
  onAuthSuccess: (user: AuthUser) => void;
  onContinueAsGuest: (guestUser: AuthUser) => void;
  onAuthActivity?: (tip: string) => void;
  onAuthError?: (message: string) => void;
}

const RECAPTCHA_CONTAINER_ID = 'exam-atlas-recaptcha-container';

const GoogleGMark: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  initialMode = 'signin',
  onClose,
  onAuthSuccess,
  onContinueAsGuest,
  onAuthActivity,
  onAuthError,
}) => {
  const [methodTab, setMethodTab] = useState<'email' | 'phone'>('email');
  const [emailMode, setEmailMode] = useState<'signin' | 'signup'>(initialMode);

  // Email & password fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Real Firebase Phone OTP state
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [otpSentTo, setOtpSentTo] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);
  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const verifierRef = useRef<RecaptchaVerifier | null>(null);

  // Loading & feedback banners
  const [busyAction, setBusyAction] = useState<'google' | 'email' | 'phone' | 'reset' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const clearRecaptcha = () => {
    if (verifierRef.current) {
      try {
        verifierRef.current.clear();
      } catch {
        // Ignore cleanup errors if already destroyed
      }
      verifierRef.current = null;
    }
    confirmationRef.current = null;
  };

  useEffect(() => {
    if (open) {
      setEmailMode(initialMode);
      setErrorMsg(null);
      setInfoMsg(null);
      onAuthActivity?.('Sign in with Google, Email, or Phone OTP to keep your Exam Cart synced.');
    } else {
      clearRecaptcha();
      setOtpSentTo(null);
      setOtpInput('');
      setResendSeconds(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialMode]);

  useEffect(() => {
    return () => {
      clearRecaptcha();
    };
  }, []);

  // Countdown timer for Resend OTP
  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setInterval(() => {
      setResendSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

  // Esc key closes modal
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const reportError = (err: unknown) => {
    const formatted = formatFirebaseAuthError(err);
    setErrorMsg(formatted);
    setInfoMsg(null);
    onAuthError?.(formatted);
  };

  const handleGoogleSignIn = async () => {
    setBusyAction('google');
    setErrorMsg(null);
    setInfoMsg(null);
    onAuthActivity?.('Opening Google Sign-In popup...');
    try {
      const user = await signInWithGoogleFirebase();
      onAuthSuccess(user);
      onClose();
    } catch (err: unknown) {
      reportError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('email');
    setErrorMsg(null);
    setInfoMsg(null);
    onAuthActivity?.(
      emailMode === 'signup'
        ? 'Creating your Exam Atlas account...'
        : 'Signing in with Firebase Auth...',
    );

    try {
      const user =
        emailMode === 'signup'
          ? await createAccountWithEmailFirebase(fullName, email, password)
          : await signInWithEmailFirebase(email, password);
      onAuthSuccess(user);
      onClose();
    } catch (err: unknown) {
      reportError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleForgotPassword = async () => {
    setBusyAction('reset');
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const msg = await sendPasswordResetFirebase(email);
      setInfoMsg(msg);
      onAuthActivity?.('Password reset link sent to your email.');
    } catch (err: unknown) {
      reportError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusyAction('phone');
    setErrorMsg(null);
    setInfoMsg(null);
    onAuthActivity?.('Sending SMS verification OTP via Firebase Auth...');
    try {
      const res = await sendPhoneOtpFirebase(
        countryCode,
        phoneDigits,
        RECAPTCHA_CONTAINER_ID,
        verifierRef.current,
      );
      verifierRef.current = res.verifier;
      confirmationRef.current = res.confirmationResult;
      setOtpSentTo(res.formattedPhone);
      setOtpInput('');
      setResendSeconds(30);
      setInfoMsg(`6-digit SMS verification OTP sent to ${res.formattedPhone}.`);
      onAuthActivity?.('OTP sent! Enter the 6-digit SMS code to verify.');
    } catch (err: unknown) {
      reportError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationRef.current) {
      reportError(new Error('auth/missing-verification-id: Please request a new OTP code first.'));
      return;
    }
    setBusyAction('phone');
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const user = await verifyPhoneOtpFirebase(confirmationRef.current, otpInput);
      clearRecaptcha();
      onAuthSuccess(user);
      onClose();
    } catch (err: unknown) {
      reportError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleGuestContinue = () => {
    clearRecaptcha();
    onContinueAsGuest(createGuestUser());
    onClose();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to Exam Atlas"
      data-testid="auth-modal"
      className="fixed inset-0 z-[58] flex items-center justify-center p-4 bg-[#1C2A39]/40 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-md bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl p-6 sm:p-7 my-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#52606D] hover:text-[#1C2A39] hover:bg-[#F9F7F2] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <BrandLogo size={46} />
          <h2 className="mt-3 text-xl font-serif font-bold text-[#1C2A39]">
            Welcome to Exam Atlas
          </h2>
          <p className="mt-1 text-xs text-[#52606D] max-w-xs leading-relaxed">
            Sign in to save your eligibility profile, exam cart, decisions, and applied notes.
          </p>
        </div>

        {/* Exact Firebase Auth Error Banner (soft muted rose #F5E6E6) */}
        {errorMsg && (
          <div
            role="alert"
            data-testid="auth-error-banner"
            className="mt-4 rounded-lg bg-[#F5E6E6] border border-[#E5CACA] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#8C2D32]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed break-words">{errorMsg}</p>
          </div>
        )}

        {infoMsg && (
          <div
            role="status"
            data-testid="auth-info-banner"
            className="mt-4 rounded-lg bg-[#E3EADD] border border-[#B5CAA9] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#2C4A2E]"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{infoMsg}</p>
          </div>
        )}

        {/* Continue with Google (real signInWithPopup) */}
        <button
          type="button"
          data-testid="auth-google-btn"
          disabled={busyAction !== null}
          onClick={handleGoogleSignIn}
          className="mt-5 w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#E2DDD3] hover:border-[#1C2A39] text-sm font-medium text-[#1C2A39] transition-colors disabled:opacity-60 cursor-pointer"
        >
          {busyAction === 'google' ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#1C2A39]" />
          ) : (
            <GoogleGMark />
          )}
          <span>Continue with Google</span>
        </button>

        {/* Hairline Divider */}
        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E2DDD3]" />
          <span className="text-[11px] font-medium text-[#52606D]">or continue with</span>
          <div className="h-px flex-1 bg-[#E2DDD3]" />
        </div>

        {/* Method Tabs: Email & Password vs Phone Number (OTP) */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#F9F7F2] border border-[#E2DDD3]">
          <button
            type="button"
            data-testid="auth-tab-email"
            onClick={() => {
              setMethodTab('email');
              setErrorMsg(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              methodTab === 'email'
                ? 'bg-[#1C2A39] text-[#FFFFFF]'
                : 'text-[#52606D] hover:text-[#1C2A39]'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Email &amp; Password</span>
          </button>
          <button
            type="button"
            data-testid="auth-tab-phone"
            onClick={() => {
              setMethodTab('phone');
              setErrorMsg(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              methodTab === 'phone'
                ? 'bg-[#1C2A39] text-[#FFFFFF]'
                : 'text-[#52606D] hover:text-[#1C2A39]'
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Phone OTP</span>
          </button>
        </div>

        {/* Email & Password Form */}
        {methodTab === 'email' && (
          <form onSubmit={handleEmailSubmit} className="mt-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div className="inline-flex items-center gap-3">
                <button
                  type="button"
                  data-testid="auth-mode-signin"
                  onClick={() => {
                    setEmailMode('signin');
                    setErrorMsg(null);
                  }}
                  className={`pb-1 font-semibold border-b-2 transition-colors cursor-pointer ${
                    emailMode === 'signin'
                      ? 'text-[#1C2A39] border-[#1C2A39]'
                      : 'text-[#52606D] border-transparent hover:text-[#1C2A39]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  data-testid="auth-mode-signup"
                  onClick={() => {
                    setEmailMode('signup');
                    setErrorMsg(null);
                  }}
                  className={`pb-1 font-semibold border-b-2 transition-colors cursor-pointer ${
                    emailMode === 'signup'
                      ? 'text-[#1C2A39] border-[#1C2A39]'
                      : 'text-[#52606D] border-transparent hover:text-[#1C2A39]'
                  }`}
                >
                  Create Account
                </button>
              </div>
              {emailMode === 'signin' && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleForgotPassword}
                  className="text-[11px] font-medium text-[#52606D] hover:text-[#1C2A39] hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              )}
            </div>

            {emailMode === 'signup' && (
              <label className="block">
                <span className="text-xs font-medium text-[#1C2A39]">Full Name</span>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  onFocus={() =>
                    onAuthActivity?.('Enter your name so we can personalize your handbook.')
                  }
                  placeholder="Enter your full name"
                  className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] px-3 py-2 text-sm text-[#1C2A39] focus:bg-[#FFFFFF] focus:border-[#1C2A39] focus:outline-none"
                />
              </label>
            )}

            <label className="block">
              <span className="text-xs font-medium text-[#1C2A39]">Email Address</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onFocus={() => onAuthActivity?.('Listening quietly while you enter your email...')}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] px-3 py-2 text-sm text-[#1C2A39] focus:bg-[#FFFFFF] focus:border-[#1C2A39] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#1C2A39]">Password</span>
              <div className="relative mt-1">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    emailMode === 'signup' ? 'At least 6 characters' : 'Enter your password'
                  }
                  className="w-full rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] pl-3 pr-10 py-2 text-sm text-[#1C2A39] focus:bg-[#FFFFFF] focus:border-[#1C2A39] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#52606D] hover:text-[#1C2A39] p-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            <button
              type="submit"
              data-testid="auth-email-submit"
              disabled={busyAction !== null}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1C2A39] hover:bg-[#2A3D52] disabled:opacity-60 text-[#FFFFFF] text-sm font-medium transition-colors cursor-pointer"
            >
              {busyAction === 'email' && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{emailMode === 'signup' ? 'Create Account' : 'Sign In'}</span>
            </button>
          </form>
        )}

        {/* Phone Number (OTP) Form (real Firebase RecaptchaVerifier + signInWithPhoneNumber) */}
        {methodTab === 'phone' && (
          <div className="mt-4">
            {!otpSentTo ? (
              <form onSubmit={handleSendOtp} className="space-y-3">
                <label className="block">
                  <span className="text-xs font-medium text-[#1C2A39]">Mobile Number</span>
                  <div className="mt-1 flex items-center gap-2">
                    <select
                      aria-label="Country code"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] px-2.5 py-2 text-sm font-medium text-[#1C2A39] tabular-nums"
                    >
                      <option value="+91">+91</option>
                      <option value="+1">+1</option>
                      <option value="+44">+44</option>
                      <option value="+971">+971</option>
                    </select>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      data-testid="auth-phone-input"
                      value={phoneDigits}
                      onChange={(e) => setPhoneDigits(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      onFocus={() =>
                        onAuthActivity?.('Enter your 10-digit mobile number to receive an SMS OTP.')
                      }
                      placeholder="9876543210"
                      className="flex-1 rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] px-3 py-2 text-sm text-[#1C2A39] tabular-nums focus:bg-[#FFFFFF] focus:border-[#1C2A39] focus:outline-none"
                    />
                  </div>
                </label>

                <button
                  type="submit"
                  data-testid="auth-send-otp-btn"
                  disabled={busyAction !== null}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1C2A39] hover:bg-[#2A3D52] disabled:opacity-60 text-[#FFFFFF] text-sm font-medium transition-colors cursor-pointer"
                >
                  {busyAction === 'phone' && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Send OTP</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#52606D]">
                  <span className="tabular-nums">Code sent to {otpSentTo}</span>
                  <button
                    type="button"
                    onClick={() => {
                      clearRecaptcha();
                      setOtpSentTo(null);
                      setOtpInput('');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className="font-medium text-[#1C2A39] underline cursor-pointer"
                  >
                    Change Number
                  </button>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-[#1C2A39]">6-Digit Verification OTP</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    data-testid="auth-otp-input"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit SMS code"
                    className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] px-3 py-2.5 text-center tracking-[0.35em] text-base font-bold text-[#1C2A39] tabular-nums focus:bg-[#FFFFFF] focus:border-[#1C2A39] focus:outline-none"
                  />
                </label>

                <button
                  type="submit"
                  data-testid="auth-verify-otp-btn"
                  disabled={busyAction !== null}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1C2A39] hover:bg-[#2A3D52] disabled:opacity-60 text-[#FFFFFF] text-sm font-medium transition-colors cursor-pointer"
                >
                  {busyAction === 'phone' && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Verify OTP &amp; Sign In</span>
                </button>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-[#52606D] tabular-nums">
                    {resendSeconds > 0
                      ? `Resend OTP in ${resendSeconds}s`
                      : 'Did not receive the code?'}
                  </span>
                  <button
                    type="button"
                    disabled={resendSeconds > 0 || busyAction !== null}
                    onClick={() => handleSendOtp()}
                    className="font-medium text-[#1C2A39] hover:underline disabled:opacity-45 cursor-pointer"
                  >
                    Resend OTP
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Invisible reCAPTCHA mount point for Firebase Phone Auth */}
        <div id={RECAPTCHA_CONTAINER_ID} />

        {/* Strictly separate Read-Only Local Guest Mode */}
        <div className="mt-5 pt-4 border-t border-[#E2DDD3] text-center">
          <button
            type="button"
            data-testid="auth-guest-btn"
            onClick={handleGuestContinue}
            className="text-xs font-medium text-[#52606D] hover:text-[#1C2A39] underline underline-offset-2 cursor-pointer"
          >
            Continue as Guest (Read-Only Local Mode)
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
