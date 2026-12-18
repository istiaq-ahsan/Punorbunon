import { createContext, useCallback, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as cartService from '../services/cartService.js';

export const CART_QUERY_KEY = ['cart'];
const emptyCart = { items: [], itemCount: 0, subtotal: 0 };
const CartContext = createContext(null);

export function CartProvider({ children }) {
  const queryClient = useQueryClient();
  const cartQuery = useQuery({
    queryKey: CART_QUERY_KEY,
    queryFn: cartService.getCart,
    retry: false,
  });

  const onCartChange = (cart) => queryClient.setQueryData(CART_QUERY_KEY, cart);
  const addMutation = useMutation({ mutationFn: cartService.addItem, onSuccess: onCartChange });
  const updateMutation = useMutation({ mutationFn: cartService.updateItem, onSuccess: onCartChange });
  const removeMutation = useMutation({ mutationFn: cartService.removeItem, onSuccess: onCartChange });
  const clearMutation = useMutation({ mutationFn: cartService.clearCart, onSuccess: onCartChange });
  const refreshCart = useCallback(
    () => queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY }),
    [queryClient],
  );

  const value = useMemo(() => ({
    cart: cartQuery.data ?? emptyCart,
    isLoading: cartQuery.isPending,
    error: cartQuery.error
      || addMutation.error
      || updateMutation.error
      || removeMutation.error
      || clearMutation.error,
    isUpdating: (
      addMutation.isPending
      || updateMutation.isPending
      || removeMutation.isPending
      || clearMutation.isPending
    ),
    addItem: addMutation.mutateAsync,
    updateItem: updateMutation.mutateAsync,
    removeItem: removeMutation.mutateAsync,
    clearCart: clearMutation.mutateAsync,
    refreshCart,
  }), [
    cartQuery.data,
    cartQuery.isPending,
    cartQuery.error,
    addMutation.error,
    addMutation.isPending,
    addMutation.mutateAsync,
    updateMutation.error,
    updateMutation.isPending,
    updateMutation.mutateAsync,
    removeMutation.error,
    removeMutation.isPending,
    removeMutation.mutateAsync,
    clearMutation.error,
    clearMutation.isPending,
    clearMutation.mutateAsync,
    refreshCart,
  ]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export default CartContext;
