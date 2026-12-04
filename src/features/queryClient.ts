import { MutationCache, QueryClient } from '@tanstack/react-query';
import { scheduleAutoBackup } from './autoBackup';

export const queryClient = new QueryClient({
  mutationCache: new MutationCache({ onSuccess: () => scheduleAutoBackup() }),
  defaultOptions: {
    queries: { retry: 1, staleTime: 15_000 },
  },
});
