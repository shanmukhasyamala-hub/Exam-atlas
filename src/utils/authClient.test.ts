import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createGuestUser,
  formatFirebaseAuthError,
  getUserInitials,
  validateEmailInput,
  validateIndianPhoneInput,
  validateOtpCode,
  validatePasswordInput,
} from './authClient';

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
  assert.equal(validateOtpCode('482910').valid, true);
});

test('formatFirebaseAuthError preserves exact Firebase error codes and messages', () => {
  const popupErr = {
    code: 'auth/popup-blocked',
    message: 'Firebase: Error (auth/popup-blocked).',
  };
  assert.equal(formatFirebaseAuthError(popupErr), 'Firebase: Error (auth/popup-blocked).');

  const invalidCred = {
    code: 'auth/invalid-credential',
    message: 'The supplied auth credential is incorrect.',
  };
  assert.equal(
    formatFirebaseAuthError(invalidCred),
    'auth/invalid-credential: The supplied auth credential is incorrect.',
  );

  const rawErr = new Error('auth/configuration-not-found: Missing key');
  assert.equal(formatFirebaseAuthError(rawErr), 'auth/configuration-not-found: Missing key');
});

test('Guest user is strictly read-only Guest and never hardcoded Aarav', () => {
  const guest = createGuestUser();
  assert.equal(guest.isGuest, true);
  assert.equal(guest.provider, 'guest');
  assert.equal(guest.displayName, 'Guest');
  assert.equal(guest.email, null);
  assert.equal(guest.photoURL, null);
  assert.notEqual(guest.displayName.toLowerCase(), 'aarav');
  assert.equal(getUserInitials(guest), 'GU');
});
