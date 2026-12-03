/**
 * dashboardService.ts — Live PostgreSQL dashboard metrics & health API calls.
 *
 * Strictly uses real backend endpoints with no mock data fallback.
 */

import { api } from './api';

export interface LiveDashboardMetrics {
  database_connected: boolean;
  projects_count: number;
  test_runs_count: number;
  experiments_count: number;
  reports_count: number;
}

export interface SystemHealthStatus {
  status: string;
  database: 'connected' | 'disconnected' | string;
}

export const dashboardService = {
  /**
   * Fetch live workspace counts from PostgreSQL.
   */
  getLiveMetrics(): Promise<LiveDashboardMetrics> {
    return api.get<LiveDashboardMetrics>('/api/dashboard/metrics', true);
  },

  /**
   * Check live PostgreSQL connectivity via /api/health.
   */
  getHealth(): Promise<SystemHealthStatus> {
    return api.get<SystemHealthStatus>('/api/health', false);
  },
};
