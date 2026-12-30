import React from 'react';
import { Bell, BellRing, Check, CheckCheck, Clock, ExternalLink, Sparkles, X } from 'lucide-react';
import type { AlertNotification } from '../types/atlas';
import { isSafeHttpUrl } from '../services/officialSync';

interface NotificationCenterProps {
  open: boolean;
  alerts: AlertNotification[];
  browserNotificationsEnabled: boolean;
  onClose: () => void;
  onToggleBrowserNotifications: () => void;
  onTriggerTestAlert: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDismissAlert: (id: string) => void;
  onOpenExam: (examId: string) => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  open,
  alerts,
  browserNotificationsEnabled,
  onClose,
  onToggleBrowserNotifications,
  onTriggerTestAlert,
  onMarkRead,
  onMarkAllRead,
  onDismissAlert,
  onOpenExam,
}) => {
  if (!open) return null;

  const unreadCount = alerts.filter((a) => !a.read).length;

  return (
    <div
      role="dialog"
      aria-label="Exam Countdown Notifications"
      className="absolute right-0 top-full mt-2 w-[340px] sm:w-[390px] max-w-[calc(100vw-2rem)] bg-[#FFFFFF] border border-[#E2DDD3] rounded-xl z-50 overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#E2DDD3] bg-[#F9F7F2] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#1C2A39]" />
          <h3 className="text-sm font-serif font-bold text-[#1C2A39]">Exam Alerts</h3>
          <span className="text-xs text-[#52606D] tabular-nums">
            · {unreadCount} unread
          </span>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-[11px] font-medium text-[#1C2A39] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Mark all read</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="p-1 rounded text-[#52606D] hover:text-[#1C2A39] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Browser Push Permission & Test Preview Controls */}
      <div className="px-4 py-2.5 border-b border-[#E2DDD3] bg-[#FFFFFF] flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleBrowserNotifications}
          className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
            browserNotificationsEnabled
              ? 'bg-[#E3EADD] border-[#C5D4BC] text-[#2C4A2E]'
              : 'bg-[#F9F7F2] border-[#E2DDD3] text-[#1C2A39] hover:border-[#1C2A39]'
          }`}
        >
          <BellRing className="w-3.5 h-3.5" />
          <span>
            {browserNotificationsEnabled ? 'Browser Alerts On' : 'Enable Browser Alerts'}
          </span>
        </button>

        <button
          type="button"
          onClick={onTriggerTestAlert}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-[#E2DDD3] bg-[#FFFFFF] hover:border-[#1C2A39] text-[#1C2A39] transition-colors cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Test Live Alert</span>
        </button>
      </div>

      {/* Alert List */}
      <div className="max-h-[340px] overflow-y-auto divide-y divide-[#E2DDD3]">
        {alerts.length === 0 ? (
          <div className="p-6 text-center">
            <Clock className="w-6 h-6 text-[#52606D] mx-auto mb-2" />
            <p className="text-xs font-medium text-[#1C2A39]">All caught up</p>
            <p className="text-xs text-[#52606D] mt-1 leading-relaxed">
              Alerts appear automatically when any Carted, Applied, or Target 2027 exam is within
              30, 7, or 1 day of a deadline.
            </p>
          </div>
        ) : (
          alerts.map((alert) => {
            const isOfficialUpdate = alert.milestoneType === 'official-update';
            const isUrgent = !isOfficialUpdate && alert.daysLeft <= 7;
            return (
              <div
                key={alert.id}
                className={`p-3.5 transition-colors ${
                  alert.read ? 'bg-[#FFFFFF]' : 'bg-[#F9F7F2]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        onMarkRead(alert.id);
                        if (alert.examId) onOpenExam(alert.examId);
                        onClose();
                      }}
                      className="text-left w-full cursor-pointer"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[11px] font-semibold px-1.5 py-0.5 rounded tabular-nums ${
                            isUrgent
                              ? 'bg-[#F5E6E6] text-[#8C2D32]'
                              : 'bg-[#E3EADD] text-[#2C4A2E]'
                          }`}
                        >
                          {isOfficialUpdate
                            ? 'Official Notice'
                            : alert.milestoneType === 'test'
                              ? 'Preview'
                              : alert.daysLeft === 0
                                ? 'Today'
                                : `${alert.daysLeft}d left`}
                        </span>
                        <p className="text-xs font-semibold text-[#1C2A39] truncate">
                          {alert.title}
                        </p>
                      </div>
                      <p className="text-xs text-[#52606D] mt-1 leading-relaxed">
                        {alert.message}
                      </p>
                    </button>
                    {isOfficialUpdate && isSafeHttpUrl(alert.sourceUrl) && (
                      <a
                        href={alert.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#2C4A2E] underline underline-offset-2 hover:text-[#1C2A39]"
                      >
                        <span>View official notice</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!alert.read && (
                      <button
                        type="button"
                        onClick={() => onMarkRead(alert.id)}
                        aria-label={`Mark ${alert.title} as read`}
                        title="Mark as read"
                        className="p-1 rounded text-[#52606D] hover:text-[#2C4A2E] hover:bg-[#E3EADD]/60 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDismissAlert(alert.id)}
                      aria-label={`Dismiss ${alert.title}`}
                      title="Snooze / dismiss"
                      className="p-1 rounded text-[#52606D] hover:text-[#8C2D32] hover:bg-[#F5E6E6]/60 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="px-4 py-2 bg-[#F9F7F2] border-t border-[#E2DDD3] text-[11px] text-[#52606D]">
        Tracks 30/7/1-day deadlines and automatic official notice updates for saved exams.
      </div>
    </div>
  );
};
