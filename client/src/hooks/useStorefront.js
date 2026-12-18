import { useQuery } from '@tanstack/react-query';
import * as kpiService from '../services/kpiService.js';
import * as makerService from '../services/makerService.js';
import * as productService from '../services/productService.js';

export function useHomeContent() {
  return useQuery({
    queryKey: ['storefront', 'home'],
    queryFn: productService.getHomeContent,
  });
}

export function useProducts(filters) {
  return useQuery({
    queryKey: ['storefront', 'products', filters],
    queryFn: () => productService.getProducts(filters),
  });
}

export function useProduct(slug) {
  return useQuery({
    queryKey: ['storefront', 'product', slug],
    queryFn: () => productService.getProduct(slug),
    enabled: Boolean(slug),
  });
}

export function useProductFilterOptions() {
  return useQuery({
    queryKey: ['storefront', 'product-filter-options'],
    queryFn: productService.getProductFilterOptions,
  });
}

export function useMakers() {
  return useQuery({
    queryKey: ['storefront', 'makers'],
    queryFn: makerService.getMakers,
  });
}

export function useMaker(id) {
  return useQuery({
    queryKey: ['storefront', 'maker', id],
    queryFn: () => makerService.getMaker(id),
    enabled: Boolean(id),
  });
}

export function useImpactCounters() {
  return useQuery({
    queryKey: ['storefront', 'impact-counters'],
    queryFn: kpiService.getImpactCounters,
  });
}

