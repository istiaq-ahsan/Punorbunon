import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import useAuth from './useAuth.js';
import * as pieceService from '../services/pieceService.js';

function usePieceMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['piece-submission-options'] }),
        queryClient.invalidateQueries({ queryKey: ['maker-briefs'] }),
        queryClient.invalidateQueries({ queryKey: ['seller-pieces'] }),
        queryClient.invalidateQueries({ queryKey: ['seller-piece'] }),
        queryClient.invalidateQueries({ queryKey: ['trainer-review-queue'] }),
        queryClient.invalidateQueries({ queryKey: ['trainer-review'] }),
        queryClient.invalidateQueries({ queryKey: ['maker-earnings'] }),
        queryClient.invalidateQueries({ queryKey: ['maker-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['maker-bundles'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      ]);
    },
  });
}

export function usePieceSubmissionOptions() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['piece-submission-options', user?.id],
    queryFn: pieceService.getSubmissionOptions,
    enabled: Boolean(user),
    retry: false,
  });
}

export function useMakerBriefs() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['maker-briefs', user?.id],
    queryFn: pieceService.getMakerBriefs,
    enabled: Boolean(user),
    retry: false,
  });
}

export function useSellerPieces() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['seller-pieces', user?.id],
    queryFn: pieceService.getSellerPieces,
    enabled: Boolean(user),
    retry: false,
  });
}

export function useSellerPiece(pieceId) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['seller-piece', user?.id, pieceId],
    queryFn: () => pieceService.getSellerPiece(pieceId),
    enabled: Boolean(user && pieceId),
    retry: false,
  });
}

export function useStartPiece() {
  return usePieceMutation((selection) => pieceService.start(selection));
}

export function useSubmitPiece() {
  return usePieceMutation(({ pieceId, details }) => pieceService.submit(pieceId, details));
}

export function useRestartPiece() {
  return usePieceMutation((pieceId) => pieceService.restart(pieceId));
}

export function useTrainerReviewQueue() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['trainer-review-queue', user?.id],
    queryFn: pieceService.getTrainerReviewQueue,
    enabled: Boolean(user),
    retry: false,
  });
}

export function useTrainerReview(pieceId) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['trainer-review', user?.id, pieceId],
    queryFn: () => pieceService.getTrainerReview(pieceId),
    enabled: Boolean(user && pieceId),
    retry: false,
  });
}

export function useApprovePiece() {
  return usePieceMutation(({ pieceId, checklist }) => (
    pieceService.approve(pieceId, checklist)
  ));
}

export function useRejectPiece() {
  return usePieceMutation(({ pieceId, note, checklist }) => (
    pieceService.reject(pieceId, note, checklist)
  ));
}
