import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { ByokNoticeCheckResult, ExamRecord } from '../types/atlas';
import {
  getDisplayDomain,
  isSafePublicOfficialUrl,
  type PersonalExamOverrideEntry,
} from '../services/byokNoticeCheck';

interface OfficialSyncBadgeProps {
  exam: ExamRecord;
  hasByokKey: boolean;
  isChecking: boolean;
  checkResult?: ByokNoticeCheckResult;
  personalOverride?: PersonalExamOverrideEntry;
  onCheckLatestNotice: (examId: string) => void;
  onOpenAiSyncSettings: () => void;
  onSaveToPersonalView: (examId: string, result: ByokNoticeCheckResult) => void;
  onResetPersonalView: (examId: string) => void;
  onDismissCheckResult: (examId: string) => void;
}

export const OfficialSyncBadge: React.FC<OfficialSyncBadgeProps> = ({
  exam,
  hasByokKey,
  isChecking,
  checkResult,
  personalOverride,
  onCheckLatestNotice,
  onOpenAiSyncSettings,
  onSaveToPersonalView,
  onResetPersonalView,
  onDismissCheckResult,
}) => {
  const [portalPopoverOpen, setPortalPopoverOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const officialDomain = getDisplayDomain(exam.officialWebsite);
  const safeOfficialUrl = isSafePublicOfficialUrl(exam.officialWebsite)
    ? exam.officialWebsite
    : undefined;

  useEffect(() => {
    if (!portalPopoverOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setPortalPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [portalPopoverOpen]);

  const handleCheckClick = () => {
    if (!hasByokKey) {
      setPortalPopoverOpen((v) => !v);
      return;
    }
    setPortalPopoverOpen(false);
    onCheckLatestNotice(exam.id);
  };

  return (
    <div ref={wrapperRef} className="w-full space-y-2.5">
      <div className="relative flex flex-wrap items-center gap-2">
        {/* Verified Source or Personal View Status Pill */}
        {isChecking ? (
          <span
            data-testid="official-sync-status-pill"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#E2DDD3] bg-[#F9F7F2] text-[11px] font-medium text-[#1C2A39]"
          >
            <Loader2 className="w-3 h-3 animate-spin text-[#1C2A39]" />
            <span>Checking {officialDomain}…</span>
          </span>
        ) : personalOverride ? (
          <span
            data-testid="official-sync-status-pill"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#B5CAA9] bg-[#E3EADD] text-[11px] font-semibold text-[#2C4A2E] tabular-nums"
          >
            <BookmarkCheck className="w-3 h-3 shrink-0" />
            <span>Personal View • Saved {personalOverride.savedDate}</span>
          </span>
        ) : (
          <span
            data-testid="official-sync-status-pill"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#E2DDD3] bg-[#F9F7F2] text-[11px] font-medium text-[#52606D] tabular-nums"
          >
            <ShieldCheck className="w-3 h-3 text-[#2C4A2E] shrink-0" />
            <span>Official Source • Verified {exam.lastVerified}</span>
          </span>
        )}

        {/* Subtle Check Latest Notice Button */}
        <button
          type="button"
          data-testid={`check-latest-notice-btn-${exam.id}`}
          disabled={isChecking}
          aria-expanded={!hasByokKey ? portalPopoverOpen : undefined}
          onClick={handleCheckClick}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E2DDD3] bg-[#FFFFFF] hover:border-[#1C2A39] disabled:opacity-60 text-[11px] font-medium text-[#1C2A39] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3 h-3 ${isChecking ? 'animate-spin' : ''}`} />
          <span>Check Latest Notice</span>
        </button>

        {personalOverride && (
          <button
            type="button"
            data-testid="reset-personal-view-btn"
            onClick={() => onResetPersonalView(exam.id)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-[#52606D] hover:text-[#1C2A39] hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset to verified default</span>
          </button>
        )}

        {/* Calm Inline Popover when NO BYOK API key is configured */}
        {portalPopoverOpen && !hasByokKey && (
          <div
            role="dialog"
            aria-label={`Official notice portal for ${exam.shortName}`}
            data-testid="official-portal-popover"
            className="absolute left-0 top-full mt-2 w-[320px] sm:w-[370px] max-w-[calc(100vw-2rem)] bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl shadow-[0_8px_24px_rgba(28,42,57,0.12)] z-40 overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#F9F7F2] border-b border-[#E2DDD3] flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-serif font-bold text-[#1C2A39]">
                  Check {exam.shortName} Official Portal
                </p>
                <p className="text-[11px] text-[#52606D] tabular-nums">
                  Built-in data verified {exam.lastVerified}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPortalPopoverOpen(false)}
                aria-label="Close official portal popover"
                className="p-1 rounded text-[#52606D] hover:text-[#1C2A39] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              {safeOfficialUrl && (
                <a
                  href={safeOfficialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="official-portal-direct-link"
                  className="w-full inline-flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#1C2A39] hover:bg-[#2A3D52] text-[#FFFFFF] text-xs font-medium transition-colors"
                >
                  <span className="truncate">Open {officialDomain} directly</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              )}

              <div className="pt-2.5 border-t border-[#E2DDD3] space-y-2">
                <p className="text-[11px] text-[#52606D] leading-relaxed">
                  Want AI-assisted checking of official PDFs and notices directly in your browser?
                </p>
                <button
                  type="button"
                  data-testid="open-byok-settings-link"
                  onClick={() => {
                    setPortalPopoverOpen(false);
                    onOpenAiSyncSettings();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C2A39] hover:text-[#2C4A2E] underline underline-offset-2 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Add your own API key in AI Sync Settings</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Calm No-Changes Confirmation */}
      {checkResult && checkResult.status === 'no-changes' && !isChecking && (
        <div
          data-testid="byok-no-changes-banner"
          className="rounded-lg bg-[#E3EADD]/70 border border-[#C5D4BC] px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-[#2C4A2E]"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              Checked {officialDomain} on {checkResult.checkedDate} — matches stored verified data.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onDismissCheckResult(exam.id)}
            aria-label="Dismiss notice check confirmation"
            className="p-0.5 text-[#2C4A2E] hover:text-[#1C2A39] cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Non-Destructive Error Notice */}
      {checkResult && checkResult.status === 'error' && !isChecking && (
        <div
          data-testid="byok-error-banner"
          className="rounded-lg bg-[#F5E6E6] border border-[#E5CACA] px-3.5 py-2.5 flex items-start justify-between gap-2 text-xs text-[#8C2D32]"
        >
          <div className="space-y-1 min-w-0">
            <p className="font-medium leading-relaxed">{checkResult.error}</p>
            {safeOfficialUrl && (
              <a
                href={safeOfficialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1C2A39] underline underline-offset-2"
              >
                <span>Open {officialDomain} directly</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
          <button
            type="button"
            onClick={() => onDismissCheckResult(exam.id)}
            aria-label="Dismiss notice check error"
            className="p-0.5 text-[#8C2D32] hover:text-[#1C2A39] cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Unverified AI Notice Card — NEVER silently overwrites verified data */}
      {checkResult &&
        checkResult.status === 'changes-detected' &&
        checkResult.detectedChanges.length > 0 &&
        !isChecking && (
          <div
            data-testid="unverified-ai-notice-card"
            className="rounded-xl border border-[#C9B99B] bg-[#F9F7F2] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-[#E2DDD3]">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#8C2D32] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-serif font-bold text-[#1C2A39]">
                    Unverified AI Notice — Check Official PDF
                  </p>
                  <p className="text-[11px] text-[#52606D] mt-0.5">
                    {checkResult.noticeTitle} · Detected {checkResult.checkedDate} via your local
                    Gemini key. Verified data has not been overwritten.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDismissCheckResult(exam.id)}
                aria-label="Dismiss unverified AI notice"
                className="p-1 rounded text-[#52606D] hover:text-[#1C2A39] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Stored Value vs. Detected Notice Comparison */}
            <div className="space-y-2">
              {checkResult.detectedChanges.map((change) => (
                <div
                  key={change.id}
                  className="rounded-lg bg-[#FFFFFF] border border-[#E2DDD3] p-3 space-y-1.5"
                >
                  <p className="text-[11px] font-semibold text-[#1C2A39]">{change.label}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2 text-xs">
                    <div className="rounded bg-[#F5E6E6]/60 border border-[#E5CACA] px-2.5 py-1.5">
                      <span className="block text-[10px] font-semibold text-[#8C2D32]">
                        Stored Value
                      </span>
                      <span className="text-[#1C2A39]">{change.oldValue}</span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#52606D] hidden sm:block" />
                    <div className="rounded bg-[#E3EADD]/70 border border-[#C5D4BC] px-2.5 py-1.5">
                      <span className="block text-[10px] font-semibold text-[#2C4A2E]">
                        Detected Notice
                      </span>
                      <span className="font-semibold text-[#1C2A39]">{change.newValue}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Action Row: Official Source Link + Save to Personal View */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {isSafePublicOfficialUrl(checkResult.officialSourceUrl) ? (
                <a
                  href={checkResult.officialSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="unverified-notice-source-link"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1C2A39] underline underline-offset-2 hover:text-[#2C4A2E]"
                >
                  <span>Verify on {getDisplayDomain(checkResult.officialSourceUrl)}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              ) : (
                <span className="text-[11px] text-[#52606D]">
                  Verify directly on official exam website
                </span>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onDismissCheckResult(exam.id)}
                  className="px-3 py-1.5 rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] hover:border-[#1C2A39] text-xs font-medium text-[#52606D] cursor-pointer"
                >
                  Dismiss
                </button>
                <button
                  type="button"
                  data-testid="save-to-personal-view-btn"
                  onClick={() => onSaveToPersonalView(exam.id, checkResult)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1C2A39] hover:bg-[#2A3D52] text-[#FFFFFF] text-xs font-medium transition-colors cursor-pointer"
                >
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  <span>Save to my personal view</span>
                </button>
              </div>
            </div>
          </div>
        )}
    </div>
  );
};
