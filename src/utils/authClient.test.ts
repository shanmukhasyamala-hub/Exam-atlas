import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createGuestUser,
  formatFirebaseAuthError,
  getConfiguredAdminEmail,
  isAdminUser,
  validateEmailInput,
  validateIndianPhoneInput,
  validateOtpCode,
  validatePasswordInput,
} from './authClient';
import type { AuthUser } from '../types/atlas';

test('email and password validation catch malformed inputs accurately', () => {
  assert.equal(validateEmailInput('').valid, false);
  assert.equal(validateEmailInput('not-an-email').valid, false);
  assert.equal(validateEmailInput('student@example.com').valid, true);

  assert.equal(validatePasswordInput('', false).valid, false);
  assert.equal(validatePasswordInput('12345', true).valid, false);
  assert.equal(validatePasswordInput('123456', true).valid, true);
});

test('Indian 10-digit phone and 6-digit OTP validation enforce strict formats', () => {
  assert.equal(validateIndianPhoneInput('12345').valid, false);
  assert.equal(validateIndianPhoneInput('1234567890').valid, false);
  assert.equal(validateIndianPhoneInput('9876543210').valid, true);

  assert.equal(validateOtpCode('123').valid, false);
  assert.equal(validateOtpCode('654321').valid, true);
});

test('formatFirebaseAuthError preserves exact Firebase error codes and messages', () => {
  const err = {
    code: 'auth/unauthorized-domain',
    message: 'Firebase: Error (auth/unauthorized-domain).',
  };
  const formatted = formatFirebaseAuthError(err);
  assert.ok(formatted.includes('auth/unauthorized-domain'));

  const wrongPass = {
    code: 'auth/invalid-credential',
    message: 'Invalid email or password.',
  };
  const formattedWrong = formatFirebaseAuthError(wrongPass);
  assert.ok(formattedWrong.includes('auth/invalid-credential'));
  assert.ok(formattedWrong.includes('Invalid email or password.'));
});

test('Guest user is strictly read-only Guest and never hardcoded Aarav or admin', () => {
  const guest = createGuestUser();
  assert.equal(guest.isGuest, true);
  assert.equal(guest.provider, 'guest');
  assert.equal(guest.displayName, 'Guest');
  assert.equal(guest.displayName.toLowerCase().includes('aarav'), false);
  assert.equal(isAdminUser(guest), false);
});

test('isAdminUser never grants access to guest or unconfigured email', () => {
  const adminEmail = getConfiguredAdminEmail();
  const regularUser: AuthUser = {
    uid: 'u-2',
    displayName: 'Reader',
    email: 'reader@example.com',
    provider: 'google',
    isGuest: false,
    createdAt: '2026-12-30',
  };
  assert.equal(isAdminUser(null), false);
  assert.equal(isAdminUser(regularUser), false);

  if (adminEmail) {
    const adminUser: AuthUser = {
      uid: 'u-1',
      displayName: 'Owner',
      email: adminEmail.toUpperCase(),
      provider: 'password',
      isGuest: false,
      createdAt: '2026-12-30',
    };
    assert.equal(isAdminUser(adminUser), true);
  }
});
