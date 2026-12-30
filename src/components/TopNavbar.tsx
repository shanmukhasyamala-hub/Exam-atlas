import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  KeyRound,
  LogIn,
  LogOut,
  Menu,
  Pause,
  Play,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { NotificationCenter } from './NotificationCenter';
import type { AlertNotification, AppModeTab, AuthUser, UserProfile } from '../types/atlas';
import { getUserInitials } from '../utils/authClient';

interface TopNavbarProps {
  activeTab: AppModeTab;
  profile: UserProfile;
  authUser: AuthUser | null;
  cartCount: number;
  alerts: AlertNotification[];
  browserNotificationsEnabled: boolean;
  mascotPaused: boolean;
  hasByokKey: boolean;
  onToggleMascotPause: () => void;
  onOpenAiSyncSettings: () => void;
  onSelectTab: (tab: AppModeTab, triggerEl?: HTMLElement | null) => void;
  onGoHome: () => void;
  onOpenAuth: (mode?: 'signin' | 'signup') => void;
  onEditEligibility: () => void;
  onOpenAccountDetails: () => void;
  onSignOut: () => void;
  onToggleBrowserNotifications: () => void;
  onTriggerTestAlert: () => void;
  onMarkAlertRead: (id: string) => void;
  onMarkAllAlertsRead: () => void;
  onDismissAlert: (id: string) => void;
  onOpenExamFromAlert: (examId: string) => void;
  onOpenNotificationPanel?: (triggerEl?: HTMLElement | null) => void;
}

const MODE_TABS: Array<{ id: AppModeTab; label: string }> = [
  { id: 'jobs-to-exams', label: 'Jobs to Exams' },
  { id: 'exams-to-jobs', label: 'Exams to Jobs' },
  { id: 'categories', label: 'All 30 Sectors' },
  { id: 'decisions', label: 'My Decisions & Cart' },
];

