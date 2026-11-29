import { useCallback, useMemo, useState } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { employeeApi } from "../../shared/api";
import { employeeKeys } from "../../shared/api/query-keys";
import { CALLS_PAGE_SIZE, nextCallsCursor, uniqueCalls } from "./model";

export function useEmployeeCalls(employeeId: string | undefined) {
  const client = useQueryClient();
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const query = useInfiniteQuery({
    queryKey: employeeKeys.calls(employeeId),
    initialPageParam: null as string | null,
    enabled: Boolean(employeeId),
    queryFn: ({ pageParam, signal }) => employeeApi.listCalls({
      cursor: pageParam,
      limit: CALLS_PAGE_SIZE,
    }, signal),
    getNextPageParam: nextCallsCursor,
  });
  const calls = useMemo(() => uniqueCalls(query.data?.pages ?? []), [query.data?.pages]);
  const { hasNextPage, isFetching, fetchNextPage } = query;
  const loadMore = useCallback(() => {
    if (!hasNextPage || isFetching || !employeeId) return;
    void fetchNextPage();
  }, [hasNextPage, isFetching, fetchNextPage, employeeId]);
  const refresh = useCallback(async () => {
    if (!employeeId || manualRefreshing) return;
    setManualRefreshing(true);
    try {
      // Reset the assigned-call feed; never re-fetch every old page.
      await client.resetQueries({ queryKey: employeeKeys.calls(employeeId), exact: true });
    } finally {
      setManualRefreshing(false);
    }
  }, [client, employeeId, manualRefreshing]);

  return {
    query,
    calls,
    refreshing: manualRefreshing,
    refresh,
    loadMore,
  };
}
