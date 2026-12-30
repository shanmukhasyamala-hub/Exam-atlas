import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { ExamOfficialSyncRecord, ExamRecord, OfficialSyncChange } from '../types/atlas';
import type { ExamSyncUiState } from '../hooks/useAutoSyncExams';
import { isSafeHttpUrl } from '../services/officialSync';

interface OfficialSyncBadgeProps {
  exam: ExamRecord;
  syncState?: ExamSyncUiState;
  syncRecord?: ExamOfficialSyncRecord;
  syncError?: string;
  onSyncNow: (examId: string) => void;
}

export const OfficialSyncBadge: React.FC<OfficialSyncBadgeProps> = ({
  exam,
  syncState = 'idle',
  syncRecord,
  syncError,
  onSyncNow,
}) => {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const recentChanges: OfficialSyncChange[] =
    syncRecord?.recentOfficialChanges ?? exam.recentOfficialChanges ?? [];
  const hasOfficialChanges = recentChanges.length > 0;
  const verifiedDate = syncRecord?.lastVerifiedDate ?? exam.lastVerified;
  const isSyncing = syncState === 'syncing';
  const isFresh = syncState === 'verified' || syncState === 'updated' || Boolean(syncRecord?.lastSyncedAt);

  useEffect(() => {
    if (!popoverOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [popoverOpen]);

  return (
    <div ref={wrapperRef} className="relative flex flex-wrap items-center gap-2">
      {/* Calm Status Pill */}
      {isSyncing ? (
        <span
          data-testid="official-sync-status-pill"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#E2DDD3] bg-[#F9F7F2] text-[11px] font-medium text-[#1C2A39]"
        >
          <Loader2 className="w-3 h-3 animate-spin text-[#1C2A39]" />
          <span>Checking official notice…</span>
        </span>
      ) : hasOfficialChanges ? (
        <button
          type="button"
          data-testid="official-sync-view-change-btn"
          onClick={() => setPopoverOpen((v) => !v)}
          aria-expanded={popoverOpen}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#B5CAA9] bg-[#E3EADD] hover:bg-[#d7e2cf] text-[11px] font-semibold text-[#2C4A2E] transition-colors cursor-pointer tabular-nums"
        >
          <Sparkles className="w-3 h-3 shrink-0" />
          <span>Updated {verifiedDate} • View Change</span>
        </button>
      ) : (
        <span
          data-testid="official-sync-status-pill"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium tabular-nums ${
            isFresh
              ? 'border-[#B5CAA9] bg-[#E3EADD] text-[#2C4A2E]'
              : 'border-[#E2DDD3] bg-[#F9F7F2] text-[#52606D]'
          }`}
        >
          {isFresh ? (
            <CheckCircle2 className="w-3 h-3 text-[#2C4A2E] shrink-0" />
          ) : (
            <ShieldCheck className="w-3 h-3 text-[#1C2A39] shrink-0" />
          )}
          <span>Official Source • Verified {verifiedDate}</span>
        </span>
      )}

      {/* Subtle Manual Sync Trigger */}
      <button
        type="button"
        data-testid={`sync-latest-notice-btn-${exam.id}`}
        disabled={isSyncing}
        onClick={() => onSyncNow(exam.id)}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E2DDD3] bg-[#FFFFFF] hover:border-[#1C2A39] disabled:opacity-60 text-[11px] font-medium text-[#1C2A39] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
        <span>Sync Latest Notice</span>
      </button>

      {/* Non-destructive fallback note if offline / API unavailable */}
      {syncError && !isSyncing && (
        <span
          data-testid="official-sync-fallback-note"
          title={syncError}
          className="text-[11px] text-[#8C2D32] bg-[#F5E6E6] border border-[#E5CACA] px-2 py-0.5 rounded"
        >
          Using last verified cache
        </span>
      )}

      {/* Popover Showing Official Notice Diffs (Old Value -> New Value + Direct Official URL) */}
      {popoverOpen && hasOfficialChanges && (
        <div
          role="dialog"
          aria-label={`Official notice changes for ${exam.shortName}`}
          data-testid="official-sync-changes-popover"
          className="absolute left-0 top-full mt-2 w-[330px] sm:w-[400px] max-w-[calc(100vw-2rem)] bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl shadow-[0_8px_24px_rgba(28,42,57,0.12)] z-40 overflow-hidden"
        >
          <div className="px-4 py-3 bg-[#E3EADD]/60 border-b border-[#E2DDD3] flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-serif font-bold text-[#1C2A39]">
                Updated from Official Notice
              </p>
              <p className="text-[11px] text-[#2C4A2E] tabular-nums">
                {exam.shortName} · Verified {verifiedDate}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPopoverOpen(false)}
              aria-label="Close official change log"
              className="p-1 rounded text-[#52606D] hover:text-[#1C2A39] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="max-h-[280px] overflow-y-auto divide-y divide-[#E2DDD3]">
            {recentChanges.map((change) => (
              <div key={change.id} className="p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#1C2A39]">{change.label}</span>
                  <span className="text-[10px] text-[#52606D] tabular-nums">
                    {change.detectedAt}
                  </span>
                </div>
                <p className="text-xs text-[#1C2A39] leading-relaxed">{change.summary}</p>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] bg-[#F9F7F2] border border-[#E2DDD3] rounded-md px-2.5 py-1.5">
                  <span className="line-through text-[#8C2D32]">{change.oldValue}</span>
                  <ArrowRight className="w-3 h-3 text-[#52606D] shrink-0" />
                  <span className="font-semibold text-[#2C4A2E]">{change.newValue}</span>
                </div>
                {isSafeHttpUrl(change.officialSourceUrl) && (
                  <a
                    href={change.officialSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1C2A39] underline underline-offset-2 hover:text-[#2C4A2E]"
                  >
                    <span className="truncate max-w-[280px]">
                      {change.noticeTitle || 'View Official Portal / PDF'}
                    </span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
