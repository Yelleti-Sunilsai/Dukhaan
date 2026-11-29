import React, { useState } from 'react';
import { BRAND_LOGO_URL, OWNER_AVATAR_URL } from '../data/initialStoreData';
import { NavPath, StoreSettingsState } from '../types';
import { formatINR } from '../utils/format';

interface SidebarProps {
  activePath: NavPath;
  onNavigate: (path: NavPath) => void;
  lowStockCount: number;
  totalUdhaarDue: number;
  settings: StoreSettingsState;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenOwnerProfile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activePath,
  onNavigate,
  lowStockCount,
  totalUdhaarDue,
  settings,
  mobileOpen,
  onCloseMobile,
  onOpenOwnerProfile,
}) => {
  const [logoError, setLogoError] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const navItems: Array<{
    path: NavPath;
    label: string;
    icon: string;
    highlightIcon?: boolean;
    badge?: React.ReactNode;
  }> = [
    { path: 'dashboard', label: 'Dashboard', icon: 'grid_view' },
    {
      path: 'voice-assistant',
      label: 'Voice Assistant',
      icon: 'mic',
      highlightIcon: true,
      badge: (
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary" />
        </span>
      ),
    },
    { path: 'sales', label: 'Sales', icon: 'point_of_sale' },
    {
      path: 'inventory',
      label: 'Inventory',
      icon: 'inventory_2',
      badge:
        lowStockCount > 0 ? (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-numeric font-bold bg-secondary-fixed text-on-secondary-fixed-variant whitespace-nowrap shrink-0">
            {lowStockCount} low
          </span>
        ) : undefined,
    },
    { path: 'customers', label: 'Customers', icon: 'people' },
    {
      path: 'udhaar',
      label: 'Udhaar Ledger',
      icon: 'menu_book',
      badge:
        totalUdhaarDue > 0 ? (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-numeric font-bold bg-error-container text-on-error-container whitespace-nowrap shrink-0">
            {formatINR(totalUdhaarDue)} due
          </span>
        ) : undefined,
    },
    { path: 'expenses', label: 'Expenses', icon: 'receipt_long' },
    { path: 'analytics', label: 'Analytics', icon: 'monitoring' },
    {
      path: 'business-memory',
      label: 'Business Memory',
      icon: 'neurology',
      badge: (
        <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary-fixed-dim text-on-primary-fixed shrink-0">
          AI
        </span>
      ),
    },
  ];

  const handleSelect = (path: NavPath) => {
    onNavigate(path);
    onCloseMobile();
  };

  const shortStoreTitle = settings.storeName.replace(/\s+Store$/i, '');

  const sidebarContent = (
    <aside className="h-full w-72 bg-surface-container-low shadow-[0_1px_8px_rgba(0,0,0,0.04)] flex flex-col justify-between overflow-y-auto no-scrollbar">
      <div className="p-5">
        <div className="flex items-center justify-between gap-2 pb-3.5">
          <div className="flex items-center gap-2 min-w-0">
            {!logoError ? (
              <img
                src={BRAND_LOGO_URL}
                alt="DukaanOS Brand Logo"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-8 w-8 rounded-lg object-contain shrink-0"
              />
            ) : (
              <div className="h-8 w-8 rounded-lg bg-primary text-on-primary flex items-center justify-center font-bold text-sm shrink-0">
                D
              </div>
            )}
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1">
                <span className="text-[18px] leading-6 font-semibold text-on-surface truncate">
                  {shortStoreTitle}
                </span>
                <span
                  className="material-symbols-outlined text-[16px] text-primary shrink-0"
                  title="Verified Kirana"
                >
                  verified
                </span>
              </div>
              <div className="flex items-center">
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-primary-fixed text-on-primary-fixed">
                  Verified Kirana
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <nav className="mt-3 flex flex-col gap-1" aria-label="Primary Sidebar">
          {navItems.map((item) => {
            const isActive = activePath === item.path;
            return (
              <button
                key={item.path}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleSelect(item.path)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all text-left cursor-pointer ${
                  isActive
                    ? 'bg-primary-container text-on-primary font-bold shadow-xs'
                    : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-semibold'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`material-symbols-outlined text-[20px] shrink-0 ${
                      !isActive && item.highlightIcon ? 'text-primary' : ''
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="text-[14px] leading-5 truncate">{item.label}</span>
                </div>
                {item.badge && !isActive ? item.badge : null}
                {item.badge && isActive && item.path !== 'voice-assistant' ? (
                  <span className="opacity-95">{item.badge}</span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 bg-surface-container/60 m-2 rounded-2xl flex flex-col gap-1">
        <button
          type="button"
          onClick={() => handleSelect('settings')}
          className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
            activePath === 'settings'
              ? 'bg-primary-container text-on-primary font-semibold'
              : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-medium'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]">settings</span>
          <span className="text-[14px]">Store Settings</span>
        </button>

        <button
          type="button"
          onClick={onOpenOwnerProfile}
          className="flex items-center justify-between pt-1.5 px-1 rounded-lg hover:bg-surface-container-high/60 transition-colors text-left cursor-pointer"
          title="View Owner Profile"
        >
          <div className="flex items-center gap-2.5 min-w-0">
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
            <div className="flex flex-col min-w-0">
              <span className="text-[13px] text-on-surface truncate font-semibold">
                {settings.ownerName}
              </span>
              <span className="text-[12px] font-semibold text-on-surface-variant truncate">
                {settings.ownerRole}
              </span>
            </div>
          </div>
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant p-1">
            expand_more
          </span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <div className="hidden lg:block fixed left-0 top-0 h-full w-72 z-50">
        {sidebarContent}
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-on-surface/40 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