export const TopNavbar: React.FC<TopNavbarProps> = ({
  activeTab,
  profile,
  authUser,
  cartCount,
  alerts,
  browserNotificationsEnabled,
  mascotPaused,
  hasByokKey,
  onToggleMascotPause,
  onOpenAiSyncSettings,
  onSelectTab,
  onGoHome,
  onOpenAuth,
  onEditEligibility,
  onOpenAccountDetails,
  onSignOut,
  onToggleBrowserNotifications,
  onTriggerTestAlert,
  onMarkAlertRead,
  onMarkAllAlertsRead,
  onDismissAlert,
  onOpenExamFromAlert,
  onOpenNotificationPanel,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const bellWrapperRef = useRef<HTMLDivElement>(null);
  const profileWrapperRef = useRef<HTMLDivElement>(null);

  const unreadCount = alerts.filter((a) => !a.read).length;
  const isSignedIn = Boolean(authUser && !authUser.isGuest);

  useEffect(() => {
    setPhotoError(false);
  }, [authUser?.photoURL]);

  useEffect(() => {
    if (!notifOpen && !profileOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (notifOpen && bellWrapperRef.current && !bellWrapperRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (
        profileOpen &&
        profileWrapperRef.current &&
        !profileWrapperRef.current.contains(e.target as Node)
      ) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notifOpen, profileOpen]);

  const shortQual =
    profile.qualification === 'B.Tech / B.E.'
      ? 'B.Tech'
      : profile.qualification === 'Graduate (Any)'
        ? 'Grad'
        : profile.qualification === 'Postgraduate'
          ? 'PG'
          : profile.qualification;

  return (
    <header className="sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#E2DDD3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
        {/* Zone 1: Brand Logo */}
        <button
          type="button"
          onClick={onGoHome}
          aria-label="Exam Atlas Home"
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BrandLogo size={34} />
          <span className="font-serif font-bold text-base sm:text-lg text-[#1C2A39] tracking-tight">
            Exam Atlas
          </span>
        </button>

        {/* Zone 2: Desktop Mode Tabs */}
        <nav
          aria-label="Application modes"
          className="hidden lg:flex items-center gap-1"
          role="tablist"
        >
          {MODE_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                data-mascot-target={`tab-${tab.id}`}
                aria-selected={isActive}
                onClick={(e) => onSelectTab(tab.id, e.currentTarget)}
                className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#1C2A39] text-[#FFFFFF]'
                    : 'text-[#52606D] hover:text-[#1C2A39] hover:bg-[#F9F7F2]'
                }`}
              >
                <span>{tab.label}</span>
                {tab.id === 'decisions' && cartCount > 0 && (
                  <span
                    className={`ml-1.5 text-[11px] tabular-nums ${
                      isActive ? 'text-[#E3EADD]' : 'text-[#2C4A2E] font-semibold'
                    }`}
                  >
                    ({cartCount})
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Pause/Wake Dog, Notification Bell & Profile Chip / Sign In */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleMascotPause}
            aria-pressed={mascotPaused}
            title={mascotPaused ? 'Wake the roaming Labrador companion' : 'Rest the roaming Labrador companion'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mascotPaused
                ? 'bg-[#E3EADD] border-[#B5CAA9] text-[#2C4A2E] hover:bg-[#D8E3D0]'
                : 'bg-[#F9F7F2] border-[#E2DDD3] text-[#52606D] hover:border-[#1C2A39] hover:text-[#1C2A39]'
            }`}
          >
            {mascotPaused ? (
              <>
                <Play className="w-3 h-3" />
                <span className="hidden sm:inline">Wake Dog</span>
              </>
            ) : (
              <>
                <Pause className="w-3 h-3" />
                <span className="hidden sm:inline">Pause Dog</span>
              </>
            )}
          </button>

          <div className="relative" ref={bellWrapperRef}>
            <button
              type="button"
              data-mascot-target="notification-bell"
              onClick={(e) => {
                const next = !notifOpen;
                setNotifOpen(next);
                setProfileOpen(false);
                if (next) onOpenNotificationPanel?.(e.currentTarget);
              }}
              aria-label={`Exam notifications, ${unreadCount} unread`}
              aria-expanded={notifOpen}
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] hover:border-[#1C2A39] text-[#1C2A39] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span
                  data-testid="unread-bell-badge"
                  className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#8C2D32] text-[#FFFFFF] text-[10px] font-semibold flex items-center justify-center tabular-nums"
                >
                  {unreadCount}
                </span>
              )}
            </button>

            <NotificationCenter
              open={notifOpen}
              alerts={alerts}
              browserNotificationsEnabled={browserNotificationsEnabled}
              onClose={() => setNotifOpen(false)}
              onToggleBrowserNotifications={onToggleBrowserNotifications}
              onTriggerTestAlert={onTriggerTestAlert}
              onMarkRead={onMarkAlertRead}
              onMarkAllRead={onMarkAllAlertsRead}
              onDismissAlert={onDismissAlert}
              onOpenExam={onOpenExamFromAlert}
            />
          </div>

          {/* Optional AI Sync Settings (BYOK) Trigger — Accessible to both Signed-In & Guest users */}
          <button
            type="button"
            data-testid="navbar-settings-btn"
            onClick={() => {
              setNotifOpen(false);
              setProfileOpen(false);
              onOpenAiSyncSettings();
            }}
            aria-label="AI Sync Settings (Optional Gemini API Key)"
            title={
              hasByokKey
                ? 'AI Sync Settings — Personal Gemini key saved locally'
                : 'AI Sync Settings — Bring your own optional Gemini API key'
            }
            className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] hover:border-[#1C2A39] text-[#1C2A39] transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            {hasByokKey && (
              <span
                data-testid="byok-active-dot"
                className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#2C4A2E] border border-[#FFFFFF]"
              />
            )}
          </button>

          {/* Profile Chip & Dropdown when signed in, or Sign In button when guest/signed-out */}
          {isSignedIn && authUser ? (
            <div className="relative" ref={profileWrapperRef}>
              <button
                type="button"
                data-testid="navbar-profile-chip"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] hover:border-[#1C2A39] text-xs font-medium text-[#1C2A39] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {authUser.photoURL && !photoError ? (
                  <img
                    src={authUser.photoURL}
                    alt={authUser.displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setPhotoError(true)}
                    className="w-6 h-6 rounded-full object-cover border border-[#E2DDD3] shrink-0"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-[#1C2A39] text-[#FFFFFF] text-[10px] font-bold flex items-center justify-center shrink-0">
                    {getUserInitials(authUser)}
                  </span>
                )}
                <span className="hidden sm:inline max-w-[115px] truncate">
                  {authUser.displayName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#52606D]" />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  data-testid="profile-dropdown-menu"
                  className="absolute right-0 mt-2 w-64 bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl shadow-[0_6px_24px_rgba(28,42,57,0.10)] py-2 z-50"
                >
                  <div className="px-3.5 py-2.5 border-b border-[#E2DDD3]">
                    <p className="text-xs font-serif font-bold text-[#1C2A39] truncate">
                      {authUser.displayName}
                    </p>
                    <p className="text-[11px] text-[#52606D] truncate mt-0.5 tabular-nums">
                      {authUser.email ?? authUser.phoneNumber ?? 'Signed-in Reader'}
                    </p>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        onEditEligibility();
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs text-[#1C2A39] hover:bg-[#F9F7F2] flex items-center gap-2 cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#52606D]" />
                      <span>Edit &ldquo;About You&rdquo; Eligibility</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        onSelectTab('decisions');
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs text-[#1C2A39] hover:bg-[#F9F7F2] flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <ShoppingBag className="w-3.5 h-3.5 text-[#52606D]" />
                        <span>My Decisions &amp; Exam Cart</span>
                      </span>
                      {cartCount > 0 && (
                        <span className="text-[11px] font-semibold text-[#2C4A2E] tabular-nums">
                          {cartCount}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        onOpenAiSyncSettings();
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs text-[#1C2A39] hover:bg-[#F9F7F2] flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <KeyRound className="w-3.5 h-3.5 text-[#52606D]" />
                        <span>AI Sync Settings (BYOK)</span>
                      </span>
                      {hasByokKey && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#E3EADD] text-[#2C4A2E]">
                          Saved
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        onOpenAccountDetails();
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs text-[#1C2A39] hover:bg-[#F9F7F2] flex items-center gap-2 cursor-pointer"
                    >
                      <User className="w-3.5 h-3.5 text-[#52606D]" />
                      <span>Account Details</span>
                    </button>
                  </div>

                  <div className="pt-1 border-t border-[#E2DDD3]">
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="dropdown-signout-btn"
                      onClick={() => {
                        setProfileOpen(false);
                        onSignOut();
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#8C2D32] hover:bg-[#F5E6E6]/60 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              data-testid="navbar-signin-btn"
              onClick={() => onOpenAuth('signin')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C2A39] hover:bg-[#2A3D52] text-[#FFFFFF] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] text-[#1C2A39] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E2DDD3] bg-[#FFFFFF] px-4 py-3 space-y-1.5">
          {MODE_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onSelectTab(tab.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-between ${
                  isActive
                    ? 'bg-[#1C2A39] text-[#FFFFFF]'
                    : 'text-[#1C2A39] hover:bg-[#F9F7F2]'
                }`}
              >
                <span>{tab.label}</span>
                {tab.id === 'decisions' && cartCount > 0 && (
                  <span className="text-xs tabular-nums">({cartCount})</span>
                )}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[#E2DDD3] flex items-center justify-between gap-2 text-xs text-[#52606D] tabular-nums">
            <span>
              Profile: {profile.age} · {shortQual} · {profile.category}
            </span>
            {!isSignedIn && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth('signin');
                }}
                className="font-semibold text-[#1C2A39] underline"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
