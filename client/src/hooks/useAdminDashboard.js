import { useQuery } from '@tanstack/react-query';
import * as kpiService from '../services/kpiService.js';

export const ADMIN_DASHBOARD_QUERY_KEY = ['admin-dashboard'];

export default function useAdminDashboard() {
  return useQuery({
    queryKey: ADMIN_DASHBOARD_QUERY_KEY,
    queryFn: kpiService.getAdminDashboardMetrics,
    retry: false,
  });
}
