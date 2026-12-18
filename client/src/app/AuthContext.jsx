import { createContext, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as authService from '../services/authService.js';

const AuthContext = createContext(null);
const sessionQueryKey = ['auth', 'session'];
const demoAccountsQueryKey = ['auth', 'demoAccounts'];

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const demoAccountsQuery = useQuery({
    queryKey: demoAccountsQueryKey,
    queryFn: authService.getDemoAccounts,
    retry: false,
    staleTime: Infinity,
  });
  const sessionQuery = useQuery({
    queryKey: sessionQueryKey,
    queryFn: authService.getSession,
    enabled: demoAccountsQuery.isSuccess,
    retry: false,
    staleTime: Infinity,
  });

  const signInMutation = useMutation({
    mutationFn: authService.signIn,
    onSuccess: (user) => queryClient.setQueryData(sessionQueryKey, user),
  });
  const registerMutation = useMutation({
    mutationFn: authService.register,
    onSuccess: (user) => queryClient.setQueryData(sessionQueryKey, user),
  });
  const switchRoleMutation = useMutation({
    mutationFn: authService.switchDemoRole,
    onSuccess: (user) => queryClient.setQueryData(sessionQueryKey, user),
  });
  const signOutMutation = useMutation({
    mutationFn: authService.signOut,
    onSuccess: () => queryClient.setQueryData(sessionQueryKey, null),
  });

  const value = useMemo(() => ({
    user: sessionQuery.data ?? null,
    demoAccounts: demoAccountsQuery.data ?? [],
    isLoading: sessionQuery.isPending || demoAccountsQuery.isPending,
    error: sessionQuery.error || demoAccountsQuery.error,
    isSigningIn: signInMutation.isPending,
    isRegistering: registerMutation.isPending,
    isSwitchingRole: switchRoleMutation.isPending,
    signIn: signInMutation.mutateAsync,
    register: registerMutation.mutateAsync,
    switchDemoRole: switchRoleMutation.mutateAsync,
    signOut: signOutMutation.mutateAsync,
  }), [
    sessionQuery.data,
    sessionQuery.isPending,
    sessionQuery.error,
    demoAccountsQuery.data,
    demoAccountsQuery.isPending,
    demoAccountsQuery.error,
    signInMutation.isPending,
    registerMutation.isPending,
    switchRoleMutation.isPending,
    signInMutation.mutateAsync,
    registerMutation.mutateAsync,
    switchRoleMutation.mutateAsync,
    signOutMutation.mutateAsync,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthContext;
