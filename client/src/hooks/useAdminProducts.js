import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as productService from '../services/productService.js';

export const ADMIN_PRODUCTS_QUERY_KEY = ['admin-products'];

export function useAdminProducts() {
  return useQuery({
    queryKey: ADMIN_PRODUCTS_QUERY_KEY,
    queryFn: productService.getAdminProducts,
    retry: false,
  });
}

export function usePieceForPublishing(id) {
  return useQuery({
    queryKey: [...ADMIN_PRODUCTS_QUERY_KEY, 'piece', id],
    queryFn: () => productService.getPieceForPublishing(id),
    enabled: Boolean(id),
    retry: false,
  });
}

export function usePublishPiece() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ pieceId, details }) => productService.publish(pieceId, details),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ADMIN_PRODUCTS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ['seller-pieces'] }),
        queryClient.invalidateQueries({ queryKey: ['seller-piece'] }),
        queryClient.invalidateQueries({ queryKey: ['maker-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['storefront'] }),
      ]);
    },
  });
}
