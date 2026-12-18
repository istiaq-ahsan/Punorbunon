import { useQuery } from '@tanstack/react-query';
import useAuth from './useAuth.js';
import * as earningService from '../services/earningService.js';

export function useMakerEarnings() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['maker-earnings', user?.id],
    queryFn: earningService.getMakerLedger,
    enabled: Boolean(user),
    retry: false,
  });
}

export function useMakerDashboard() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['maker-dashboard', user?.id],
    queryFn: earningService.getMakerDashboard,
    enabled: Boolean(user),
    retry: false,
  });
}
