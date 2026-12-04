import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiError } from '../api/http';
import { log } from '../logging/logger';
import { scheduleAutoBackup } from './autoBackup';

function isUnexpected(error: unknown): boolean {
  if (error instanceof ApiError) return false;
  return !(error instanceof TypeError && /network/i.test(error.message));
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (!isUnexpected(error)) return;
      log.error('query_crashed', '', {
        error,
        details: { query: String(query.queryKey[0] ?? 'unknown') },
      });
    },
  }),
  mutationCache: new MutationCache({
    onSuccess: () => scheduleAutoBackup(),
    onError: (error, _variables, _context, mutation) => {
      if (!isUnexpected(error)) return;
      log.error('mutation_crashed', '', {
        error,
        details: { mutation: String(mutation.options.mutationKey?.[0] ?? 'unknown') },
      });
    },
  }),
  defaultOptions: {
    queries: { retry: 1, staleTime: 15_000 },
  },
});
