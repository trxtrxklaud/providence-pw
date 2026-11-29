import React, { useEffect, useState } from 'react';
import { Bell, MessageSquare, Megaphone } from 'lucide-react';
import { parentService } from '@/services/parentService';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate } from '@/utils/formatters';
import type { Announcement } from '@/types/parent';

type Tab = 'notifications' | 'messages' | 'updates';

const TABS: { key: Tab; label: string; icon: React.ReactNode }[] = [
  { key: 'notifications', label: 'الإشعارات', icon: <Bell className="w-4 h-4" /> },
  { key: 'messages', label: 'الرسائل', icon: <MessageSquare className="w-4 h-4" /> },
  { key: 'updates', label: 'التحديثات', icon: <Megaphone className="w-4 h-4" /> },
];

export default function ParentInboxPage() {
  const [activeTab, setActiveTab] = useState<Tab>('notifications');
  const [notifications, setNotifications] = useState<any[]>([]);
  const [updates, setUpdates] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const handleMarkAsRead = async (id: string) => {
    try {
      await parentService.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n))
      );
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await parentService.markAllNotificationsRead();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, read_at: new Date().toISOString() }))
      );
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setIsLoading(true);
      try {
        const [notifs, anns] = await Promise.all([
          parentService.getNotifications().catch(() => []),
          parentService.getAnnouncements().catch(() => []),
        ]);
        if (!cancelled) {
          setNotifications(Array.isArray(notifs) ? notifs : []);
          setUpdates(anns);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-4" dir="rtl">
      <header>
        <h1 className="text-2xl font-black text-slate-900">الصندوق</h1>
        <p className="text-sm text-slate-500 mt-0.5">الإشعارات والرسائل والتحديثات</p>
      </header>

      <div className="flex gap-2 border-b border-slate-200 pb-2" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={activeTab === t.key}
            onClick={() => setActiveTab(t.key)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              activeTab === t.key
                ? 'bg-orange-500 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-4 w-2/3 mb-2" />
              <Skeleton className="h-3 w-1/3" />
            </Card>
          ))}
        </div>
      ) : (
        <>
          {activeTab === 'notifications' && (
            notifications.length === 0 ? (
              <EmptyState
                icon={<Bell className="w-8 h-8" />}
                title="لا توجد إشعارات بعد"
                description="لم يتم استلام أي إشعارات حتى الآن."
                compact
              />
            ) : (
              <div className="space-y-3">
                {notifications.some((n) => !n.read_at) && (
                  <div className="flex justify-end pb-1">
                    <button
                      type="button"
                      onClick={handleMarkAllAsRead}
                      className="text-xs font-bold text-orange-600 hover:text-orange-700 cursor-pointer"
                    >
                      تعليم الكل كمقروء
                    </button>
                  </div>
                )}
                {notifications.map((n, i) => {
                  const isUnread = !n.read_at;
                  return (
                    <Card
                      key={n.id ?? i}
                      className={`p-4 transition-colors ${
                        isUnread ? 'bg-orange-50/40 border-orange-200' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2">
                            {isUnread && (
                              <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0" />
                            )}
                            <p className="font-bold text-sm text-slate-800">{n.title ?? 'إشعار'}</p>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {n.body ?? n.message ?? ''}
                          </p>
                          {n.created_at && (
                            <span className="text-[10px] text-slate-400 font-mono block">
                              {n.created_at.split('T')[0]}
                            </span>
                          )}
                        </div>
                        {isUnread && (
                          <button
                            type="button"
                            onClick={() => handleMarkAsRead(n.id)}
                            className="text-[11px] font-bold text-slate-500 hover:text-slate-800 bg-white border border-slate-200 px-2 py-1 rounded-lg shrink-0 cursor-pointer"
                          >
                            تعليم كمقروء
                          </button>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )
          )}

          {activeTab === 'messages' && (
            <EmptyState
              icon={<MessageSquare className="w-8 h-8" />}
              title="لا توجد رسائل بعد"
              description="لا توجد رسائل متاحة حالياً."
              compact
            />
          )}

          {activeTab === 'updates' && (
            updates.length === 0 ? (
              <EmptyState
                icon={<Megaphone className="w-8 h-8" />}
                title="لا توجد تحديثات بعد"
                description="لم يتم نشر أي تحديثات حتى الآن."
                compact
              />
            ) : (
              <div className="space-y-3">
                {updates.map((a) => (
                  <Card key={a.id} className="p-4">
                    <div className="flex items-start justify-between gap-3 mb-1">
                      <p className="font-bold text-sm text-slate-800">{a.title}</p>
                      <span className="text-[10px] text-slate-400 shrink-0">{formatDate(a.published_at)}</span>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">{a.body}</p>
                  </Card>
                ))}
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}
