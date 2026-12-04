import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import {
  contactsApi,
  settingsApi,
  transactionsApi,
  usersApi,
  wagonsApi,
  type CreateTransactionBody,
  type CreateWagonBody,
  type ListTransactionsQuery,
  type UpdateContactBody,
  type UpdateTransactionBody,
  type UpdateWagonBody,
} from '../api/endpoints';
import type {
  Settings,
  Transaction,
  TransactionType,
  WagonLocation,
  WagonStatus,
} from '../api/types';

export function useMe() {
  return useQuery({ queryKey: ['me'], queryFn: usersApi.me });
}

export function useSettings() {
  return useQuery({ queryKey: ['settings'], queryFn: settingsApi.get });
}

export function useMonthSummary(year: number, month: number) {
  return useQuery({
    queryKey: ['month-summary', year, month],
    queryFn: () => transactionsApi.monthSummary(year, month),
  });
}

export function useCashSummary() {
  return useQuery({ queryKey: ['cash'], queryFn: transactionsApi.cash });
}

export function useDayTransactions(date: string, type?: TransactionType) {
  return useQuery({
    queryKey: ['transactions', 'day', date, type ?? 'all'],
    queryFn: () => transactionsApi.list({ date, type, source: 'manual', limit: 100 }),
  });
}

export const TRANSACTIONS_PAGE_SIZE = 30;

function usePagedTransactions(
  queryKey: readonly unknown[],
  filter: Omit<ListTransactionsQuery, 'page' | 'limit'>,
  enabled = true,
) {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) =>
      transactionsApi.list({ ...filter, page: pageParam, limit: TRANSACTIONS_PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
    enabled,
  });
  const pages = query.data?.pages;
  const items = useMemo(() => {
    const seen = new Set<string>();
    const out: Transaction[] = [];
    for (const page of pages ?? []) {
      for (const item of page.items) {
        if (seen.has(item.id)) continue;
        seen.add(item.id);
        out.push(item);
      }
    }
    return out;
  }, [pages]);
  const total = pages?.[0]?.total ?? 0;
  return { ...query, items, total };
}

export type PagedTransactions = ReturnType<typeof usePagedTransactions>;

export function useCashTransactions(search = '') {
  return usePagedTransactions(['transactions', 'cash-list', search], {
    affectsCash: true,
    search: search || undefined,
  });
}

export function useTransaction(id: string | null) {
  return useQuery({
    queryKey: ['transaction', id],
    queryFn: () => transactionsApi.get(id as string),
    enabled: id !== null,
  });
}

export function useContacts() {
  return useQuery({ queryKey: ['contacts'], queryFn: contactsApi.list });
}

export function useContactsSummary() {
  return useQuery({ queryKey: ['contacts-summary'], queryFn: contactsApi.summary });
}

export function useContact(id: string | null) {
  return useQuery({
    queryKey: ['contact', id],
    queryFn: () => contactsApi.get(id as string),
    enabled: id !== null,
  });
}

export function useContactTransactions(contactId: string | null) {
  return usePagedTransactions(
    ['transactions', 'contact', contactId],
    { contactId: contactId ?? undefined },
    contactId !== null,
  );
}

export function useContactTotals(contactId: string | null) {
  return useQuery({
    queryKey: ['contact', contactId, 'totals'],
    queryFn: () => contactsApi.totals(contactId as string),
    enabled: contactId !== null,
  });
}

export function useWagons(status: WagonStatus) {
  return useQuery({
    queryKey: ['wagons', status],
    queryFn: () => wagonsApi.list(status),
  });
}

export function useOpenWagons() {
  return useWagons('open');
}

export function useWagon(id: string | null) {
  return useQuery({
    queryKey: ['wagon', id],
    queryFn: () => wagonsApi.get(id as string),
    enabled: id !== null,
  });
}

export function useSetWagonStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: WagonStatus }) =>
      wagonsApi.setStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['wagons'] });
    },
  });
}

export function useSetWagonLocation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, location }: { id: string; location: WagonLocation }) =>
      wagonsApi.setLocation(id, location),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['wagons'] });
      void queryClient.invalidateQueries({ queryKey: ['wagon'] });
    },
  });
}

function invalidateLedger(queryClient: ReturnType<typeof useQueryClient>): void {
  void queryClient.invalidateQueries({ queryKey: ['transactions'] });
  void queryClient.invalidateQueries({ queryKey: ['transaction'] });
  void queryClient.invalidateQueries({ queryKey: ['month-summary'] });
  void queryClient.invalidateQueries({ queryKey: ['cash'] });
  void queryClient.invalidateQueries({ queryKey: ['contacts'] });
  void queryClient.invalidateQueries({ queryKey: ['contacts-summary'] });
  void queryClient.invalidateQueries({ queryKey: ['contact'] });
}

function invalidateWagons(queryClient: ReturnType<typeof useQueryClient>): void {
  void queryClient.invalidateQueries({ queryKey: ['wagons'] });
  void queryClient.invalidateQueries({ queryKey: ['wagon'] });
  invalidateLedger(queryClient);
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateTransactionBody) => transactionsApi.create(body),
    onSuccess: () => invalidateLedger(queryClient),
  });
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateTransactionBody }) =>
      transactionsApi.update(id, body),
    onSuccess: () => invalidateLedger(queryClient),
  });
}

export function useSetAffectsCash() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, affectsCash }: { id: string; affectsCash: boolean }) =>
      transactionsApi.setAffectsCash(id, affectsCash),
    onSuccess: () => invalidateWagons(queryClient),
  });
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => transactionsApi.remove(id),
    onSuccess: () => invalidateLedger(queryClient),
  });
}

export function useCreateWagon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateWagonBody) => wagonsApi.create(body),
    onSuccess: () => invalidateWagons(queryClient),
  });
}

export function useUpdateWagon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateWagonBody }) =>
      wagonsApi.update(id, body),
    onSuccess: () => invalidateWagons(queryClient),
  });
}

export function useDeleteWagon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => wagonsApi.remove(id),
    onSuccess: () => invalidateWagons(queryClient),
  });
}

export function useCreateContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => contactsApi.create({ name }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['contacts'] });
      void queryClient.invalidateQueries({ queryKey: ['contacts-summary'] });
    },
  });
}

export function useUpdateContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateContactBody }) =>
      contactsApi.update(id, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['contacts'] });
      void queryClient.invalidateQueries({ queryKey: ['contact'] });
    },
  });
}

export function useDeleteContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => contactsApi.remove(id),
    onSuccess: () => invalidateWagons(queryClient),
  });
}

export function useEnsureDollarPrimary(): void {
  const settings = useSettings();
  const updateSettings = useUpdateSettings();

  const primary = settings.data?.primaryCurrency;
  const secondary = settings.data?.secondaryCurrency;
  const { mutate, isPending } = updateSettings;

  useEffect(() => {
    if (!primary || primary === 'dollar' || isPending) return;
    mutate({
      primaryCurrency: 'dollar',
      ...(secondary === 'dollar' ? { secondaryCurrency: primary } : {}),
    });
  }, [primary, secondary, isPending, mutate]);
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<Pick<Settings, 'primaryCurrency' | 'secondaryCurrency' | 'exchangeRate'>>) =>
      settingsApi.update(body),
    onSuccess: (settings) => {
      queryClient.setQueryData(['settings'], settings);
    },
  });
}
