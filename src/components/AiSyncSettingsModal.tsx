import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, ShieldCheck, Trash2, X } from 'lucide-react';

interface AiSyncSettingsModalProps {
  open: boolean;
  savedApiKey: string;
  onSaveKey: (key: string) => void;
  onClearKey: () => void;
  onClose: () => void;
}

export const AiSyncSettingsModal: React.FC<AiSyncSettingsModalProps> = ({
  open,
  savedApiKey,
  onSaveKey,
  onClearKey,
  onClose,
}) => {
  const [draftKey, setDraftKey] = useState(savedApiKey);
  const [showKey, setShowKey] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraftKey(savedApiKey);
      setShowKey(false);
      setStatusMessage(null);
    }
  }, [open, savedApiKey]);

  if (!open) return null;

  const hasSavedKey = savedApiKey.trim().length > 0;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftKey.trim();
    if (!trimmed) {
      onClearKey();
      setStatusMessage('Key cleared. Exam Atlas will use built-in verified dates.');
      return;
    }
    onSaveKey(trimmed);
    setStatusMessage('Saved locally on this device. You can now run AI notice checks.');
  };

  const handleClear = () => {
    setDraftKey('');
    onClearKey();
    setStatusMessage('Key cleared from this browser.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="AI Sync Settings"
      data-testid="ai-sync-settings-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2A39]/35 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl overflow-hidden shadow-[0_12px_36px_rgba(28,42,57,0.16)]">
        {/* Header */}
        <div className="px-5 py-4 bg-[#F9F7F2] border-b border-[#E2DDD3] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#E3EADD] border border-[#C5D4BC] flex items-center justify-center text-[#2C4A2E] shrink-0">
              <KeyRound className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-serif font-bold text-[#1C2A39]">AI Sync Settings</h2>
              <p className="text-[11px] text-[#52606D]">
                Bring Your Own Gemini API Key (100% Optional)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Sync Settings"
            className="p-1.5 rounded-lg text-[#52606D] hover:text-[#1C2A39] hover:bg-[#FFFFFF] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSave} className="p-5 space-y-4">
          <p className="text-xs text-[#52606D] leading-relaxed">
            Optional: Add your own Gemini API key to check official government websites for fresh
            notices without hitting shared limits. Leave blank to use our verified cached dates.
          </p>

          <div>
            <label
              htmlFor="byok-gemini-api-key"
              className="block text-xs font-semibold text-[#1C2A39] mb-1.5"
            >
              Gemini API Key (stored strictly on this device)
            </label>
            <div className="relative">
              <input
                id="byok-gemini-api-key"
                type={showKey ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                data-testid="byok-api-key-input"
                placeholder="AIza..."
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                className="w-full rounded-lg border border-[#E2DDD3] bg-[#F9F7F2] focus:bg-[#FFFFFF] focus:border-[#1C2A39] pl-3 pr-10 py-2.5 text-xs sm:text-sm text-[#1C2A39] font-mono outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#52606D] hover:text-[#1C2A39] cursor-pointer"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="rounded-lg bg-[#F9F7F2] border border-[#E2DDD3] px-3.5 py-2.5 flex items-start gap-2 text-[11px] text-[#52606D] leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-[#2C4A2E] shrink-0 mt-0.5" />
            <span>
              Your key stays strictly inside <strong className="text-[#1C2A39]">localStorage</strong>{' '}
              on this browser. It is never uploaded to Firestore or any backend server, and any
              detected notices only update your personal view if you approve them.
            </span>
          </div>

          {statusMessage && (
            <div
              data-testid="byok-settings-status"
              className="rounded-lg bg-[#E3EADD] border border-[#C5D4BC] px-3.5 py-2 flex items-center gap-2 text-xs font-medium text-[#2C4A2E]"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2DDD3]">
            <span className="text-[11px] text-[#52606D]">
              Status:{' '}
              <strong className={hasSavedKey ? 'text-[#2C4A2E]' : 'text-[#1C2A39]'}>
                {hasSavedKey ? 'Personal key saved locally' : 'Using built-in verified data'}
              </strong>
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="byok-clear-key-btn"
                onClick={handleClear}
                disabled={!hasSavedKey && !draftKey}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] hover:border-[#8C2D32] hover:text-[#8C2D32] disabled:opacity-45 text-xs font-medium text-[#52606D] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Key</span>
              </button>

              <button
                type="submit"
                data-testid="byok-save-key-btn"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C2A39] hover:bg-[#2A3D52] text-[#FFFFFF] text-xs font-medium transition-colors cursor-pointer"
              >
                <span>Save Key locally</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
