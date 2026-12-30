import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getConfiguredAdminEmail,
  getUserInitials,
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
  assert.equal(validateEmailInput('student@iitb.ac.in').valid, true);

  assert.equal(validatePasswordInput('12345', true).valid, false);
  assert.equal(validatePasswordInput('123456', true).valid, true);
  assert.equal(validatePasswordInput('', false).valid, false);
});

test('Indian 10-digit phone and 6-digit OTP validation enforce strict formats', () => {
  assert.equal(validateIndianPhoneInput('12345').valid, false);
  assert.equal(validateIndianPhoneInput('1234567890').valid, false); // does not start with 6-9
  assert.equal(validateIndianPhoneInput('9876543210').valid, true);

  assert.equal(validateOtpCode('1234').valid, false);
  assert.equal(validateOtpCode('123456').valid, true);
});

test('isAdminUser grants access exclusively to configured VITE_ADMIN_EMAIL', () => {
  const adminEmail = getConfiguredAdminEmail();
  const admin: AuthUser = {
    uid: 'admin-1',
    displayName: 'Atlas Admin',
    email: adminEmail,
    provider: 'password',
    isGuest: false,
    createdAt: '2026-12-30',
  };
  const regular: AuthUser = {
    uid: 'user-2',
    displayName: 'Riya Verma',
    email: 'riya@example.com',
    provider: 'google',
    isGuest: false,
    createdAt: '2026-12-30',
  };
  const guest: AuthUser = {
    uid: 'guest',
    displayName: 'Guest Reader',
    email: adminEmail,
    provider: 'guest',
    isGuest: true,
    createdAt: '2026-12-30',
  };

  assert.equal(isAdminUser(admin), true);
  assert.equal(isAdminUser(regular), false);
  assert.equal(isAdminUser(guest), false);
  assert.equal(isAdminUser(null), false);
  assert.equal(getUserInitials(regular), 'RV');
});
