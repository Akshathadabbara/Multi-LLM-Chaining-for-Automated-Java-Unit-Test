import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getStoredToken } from '../../services/api';
import { User as UserIcon, Settings, LogOut, ChevronDown, ShieldCheck } from 'lucide-react';

interface UserMenuProps {
  onOpenPlaceholder?: (featureTitle: string, featureDesc: string) => void;
}

export const UserMenu: React.FC<UserMenuProps> = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleLogout = () => {
    setIsOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  if (!user) return null;

  const isAuthenticated = !!getStoredToken();

  // Compute initials for the avatar badge (e.g., "Demo User" -> "DU")
  const initials = user.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        id="user-menu-button"
        aria-haspopup="true"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 dark:bg-[#0b101c] dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs hover:shadow-sm transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer"
      >
        {/* User Avatar Initials */}
        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-teal-500 text-white font-mono font-bold text-xs flex items-center justify-center shadow-sm">
          {initials}
        </div>

        {/* User Info (Hidden on tiny mobile) */}
        <div className="hidden sm:flex flex-col text-left">
          <span className="text-xs font-semibold text-slate-900 dark:text-white leading-tight">
            {user.name}
          </span>
          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 leading-tight">
            {user.role || 'Developer'}
          </span>
        </div>

        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-cyan-600 dark:text-cyan-400' : ''
          }`}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          role="menu"
          aria-orientation="vertical"
          aria-labelledby="user-menu-button"
          className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#0b101c] border border-slate-200/90 dark:border-slate-700/80 shadow-xl shadow-slate-200/70 dark:shadow-2xl dark:shadow-cyan-950/40 p-2 z-50 animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Menu Header with User Identity */}
          <div className="p-3 rounded-xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/70 mb-1.5 space-y-1">
            <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
              {user.name}
            </p>
            <p className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400 truncate">
              {user.email}
            </p>
            <div className="pt-1">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/25">
                <ShieldCheck className="w-3 h-3" />
                <span>{isAuthenticated ? 'Authenticated Session' : 'Active Workspace'}</span>
              </span>
            </div>
          </div>

          {/* Profile Item */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              navigate('/settings');
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/80 rounded-xl transition-all duration-150 cursor-pointer"
          >
            <UserIcon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>Profile</span>
          </button>

          {/* Settings Item */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              navigate('/settings');
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/80 rounded-xl transition-all duration-150 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>Settings</span>
          </button>

          <div className="my-1.5 border-t border-slate-100 dark:border-slate-800" />

          {/* Logout Button */}
          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-all duration-150 cursor-pointer font-semibold"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      )}
    </div>
  );
};
