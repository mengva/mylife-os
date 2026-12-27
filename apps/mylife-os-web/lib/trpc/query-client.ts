import {
  QueryClient,
  type InvalidateOptions,
  type InvalidateQueryFilters,
  type QueryKey,
} from '@tanstack/react-query';

/**
 * Something saved while a list is still loading for the first time must appear in that list.
 * TanStack Query only replaces a running load when it already has data; otherwise it waits for the
 * running one, whose answer can be from before the save. So that load is dropped here first.
 */
class AppQueryClient extends QueryClient {
  override invalidateQueries<TKey extends QueryKey = QueryKey>(
    filters?: InvalidateQueryFilters<TKey>,
    options?: InvalidateOptions,
  ): Promise<void> {
    if (filters?.refetchType !== 'none' && options?.cancelRefetch !== false) {
      const firstLoads = this.getQueryCache()
        .findAll({ ...filters, fetchStatus: 'fetching' } as InvalidateQueryFilters)
        // Only what is on screen is loaded again below.
        .filter((query) => query.state.data === undefined && query.isActive());
      // Silent: the page keeps showing that it is loading.
      for (const query of firstLoads) void query.cancel({ silent: true });
    }
    return super.invalidateQueries(filters, options);
  }
}

export const createQueryClient = (): QueryClient =>
  new AppQueryClient({
    defaultOptions: {
      queries: {
        // Treat fetched data as fresh for 1 minute.
        staleTime: 60 * 1000,
        // Do not retry on auth errors: retrying will just return
        // 401/403 again. Otherwise retry up to 3 times.
        retry: (failureCount, error) => {
          const code = (error as { data?: { code?: string } } | null)?.data?.code;
          if (code === 'UNAUTHORIZED' || code === 'FORBIDDEN') return false;
          return failureCount < 3;
        },
      },
    },
  });
