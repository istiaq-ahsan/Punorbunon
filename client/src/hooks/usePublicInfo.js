import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as contactService from '../services/contactService.js';
import * as kpiService from '../services/kpiService.js';
import * as publicInfoService from '../services/publicInfoService.js';

export const PUBLIC_INFO_QUERY_KEY = ['public-info'];
export const PUBLIC_IMPACT_QUERY_KEY = ['public-impact-report'];
export const CONTACT_MESSAGES_QUERY_KEY = ['contact-messages'];

export function usePublicInfo() {
  return useQuery({
    queryKey: PUBLIC_INFO_QUERY_KEY,
    queryFn: publicInfoService.getPublicInfo,
    retry: false,
  });
}

export function usePublicImpactReport() {
  return useQuery({
    queryKey: PUBLIC_IMPACT_QUERY_KEY,
    queryFn: kpiService.getPublicImpactReport,
    retry: false,
  });
}

export function useSubmitContactMessage() {
  return useMutation({ mutationFn: contactService.submitMessage });
}

export function useAdminContactMessages() {
  return useQuery({
    queryKey: CONTACT_MESSAGES_QUERY_KEY,
    queryFn: contactService.getAdminMessages,
    retry: false,
  });
}

export function useMarkContactMessageRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: contactService.markMessageRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CONTACT_MESSAGES_QUERY_KEY }),
  });
}
