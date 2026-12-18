import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as taskService from '../services/taskService.js';

export function usePickupTasks() {
  return useQuery({
    queryKey: ['pickup-tasks', 'mine'],
    queryFn: taskService.getPickupTasks,
    retry: false,
  });
}

export function usePickupTask(id) {
  return useQuery({
    queryKey: ['pickup-tasks', 'detail', id],
    queryFn: () => taskService.getPickupTask(id),
    enabled: Boolean(id),
    retry: false,
  });
}

export function useConfirmPickup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, details }) => taskService.confirmPickup(taskId, details),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['pickup-tasks'] }),
        queryClient.invalidateQueries({ queryKey: ['donations'] }),
        queryClient.invalidateQueries({ queryKey: ['sorting-queue'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      ]);
    },
  });
}
