import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as payoutService from '../services/payoutService.js';
import { ADMIN_DASHBOARD_QUERY_KEY } from './useAdminDashboard.js';

export const ADMIN_PAYOUTS_QUERY_KEY = ['admin-payouts'];

export function useAdminPayouts() {
  return useQuery({
    queryKey: ADMIN_PAYOUTS_QUERY_KEY,
    queryFn: payoutService.getAdminPayouts,
    retry: false,
  });
}

function usePayoutMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ADMIN_PAYOUTS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ADMIN_DASHBOARD_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ['maker-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['maker-earnings'] }),
      ]);
    },
  });
}

export function useBuildPayoutDrafts() {
  return usePayoutMutation(payoutService.buildDraftBatch);
}

export function useApprovePayout() {
  return usePayoutMutation(({ payoutId }) => payoutService.approve(payoutId));
}

export function useMarkPayoutPaid() {
  return usePayoutMutation(({ payoutId, reference }) => (
    payoutService.markPaid(payoutId, reference)
  ));
}
