import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CART_QUERY_KEY } from '../app/CartContext.jsx';
import * as orderService from '../services/orderService.js';

const ordersQueryKey = ['orders'];
export const ADMIN_ORDERS_QUERY_KEY = ['admin-orders'];

function useAdminOrderMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ordersQueryKey }),
        queryClient.invalidateQueries({ queryKey: ADMIN_ORDERS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ['delivery-order-tasks'] }),
        queryClient.invalidateQueries({ queryKey: ['storefront'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      ]);
    },
  });
}

export function useCheckoutOptions() {
  return useQuery({
    queryKey: [...ordersQueryKey, 'checkout-options'],
    queryFn: orderService.getCheckoutOptions,
    retry: false,
  });
}

export function useCheckoutTotals(subtotal, deliveryFee) {
  return useQuery({
    queryKey: [...ordersQueryKey, 'checkout-totals', subtotal, deliveryFee],
    queryFn: () => orderService.getCheckoutTotals(subtotal, deliveryFee),
    enabled: Number.isInteger(subtotal) && Number.isInteger(deliveryFee),
    retry: false,
  });
}

export function usePlaceOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: orderService.place,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ordersQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['storefront'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      ]);
    },
  });
}

export function useCompleteMockPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, outcome }) => orderService.completeMockPayment(orderId, outcome),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ordersQueryKey }),
        queryClient.invalidateQueries({ queryKey: ADMIN_ORDERS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ['delivery-order-tasks'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      ]);
    },
  });
}

export function useOrders() {
  return useQuery({
    queryKey: [...ordersQueryKey, 'list'],
    queryFn: orderService.getOrders,
    retry: false,
  });
}

export function useOrder(id) {
  return useQuery({
    queryKey: [...ordersQueryKey, 'detail', id],
    queryFn: () => orderService.getOrder(id),
    enabled: Boolean(id),
    retry: false,
  });
}

export function useAdminOrders() {
  return useQuery({
    queryKey: [...ADMIN_ORDERS_QUERY_KEY, 'list'],
    queryFn: orderService.getAdminOrders,
    retry: false,
  });
}

export function useAdminOrder(id) {
  return useQuery({
    queryKey: [...ADMIN_ORDERS_QUERY_KEY, 'detail', id],
    queryFn: () => orderService.getAdminOrder(id),
    enabled: Boolean(id),
    retry: false,
  });
}

export function useActiveDeliveryAgents() {
  return useQuery({
    queryKey: [...ADMIN_ORDERS_QUERY_KEY, 'delivery-agents'],
    queryFn: orderService.getActiveDeliveryAgents,
    retry: false,
  });
}

export function useConfirmOrder() {
  return useAdminOrderMutation(({ orderId, agentId }) => orderService.confirm(orderId, agentId));
}

export function usePackOrder() {
  return useAdminOrderMutation(orderService.pack);
}

export function useCancelOrder() {
  return useAdminOrderMutation(orderService.cancel);
}

export function useRefundOrder() {
  return useAdminOrderMutation(orderService.refund);
}

export function useReturnOrder() {
  return useAdminOrderMutation(orderService.returnOrder);
}
