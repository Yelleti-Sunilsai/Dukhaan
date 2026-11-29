import React, { useState, useRef, useEffect } from 'react';
import { OWNER_AVATAR_URL } from '../data/initialStoreData';
import { NotificationItem, StoreSettingsState } from '../types';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenVoiceModal: () => void;
  onOpenMobileMenu: () => void;
  onOpenOwnerProfile: () => void;
  notifications: NotificationItem[];
  onMarkAllNotificationsRead: () => void;
  settings: StoreSettingsState;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange,
  onOpenVoiceModal,
  onOpenMobileMenu,
  onOpenOwnerProfile,
  notifications,
  onMarkAllNotificationsRead,
  settings,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="fixed top-0 left-0 lg:left-72 right-0 h-16 bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-40 px-4 lg:px-5 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 flex-1 max-w-xl min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-xl text-on-surface hover:bg-surface-container-high shrink-0"
        >
          <span className="material-symbols-outlined text-[22px]">menu</span>
        </button>

        <div className="relative flex items-center w-full">
          <span className="material-symbols-outlined absolute left-3.5 text-on-surface-variant text-[20px] pointer-events-none">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search products, customers, transactions..."
            className="w-full h-11 pl-11 pr-16 rounded-xl bg-surface-container-low text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 transition-all text-[14px]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-9 p-1 rounded-lg text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenVoiceModal}
            title="Voice Search & Billing"
            aria-label="Voice Search"
            className="absolute right-2 p-1.5 rounded-lg text-primary hover:bg-surface-container-high transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">keyboard_voice</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3.5 shrink-0">
        <button
          type="button"
          onClick={onOpenVoiceModal}
          className="hidden xl:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-fixed text-on-primary-fixed text-[12px] font-semibold hover:bg-primary-fixed-dim/80 transition-colors cursor-pointer whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[16px] text-primary">smart_toy</span>
          <span>AI Assistant Active / Ready</span>
        </button>

        <div className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-md bg-secondary-fixed text-on-secondary-fixed-variant text-[12px] font-bold whitespace-nowrap">
          Demo Store Live
        </div>

        <div className="relative" ref={notifRef}>
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative p-2 rounded-xl text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[22px]">notifications</span>
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-error ring-2 ring-surface" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-surface-container-lowest shadow-xl border border-outline-variant/40 p-4 z-50">
              <div className="flex items-center justify-between pb-3 border-b border-surface-container">
                <span className="text-[14px] font-bold text-on-surface">
                  Store Alerts ({unreadCount} unread)
                </span>
                <button
                  type="button"
                  onClick={onMarkAllNotificationsRead}
                  className="text-[12px] font-semibold text-primary hover:underline cursor-pointer"
                >
                  Mark all read
                </button>
              </div>
              <div className="divide-y divide-surface-container max-h-72 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`py-3 flex items-start gap-2.5 ${n.read ? 'opacity-70' : ''}`}
                  >
                    <span
                      className={`material-symbols-outlined text-[18px] mt-0.5 shrink-0 ${
                        n.type === 'alert'
                          ? 'text-secondary'
                          : n.type === 'udhaar'
                            ? 'text-error'
                            : 'text-primary'
                      }`}
                    >
                      {n.type === 'alert'
                        ? 'warning'
                        : n.type === 'udhaar'
                          ? 'menu_book'
                          : 'auto_awesome'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-on-surface leading-snug">
                        {n.title}
                      </p>
                      <span className="text-[11px] text-on-surface-variant">{n.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenOwnerProfile}
          className="flex items-center gap-2 pl-1 rounded-xl hover:bg-surface-container-low py-1 pr-2 transition-colors cursor-pointer"
        >
          {!avatarError ? (
            <img
              src={OWNER_AVATAR_URL}
              alt={settings.ownerName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="w-8 h-8 rounded-full object-cover shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center font-bold text-xs shrink-0">
              RK
            </div>
          )}
          <span className="hidden md:inline text-[14px] font-semibold text-on-surface whitespace-nowrap">
            {settings.ownerName}
          </span>
        </button>
      </div>
    </header>
  );
};
