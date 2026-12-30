import React, { useEffect, useState } from 'react';
import { BookmarkCheck, Check, FileText, Trash2 } from 'lucide-react';
import type { AppliedNote } from '../types/atlas';

interface AppliedNotePanelProps {
  itemId: string;
  itemType: 'career' | 'exam';
  itemTitle: string;
  existingNote?: AppliedNote;
  onSave: (note: AppliedNote) => void;
  onDelete: (itemId: string) => void;
}

export const AppliedNotePanel: React.FC<AppliedNotePanelProps> = ({
  itemId,
  itemType,
  itemTitle,
  existingNote,
  onSave,
  onDelete,
}) => {
  const [open, setOpen] = useState(Boolean(existingNote));
  const [hasApplied, setHasApplied] = useState(existingNote?.hasApplied ?? false);
  const [applicationId, setApplicationId] = useState(existingNote?.applicationId ?? '');
  const [appliedDate, setAppliedDate] = useState(
    existingNote?.appliedDate ?? new Date().toISOString().slice(0, 10),
  );
  const [examCenter, setExamCenter] = useState(existingNote?.examCenter ?? '');
  const [notes, setNotes] = useState(existingNote?.notes ?? '');
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    setOpen(Boolean(existingNote));
    setSavedFeedback(false);
    // Reset open/feedback only when switching to a different career or exam
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemId]);

  useEffect(() => {
    setHasApplied(existingNote?.hasApplied ?? false);
    setApplicationId(existingNote?.applicationId ?? '');
    setAppliedDate(existingNote?.appliedDate ?? new Date().toISOString().slice(0, 10));
    setExamCenter(existingNote?.examCenter ?? '');
    setNotes(existingNote?.notes ?? '');
  }, [itemId, existingNote]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      itemId,
      itemType,
      itemTitle,
      hasApplied,
      applicationId: applicationId.trim(),
      appliedDate,
      examCenter: examCenter.trim(),
      notes: notes.trim(),
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  return (
    <div className="rounded-xl border border-[#E2DDD3] bg-[#F9F7F2] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#1C2A39]" />
          <h4 className="text-xs sm:text-sm font-semibold text-[#1C2A39]">
            Save Note / Applied Status
          </h4>
          {existingNote?.hasApplied && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-[#E3EADD] text-[#2C4A2E] px-2 py-0.5 rounded">
              <BookmarkCheck className="w-3 h-3" />
              Applied
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="text-xs font-medium text-[#1C2A39] hover:underline cursor-pointer"
        >
          {open ? 'Hide Panel' : existingNote ? 'Edit Saved Note' : 'Add Note / Mark Applied'}
        </button>
      </div>

      {open && (
        <form onSubmit={handleSave} className="mt-4 pt-4 border-t border-[#E2DDD3] space-y-3">
          <label className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#1C2A39] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={hasApplied}
              onChange={(e) => setHasApplied(e.target.checked)}
              className="w-4 h-4 accent-[#1C2A39] rounded"
            />
            <span>I have applied for this {itemType === 'exam' ? 'exam' : 'job / exam'}</span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-[11px] font-medium text-[#52606D]">
                Application / Reg ID (optional)
              </span>
              <input
                type="text"
                placeholder="e.g., OTR-2027-48912"
                value={applicationId}
                onChange={(e) => setApplicationId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#1C2A39]"
              />
            </label>

            <label className="block">
              <span className="text-[11px] font-medium text-[#52606D]">Applied Date</span>
              <input
                type="date"
                value={appliedDate}
                onChange={(e) => setAppliedDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#1C2A39] tabular-nums"
              />
            </label>

            <label className="block">
              <span className="text-[11px] font-medium text-[#52606D]">
                Exam Center / Preference
              </span>
              <input
                type="text"
                placeholder="e.g., Bengaluru / Hyderabad"
                value={examCenter}
                onChange={(e) => setExamCenter(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#1C2A39]"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-[11px] font-medium text-[#52606D]">Personal Notes</span>
            <textarea
              rows={2}
              placeholder="e.g., Need to renew OBC-NCL certificate before Mains verification..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] px-3 py-2 text-xs text-[#1C2A39] leading-relaxed"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C2A39] hover:bg-[#2A3D52] text-[#FFFFFF] text-xs font-medium transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Note</span>
              </button>
              {savedFeedback && (
                <span className="text-xs font-medium text-[#2C4A2E]">Saved to your Atlas.</span>
              )}
            </div>

            {existingNote && (
              <button
                type="button"
                onClick={() => {
                  onDelete(itemId);
                  setOpen(false);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#8C2D32] hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Note</span>
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
};
