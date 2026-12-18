import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as taskService from '../services/taskService.js';

export const DELIVERY_ORDER_TASKS_QUERY_KEY = ['delivery-order-tasks'];

function useDeliveryOrderMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: DELIVERY_ORDER_TASKS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-orders'] }),
        queryClient.invalidateQueries({ queryKey: ['storefront'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      ]);
    },
  });
}

export function useDeliveryOrderTasks() {
  return useQuery({
    queryKey: DELIVERY_ORDER_TASKS_QUERY_KEY,
    queryFn: taskService.getDeliveryOrderTasks,
    retry: false,
  });
}

export function useDeliveryOrderTask(taskId) {
  return useQuery({
    queryKey: [...DELIVERY_ORDER_TASKS_QUERY_KEY, 'detail', taskId],
    queryFn: () => taskService.getDeliveryOrderTask(taskId),
    enabled: Boolean(taskId),
    retry: false,
  });
}

export function useDispatchOrder() {
  return useDeliveryOrderMutation(taskService.dispatchOrder);
}

export function useDeliverOrder() {
  return useDeliveryOrderMutation(({ taskId, details }) => taskService.deliverOrder(taskId, details));
}

export function useFailOrderDelivery() {
  return useDeliveryOrderMutation(({ taskId, reason }) => taskService.failOrder(taskId, reason));
}
