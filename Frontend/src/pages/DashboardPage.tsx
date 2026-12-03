import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppHeader } from '../components/layout/AppHeader';
import { AppSidebar } from '../components/layout/AppSidebar';
import { MobileSidebar } from '../components/layout/MobileSidebar';
import { DashboardHeader } from '../components/dashboard/DashboardHeader';
import { SummaryCard } from '../components/dashboard/SummaryCard';
import { QuickActions } from '../components/dashboard/QuickActions';
import { RecentProjects } from '../components/dashboard/RecentProjects';
import { RecentActivity } from '../components/dashboard/RecentActivity';
import { PipelinePreview } from '../components/dashboard/PipelinePreview';
import { ResearchOverview } from '../components/dashboard/ResearchOverview';
import { DashboardModal } from '../components/dashboard/DashboardModal';
import { dashboardService } from '../services/dashboardService';
import { FolderGit2, PlayCircle, FlaskConical, FileText } from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Modal state for placeholder routes/actions
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
  }>({
    isOpen: false,
    title: '',
    description: '',
  });

  // Live PostgreSQL metrics & connectivity state
  const [projectsCount, setProjectsCount] = useState<number | string>('--');
  const [testRunsCount, setTestRunsCount] = useState<number | string>('--');
  const [experimentsCount, setExperimentsCount] = useState<number | string>('--');
  const [reportsCount, setReportsCount] = useState<number | string>('--');
  const [dbStatus, setDbStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');

  useEffect(() => {
    let isMounted = true;

    const fetchLiveDashboard = async () => {
      try {
        const [healthRes, metricsRes] = await Promise.allSettled([
          dashboardService.getHealth(),
          dashboardService.getLiveMetrics(),
        ]);

        if (!isMounted) return;

        const healthOk =
          healthRes.status === 'fulfilled' &&
          healthRes.value.database === 'connected';

        if (metricsRes.status === 'fulfilled') {
          setProjectsCount(metricsRes.value.projects_count);
          setTestRunsCount(metricsRes.value.test_runs_count);
          setExperimentsCount(metricsRes.value.experiments_count);
          setReportsCount(metricsRes.value.reports_count);
          setDbStatus(
            metricsRes.value.database_connected && (healthOk || healthRes.status === 'rejected')
              ? 'connected'
              : healthOk
              ? 'connected'
              : 'disconnected'
          );
        } else {
          setProjectsCount('--');
          setTestRunsCount('--');
          setExperimentsCount('--');
          setReportsCount('--');
          setDbStatus(healthOk ? 'connected' : 'disconnected');
        }
      } catch (err) {
        console.warn('[DashboardPage] Unable to fetch live PostgreSQL metrics:', err);
        if (isMounted) {
          setProjectsCount('--');
          setTestRunsCount('--');
          setExperimentsCount('--');
          setReportsCount('--');
          setDbStatus('disconnected');
        }
      }
    };

    fetchLiveDashboard();
    const intervalId = window.setInterval(fetchLiveDashboard, 15000);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  const openPlaceholder = (title: string, description: string) => {
    setModalState({
      isOpen: true,
      title,
      description,
    });
  };

  const closeModal = () => {
    setModalState((prev) => ({ ...prev, isOpen: false }));
  };

  const handleQuickActionClick = (title: string, description: string) => {
    if (title === 'New Analysis') {
      navigate('/new-analysis');
    } else if (title === 'Projects') {
      navigate('/projects');
    } else if (title === 'Experiments') {
      navigate('/experiments');
    } else if (title === 'Reports') {
      navigate('/reports');
    } else {
      openPlaceholder(title, description);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col relative font-sans selection:bg-cyan-500/25 selection:text-cyan-200">
      {/* Background Ambience */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[500px] bg-radial-gradient opacity-40 pointer-events-none z-0" />
      <div className="fixed inset-0 bg-dev-grid opacity-15 pointer-events-none z-0" />

      {/* Top Application Header */}
      <AppHeader
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleSidebarCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
        onOpenPlaceholder={openPlaceholder}
      />

      {/* Mobile Drawer */}
      <MobileSidebar
        isOpen={isMobileSidebarOpen}
        onClose={() => setIsMobileSidebarOpen(false)}
        onOpenPlaceholder={openPlaceholder}
      />

      {/* Main Workspace Frame */}
      <div className="flex-1 flex relative z-10">
        {/* Desktop Sidebar */}
        <AppSidebar
          isCollapsed={isSidebarCollapsed}
          onOpenPlaceholder={openPlaceholder}
        />

        {/* Main Content Area */}
        <main
          id="main-content"
          className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-7xl mx-auto w-full space-y-8 overflow-y-auto"
        >
          {/* Dashboard Header */}
          <DashboardHeader
            onNewAnalysis={() => navigate('/new-analysis')}
            onViewProjects={() => navigate('/projects')}
          />

          {/* 4 Live PostgreSQL Summary Cards */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h2 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                Workspace Metrics
              </h2>
              <span
                className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[11px] font-mono font-medium border transition-colors ${
                  dbStatus === 'connected'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30'
                    : dbStatus === 'disconnected'
                    ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/30'
                    : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/60 dark:text-slate-400 dark:border-slate-700'
                }`}
              >
                <span className="relative flex h-2 w-2">
                  {dbStatus === 'connected' && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  )}
                  <span
                    className={`relative inline-flex rounded-full h-2 w-2 ${
                      dbStatus === 'connected'
                        ? 'bg-emerald-500'
                        : dbStatus === 'disconnected'
                        ? 'bg-rose-500'
                        : 'bg-slate-400 animate-pulse'
                    }`}
                  />
                </span>
                {dbStatus === 'connected'
                  ? 'PostgreSQL Connected'
                  : dbStatus === 'disconnected'
                  ? 'PostgreSQL Disconnected'
                  : 'Connecting PostgreSQL...'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <SummaryCard
                title="Projects"
                value={String(projectsCount)}
                description="Java projects in PostgreSQL"
                icon={FolderGit2}
                accentColor="cyan"
                status={dbStatus === 'connected' ? 'live' : dbStatus === 'disconnected' ? 'offline' : 'loading'}
                onClick={() => navigate('/projects')}
              />
              <SummaryCard
                title="Test Runs"
                value={String(testRunsCount)}
                description="Automated test executions"
                icon={PlayCircle}
                accentColor="teal"
                status={dbStatus === 'connected' ? 'live' : dbStatus === 'disconnected' ? 'offline' : 'loading'}
                onClick={() => navigate('/results')}
              />
              <SummaryCard
                title="Experiments"
                value={String(experimentsCount)}
                description="Model comparison experiments"
                icon={FlaskConical}
                accentColor="indigo"
                status={dbStatus === 'connected' ? 'live' : dbStatus === 'disconnected' ? 'offline' : 'loading'}
                onClick={() => navigate('/experiments')}
              />
              <SummaryCard
                title="Reports"
                value={String(reportsCount)}
                description="Generated evaluation reports"
                icon={FileText}
                accentColor="amber"
                status={dbStatus === 'connected' ? 'live' : dbStatus === 'disconnected' ? 'offline' : 'loading'}
                onClick={() => navigate('/reports')}
              />
            </div>
          </section>

          {/* Quick Actions */}
          <QuickActions onActionClick={handleQuickActionClick} />

          {/* Pipeline Visualizer */}
          <PipelinePreview />

          {/* Research Configuration Matrix */}
          <ResearchOverview
            onConfigureExperiments={() => navigate('/experiments')}
          />

          {/* Recent Projects & Activity Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RecentProjects onCreateProject={() => navigate('/new-analysis')} />
            <RecentActivity />
          </div>
        </main>
      </div>

      {/* Reusable Dashboard Modal */}
      <DashboardModal
        isOpen={modalState.isOpen}
        onClose={closeModal}
        title={modalState.title}
        description={modalState.description}
      />
    </div>
  );
};

export default DashboardPage;
