import React from 'react';
import { type LucideIcon } from 'lucide-react';

interface SummaryCardProps {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  accentColor?: 'cyan' | 'teal' | 'indigo' | 'amber';
  status?: 'live' | 'loading' | 'offline';
  onClick?: () => void;
}

export const SummaryCard: React.FC<SummaryCardProps> = ({
  title,
  value,
  description,
  icon: Icon,
  accentColor = 'cyan',
  status = 'live',
  onClick,
}) => {
  const getBadgeClasses = () => {
    switch (accentColor) {
      case 'teal':
        return 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-teal-950/70 dark:text-teal-400 dark:border-teal-800/60';
      case 'indigo':
        return 'bg-indigo-50 text-indigo-600 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-400 dark:border-indigo-800/60';
      case 'amber':
        return 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-950/70 dark:text-amber-400 dark:border-amber-800/60';
      case 'cyan':
      default:
        return 'bg-cyan-50 text-cyan-600 border-cyan-200 dark:bg-cyan-950/70 dark:text-cyan-400 dark:border-cyan-800/60';
    }
  };

  const getStatusPill = () => {
    if (status === 'offline') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium px-2 py-0.5 rounded-full border shrink-0 ml-2 bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/30">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
          Offline
        </span>
      );
    }
    if (status === 'loading') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium px-2 py-0.5 rounded-full border shrink-0 ml-2 bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800/60 dark:text-slate-400 dark:border-slate-700">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-pulse" />
          Syncing
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium px-2 py-0.5 rounded-full border shrink-0 ml-2 bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Live
      </span>
    );
  };

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`p-5 rounded-2xl bg-white dark:bg-[#090d16]/95 border border-slate-200/90 dark:border-slate-800/90 hover:border-slate-300 dark:hover:border-slate-700/80 transition-all duration-200 shadow-sm dark:shadow-lg dark:shadow-black/20 flex flex-col justify-between group ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5' : ''
      }`}
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
            {title}
          </span>
          <div className="text-2xl sm:text-3xl font-extrabold font-mono text-slate-900 dark:text-slate-100 tracking-wider tabular-nums">
            {value}
          </div>
        </div>

        <div
          className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${getBadgeClasses()}`}
        >
          <Icon className="w-4 h-4" />
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between">
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug font-sans truncate">
          {description}
        </p>
        {getStatusPill()}
      </div>
    </div>
  );
};
