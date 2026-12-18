import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as donationService from '../services/donationService.js';

export const DONATION_QUERY_KEY = ['donations'];

function useDonationMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: DONATION_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ['pickup-tasks'] }),
        queryClient.invalidateQueries({ queryKey: ['sorting-queue'] }),
        queryClient.invalidateQueries({ queryKey: ['maker-bundles'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      ]);
    },
  });
}

export function useDonationFormOptions() {
  return useQuery({
    queryKey: [...DONATION_QUERY_KEY, 'form-options'],
    queryFn: donationService.getFormOptions,
    retry: false,
  });
}

export function useSubmitDonation() {
  return useDonationMutation(donationService.submit);
}

export function useMyDonations() {
  return useQuery({
    queryKey: [...DONATION_QUERY_KEY, 'mine'],
    queryFn: donationService.getMyDonations,
    retry: false,
  });
}

export function useDonation(id) {
  return useQuery({
    queryKey: [...DONATION_QUERY_KEY, 'detail', id],
    queryFn: () => donationService.getDonation(id),
    enabled: Boolean(id),
    retry: false,
  });
}

export function useAdminDonations() {
  return useQuery({
    queryKey: [...DONATION_QUERY_KEY, 'admin'],
    queryFn: donationService.getAdminDonations,
    retry: false,
  });
}

export function useAdminDonation(id) {
  return useQuery({
    queryKey: [...DONATION_QUERY_KEY, 'admin-detail', id],
    queryFn: () => donationService.getAdminDonation(id),
    enabled: Boolean(id),
    retry: false,
  });
}

export function useDeliveryAgents() {
  return useQuery({
    queryKey: [...DONATION_QUERY_KEY, 'delivery-agents'],
    queryFn: donationService.getDeliveryAgents,
    retry: false,
  });
}

export function useScheduleDonation() {
  return useDonationMutation(({ id, agentId }) => donationService.schedule(id, agentId));
}

export function useRejectDonation() {
  return useDonationMutation(({ id, reason }) => donationService.reject(id, reason));
}

export function useMarkDonationSorted() {
  return useDonationMutation(({ id, materialLines }) => donationService.markSorted(id, materialLines));
}
