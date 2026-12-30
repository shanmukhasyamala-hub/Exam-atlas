import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { LogOut, Mail, Phone, ShieldCheck, User, X } from 'lucide-react';
import type { AuthUser, UserProfile } from '../types/atlas';
import { getUserInitials, isAdminUser } from '../utils/authClient';

interface AccountDetailsModalProps {
  open: boolean;
  user: AuthUser;
  profile: UserProfile;
  cartCount: number;
  decisionsCount: number;
  onClose: () => void;
  onSignOut: () => void;
  onSwitchAccount: () => void;
}

export const AccountDetailsModal: React.FC<AccountDetailsModalProps> = ({
  open,
  user,
  profile,
  cartCount,
  decisionsCount,
  onClose,
  onSignOut,
  onSwitchAccount,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const isAdmin = isAdminUser(user);
  const providerLabel =
    user.provider === 'google'
      ? 'Google Account'
      : user.provider === 'phone'
        ? 'Phone OTP Verified'
        : user.provider === 'password'
          ? 'Email & Password'
          : 'Guest (Local Browser Vault)';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Account Details"
      className="fixed inset-0 z-[58] flex items-center justify-center p-4 bg-[#1C2A39]/40"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-md bg-[#FFFFFF] border border-[#E2DDD3] rounded-2xl p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close account details"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#52606D] hover:text-[#1C2A39] hover:bg-[#F9F7F2] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3.5">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover border border-[#E2DDD3] shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-[#1C2A39] text-[#FFFFFF] flex items-center justify-center font-serif font-bold text-base shrink-0">
              {getUserInitials(user)}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-lg font-serif font-bold text-[#1C2A39] truncate">
              {user.displayName}
            </h2>
            <p className="text-xs text-[#52606D]">{providerLabel}</p>
          </div>
        </div>

        <div className="mt-5 space-y-2.5 text-xs">
          {user.email && (
            <div className="flex items-center gap-2.5 rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] px-3 py-2.5">
              <Mail className="w-3.5 h-3.5 text-[#52606D] shrink-0" />
              <span className="text-[#1C2A39] font-medium truncate">{user.email}</span>
            </div>
          )}

          {user.phoneNumber && (
            <div className="flex items-center gap-2.5 rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] px-3 py-2.5">
              <Phone className="w-3.5 h-3.5 text-[#52606D] shrink-0" />
              <span className="text-[#1C2A39] font-medium tabular-nums">{user.phoneNumber}</span>
            </div>
          )}

          <div className="flex items-center gap-2.5 rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] px-3 py-2.5">
            <User className="w-3.5 h-3.5 text-[#52606D] shrink-0" />
            <span className="text-[#1C2A39] tabular-nums">
              Eligibility: Age {profile.age} · {profile.qualification} · {profile.category}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] p-3 text-center">
              <p className="text-lg font-serif font-bold text-[#1C2A39] tabular-nums">{cartCount}</p>
              <p className="text-[11px] text-[#52606D]">Exams in Cart</p>
            </div>
            <div className="rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] p-3 text-center">
              <p className="text-lg font-serif font-bold text-[#1C2A39] tabular-nums">
                {decisionsCount}
              </p>
              <p className="text-[11px] text-[#52606D]">Tagged Decisions</p>
            </div>
          </div>

          {isAdmin && (
            <div className="flex items-center gap-2 rounded-lg bg-[#E3EADD] border border-[#B5CAA9] px-3 py-2 text-[#2C4A2E] font-medium">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Admin Editor Write Access Enabled</span>
            </div>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-[#E2DDD3] flex items-center justify-between gap-2">
          {user.isGuest ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onSwitchAccount();
              }}
              className="flex-1 px-4 py-2 rounded-lg bg-[#1C2A39] hover:bg-[#2A3D52] text-[#FFFFFF] text-xs font-medium cursor-pointer"
            >
              Sign In to Sync Account
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onSignOut();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E5CACA] bg-[#F5E6E6] hover:bg-[#edd7d7] text-[#8C2D32] text-xs font-medium cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] hover:border-[#1C2A39] text-[#1C2A39] text-xs font-medium cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
