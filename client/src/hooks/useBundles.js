import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as bundleService from '../services/bundleService.js';

function useBundleMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['sorting-queue'] }),
        queryClient.invalidateQueries({ queryKey: ['donations'] }),
        queryClient.invalidateQueries({ queryKey: ['maker-bundles'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      ]);
    },
  });
}

export function useSortingQueue() {
  return useQuery({
    queryKey: ['sorting-queue'],
    queryFn: bundleService.getSortingQueue,
    retry: false,
  });
}

export function useCreateBundle() {
  return useBundleMutation((donationId) => bundleService.create(donationId));
}

export function useAssignBundle() {
  return useBundleMutation(({ bundleId, makerId }) => bundleService.assign(bundleId, makerId));
}

export function useMakerBundles() {
  return useQuery({
    queryKey: ['maker-bundles'],
    queryFn: bundleService.getMakerBundles,
    retry: false,
  });
}
