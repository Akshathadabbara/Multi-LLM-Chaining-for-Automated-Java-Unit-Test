import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  FolderGit2,
  Sparkles,
  FlaskConical,
  FileText,
  Settings,
  LogOut,
  BarChart3,
} from 'lucide-react';


interface AppSidebarProps {
  isCollapsed: boolean;
  onOpenPlaceholder: (title: string, description: string) => void;
}

interface NavItemConfig {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  isRealRoute: boolean;
  path?: string;
  badge?: string;
  description: string;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({ isCollapsed, onOpenPlaceholder }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const navItems: NavItemConfig[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      isRealRoute: true,
      path: '/dashboard',
      description: 'Workspace overview and pipeline metrics',
    },
    {
      id: 'projects',
      label: 'Projects',
      icon: FolderGit2,
      isRealRoute: true,
      path: '/projects',
      description: 'Manage imported Java source projects and repositories',
    },
    {
      id: 'new-analysis',
      label: 'New Analysis',
      icon: Sparkles,
      isRealRoute: true,
      path: '/new-analysis',
      badge: 'New',
      description: 'Upload Java classes and execute multi-LLM test synthesis',
    },
    {
      id: 'results',
      label: 'Results',
      icon: BarChart3,
      isRealRoute: true,
      path: '/results',
      description: 'Research figures: Single-LLM vs Multi-LLM comparison',
    },
    {
      id: 'experiments',
      label: 'Experiments',
      icon: FlaskConical,
      isRealRoute: true,
      path: '/experiments',
      description: 'Compare single-LLM vs multi-LLM generation configurations',
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: FileText,
      isRealRoute: true,
      path: '/reports',
      description: 'Review JaCoCo code coverage and JUnit test reports',
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      isRealRoute: true,
      path: '/settings',
      description: 'Configure API models, sandbox constraints, and credentials',
    },
  ];

  const handleItemClick = (item: NavItemConfig, e: React.MouseEvent) => {
    if (!item.isRealRoute) {
      e.preventDefault();
      onOpenPlaceholder(item.label, item.description);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <aside
      className={`hidden md:flex flex-col justify-between h-[calc(100vh-4rem)] sticky top-16 bg-white dark:bg-[#090d16] border-r border-slate-200/80 dark:border-slate-800/80 transition-all duration-300 z-30 ${
        isCollapsed ? 'w-20 px-2.5 py-5' : 'w-64 px-3.5 py-5'
      }`}
    >
      {/* Navigation Links */}
      <div className="space-y-4">
        {!isCollapsed && (
          <div className="px-3">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              Platform
            </span>
          </div>
        )}

        <nav className="space-y-1" aria-label="Sidebar Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isNavLink = item.isRealRoute && item.path;

            if (isNavLink) {
              return (
                <NavLink
                  key={item.id}
                  to={item.path!}
                  end={item.id === 'dashboard'}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-all group relative cursor-pointer ${
                      isActive
                        ? 'bg-cyan-50/90 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 font-medium hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/70 dark:hover:bg-slate-800/40'
                    } ${isCollapsed ? 'justify-center px-0' : ''}`
                  }
                  title={isCollapsed ? item.label : undefined}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && !isCollapsed && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-cyan-600 dark:bg-cyan-400" />
                      )}
                      <Icon
                        className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                          isActive
                            ? 'text-cyan-600 dark:text-cyan-400'
                            : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300'
                        }`}
                      />
                      {!isCollapsed && (
                        <div className="flex-1 flex items-center justify-between min-w-0">
                          <span className="truncate">{item.label}</span>
                          {item.badge && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-cyan-500/10 text-cyan-700 dark:text-cyan-300">
                              {item.badge}
                            </span>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </NavLink>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={(e) => handleItemClick(item, e)}
                title={isCollapsed ? `${item.label} (Phase 2)` : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-all group relative text-left cursor-pointer text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/70 dark:hover:bg-slate-800/40 ${
                  isCollapsed ? 'justify-center px-0' : ''
                }`}
              >
                <Icon className="w-[17px] h-[17px] shrink-0 text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300" />
                {!isCollapsed && (
                  <div className="flex-1 flex items-center justify-between min-w-0">
                    <span className="truncate">{item.label}</span>
                    {item.badge && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-cyan-500/10 text-cyan-700 dark:text-cyan-300">
                        {item.badge}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Section: Minimal Engine Badge & Clean Logout */}
      <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800/80 space-y-2">
        {!isCollapsed && (
          <div className="px-3 py-2.5 rounded-lg bg-slate-50/80 dark:bg-slate-900/40 border border-slate-200/70 dark:border-slate-800/70 text-left">
            <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Multi-LLM Engine</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              Automated Java Test Synthesis
            </p>
          </div>
        )}

        {/* Logout Button */}
        <button
          type="button"
          onClick={handleLogout}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50/80 dark:hover:bg-rose-950/30 transition-all cursor-pointer ${
            isCollapsed ? 'justify-center px-0' : ''
          }`}
          title={isCollapsed ? 'Logout' : undefined}
        >
          <LogOut className="w-[17px] h-[17px] shrink-0" />
          {!isCollapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
};
